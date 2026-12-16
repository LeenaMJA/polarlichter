// Run after npm run build with a local Google Chrome installation.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const pageUrl = new URL("../dist/index.html", import.meta.url).href;
const data = JSON.parse(await readFile(new URL("../site/hourly.json", import.meta.url)));
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function check(mobile) {
  const errors = [];
  const page = await browser.newPage({
    offline: true, isMobile: mobile, hasTouch: mobile,
    timezoneId: mobile ? "Asia/Tokyo" : "America/Vancouver",
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  const el = selector => page.locator(selector);
  const click = selector => mobile ? el(selector).tap() : el(selector).click();
  const value = mobile ? "#legend b" : ".bubble b";
  const slider = el("#hour");
  async function checkWidths(section) {
    const original = page.viewportSize();
    for (const width of [320, 390, 525, 526, 621, 768, 960, 961, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 850 });
      const overflow = await page.evaluate(() => {
        const panels = document.querySelectorAll(
          ".mast,.card,.filters,.player,.key,.listen-bar,.event-tools,.sky-card,.atlas-toolbar,.atlas-controls,dialog[open],.tools"
        );
        return [document.documentElement, ...panels].filter(n => n.scrollWidth > n.clientWidth + 1)
          .map(n => n.className || n.tagName);
      });
      if (overflow.length) errors.push(`${section} overflow at ${width}px: ${overflow.join(", ")}`);
    }
    await page.setViewportSize(original);
  }

  await page.goto(pageUrl+"#replay");
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await slider.inputValue(), "26");
  assert.equal(await el("#magTime").textContent(), "May 11, 02:00 UTC");
  assert.equal(await el("#nT").textContent(), "1,154.3");
  assert.equal(await el("#median").textContent(), "10h 19m");
  assert.equal(await el("#asOf").textContent(), "May 11, 02:59 UTC");
  assert.equal(await el("#waiting").textContent(), "41");
  await click("[data-clock=submitted]");
  assert.equal(await slider.inputValue(), "26");
  assert.deepEqual(await el(value).allTextContents(), ["6", "34"]);
  for (const hour of [27, 29]) {
    await click("#peak");
    assert.equal(await slider.inputValue(), String(hour));
    assert.equal(await el(value).first().textContent(), "8");
  }
  await click("#late");
  assert.ok(await el("#arrivals").isVisible());
  const late = await el("#lateRows td:last-child").allTextContents();
  assert.equal(late.reduce((sum, n) => sum + Number(n), 0), 25);
  assert.match(await el("#lateRows").textContent(), /Oct 27/);
  assert.equal(await el("#tailCount").textContent(), "54");
  await click("#tailPlay");
  await page.waitForFunction(()=>document.querySelector("#tailStep").value !== "0");
  await click("#tailPlay");
  await el("#tailStep").press("End");
  assert.equal(await el("#tailCount").textContent(), "79");
  assert.match(await el("#tailStamp").textContent(), /Oct 27/);
  await click("#arrivals form button");

  for (const [region, total] of [["ON", 61], ["QC", 18], ["both", 79]]) {
    const before = await slider.inputValue();
    await click(`[data-region=${region}]`);
    assert.equal(await slider.inputValue(), before);
    assert.equal(await el("#total").textContent(), String(total));
    await click("#late");
    assert.equal(await el("#tailMarks .waiting").count(), total-data.series[region].submitted.reduce((a,b)=>a+b,0));
    await el("#tailStep").press("End");
    assert.equal(await el("#tailMarks .filed").count(), total);
    await click("#arrivals form button");
    const ticks = await el("#graph .gridline").allTextContents();
    for (const clock of ["observed", "submitted"]) {
      await click(`[data-clock=${clock}]`);
      assert.deepEqual(await el("#graph .gridline").allTextContents(), ticks);
      const actual = await page.evaluate(selector => {
        const input = document.querySelector("#hour");
        return Array.from({ length: 96 }, (_, i) => {
          input.value = String(i);
          input.dispatchEvent(new Event("input"));
          const counts = [...document.querySelectorAll(selector)].map(n => Number(n.textContent));
          const field = Number(document.querySelector("#nT").textContent.replace(",", ""));
          const numbers = ["filed", "waiting", "future"];
          const gap = numbers.map(id => Number(document.getElementById(id).textContent));
          const marks = numbers.map(id => document.querySelectorAll("#symbols ." + id).length);
          return [...counts, field, document.querySelector("#magTime").textContent, gap, marks];
        });
      }, value);
      const series = data.series[region];
      const other = clock === "observed" ? "submitted" : "observed";
      let seen = 0, filed = 0;
      const expected = series[clock].map((count, i) => {
        seen += series.observed[i];
        filed += series.submitted[i];
        const gap = [filed, seen - filed, total - seen];
        assert.ok(gap.every(n => n >= 0));
        return [
          count, series[other][i], data.ottawaXRange[i],
          `May ${10 + Math.floor(i/24)}, ${String(i%24).padStart(2, "0")}:00 UTC`,
          gap, gap,
        ];
      });
      assert.equal(seen - filed, Object.values(series.outside).reduce((a, b) => a+b, 0));
      assert.deepEqual(actual, expected);
    }
  }
  await slider.press("Home");
  assert.ok(await el("#back").isDisabled());
  await slider.press("ArrowRight");
  assert.equal(await slider.inputValue(), "1");
  await slider.press("End");
  assert.ok(await el("#next").isDisabled());
  await click("#back");
  await click("#play");
  await page.waitForFunction(() => document.querySelector("#hour").value === "95");
  assert.equal(await el("#play").getAttribute("aria-label"), "Play replay");
  await click("#methods");
  assert.ok(await el("#about").isVisible());
  await page.keyboard.press("Escape");
  await checkWidths("Replay");
  // Fix the date so the guide test also works after the observing season ends.
  await page.clock.setFixedTime(new Date("2026-12-15T15:00:00Z"));
  await click("[data-region=QC]");
  await click("[data-clock=submitted]");
  await click("#peak");

  // Verify the real Web Audio controls, including the automatic mute on navigation.
  assert.equal(await el("#listen").getAttribute("aria-pressed"), "false");
  await click("#listen");
  await el('#listen[aria-pressed="true"]').waitFor();
  await click("#back");
  await click("#next");
  await click("#listen");
  assert.equal(await el("#listen").getAttribute("aria-pressed"), "false");
  await click("#listen");
  await el('#listen[aria-pressed="true"]').waitFor();
  await click('a[href="#atlas/replay"]');
  await el("#atlas").waitFor();
  assert.equal(await el("#listen").getAttribute("aria-pressed"), "false");
  assert.equal(await el("#scene").inputValue(), "replay");
  // Hour 29 is May 11 at 05:00 UTC, 01:00 EDT on the night beginning May 10.
  assert.equal(await el("#nightDate").inputValue(), "2024-05-10");
  assert.match(await el("#localHour").textContent(), /1:00\s*AM EDT/);
  assert.match(await el("#nightStamp").textContent(), /May 11, 2024/);
  await click('.pages [href="#events"]');
  await el("#guide").waitFor();
  await checkWidths("Guide");
  assert.equal(await el(".sky-card").count(), 11);
  assert.equal(await el(".up-next").textContent(), "In 2 days");
  for (const kind of ["planet", "moon", "meteor"]) {
    await click(`[data-kind=${kind}]`);
    assert.equal(await el(".sky-card").count(), kind==="moon"?3:4);
  }
  await click("[data-kind=all]");
  const windows = {
    transit: ["20261217T052500Z", "20261217T074000Z"],
    "cold-moon": ["20261224T003000Z", "20261224T020000Z"],
    quadrantids: ["20270104T030000Z", "20270104T060000Z"],
    jupiter: ["20270211T010000Z", "20270211T040000Z"],
    mars: ["20270220T010000Z", "20270220T030000Z"],
    eclipse: ["20270220T230000Z", "20270221T011300Z"],
    "eta-aquariids": ["20270506T073000Z", "20270506T090000Z"],
    crescent: ["20270609T013000Z", "20270609T030000Z"],
    ursids: ["20271223T030000Z", "20271223T045900Z"],
    perseids: ["20270813T060000Z", "20270813T080000Z"],
    saturn: ["20271018T010000Z", "20271018T033000Z"],
  };
  for (const [key, [start, end]] of Object.entries(windows)) {
    await click(`[data-event=${key}]`);
    await el("#event").waitFor();
    assert.ok(await el("#event .sources a").count() >= 2);
    const url = await el("#event .save").getAttribute("href");
    const ics = decodeURIComponent(url.slice(url.indexOf(",")+1));
    assert.ok(ics.includes(`DTSTART:${start}\r\nDTEND:${end}\r\n`));
    assert.match(await el("#event .window").textContent(), /E[DS]T$/);
    assert.equal(await el("#event .atlas-link").getAttribute("href"), "#atlas/" + key);
    if (key === "perseids") {
      const waiting = page.waitForEvent("download");
      await click("#event .save");
      const download = await waiting;
      assert.equal(download.suggestedFilename(), "perseids.ics");
      assert.equal(await readFile(await download.path(), "utf8"), ics);
    }
    await click("#event button");
  }
  await click("[data-event=transit]");
  await click("#event .atlas-link");
  await el("#joveDialog").waitFor();
  await checkWidths("Telescope");
  assert.match(await el("#joveTime").textContent(), /Dec 17, 2026.*1:25.*EST/);
  for(const moon of ["io","ganymede"]) {
    assert.match(await el(`[data-moon=${moon}]`).textContent(),/In front/);
  }
  for(const control of ["#joveMirror","#joveTracks","#joveZoom"]) {
    const before = await el(control).getAttribute("aria-pressed");
    await click(control);
    assert.notEqual(await el(control).getAttribute("aria-pressed"),before);
  }
  await click("#joveNext");
  await click("#joveJump");
  assert.equal(await el("#target").textContent(),"Jupiter");
  assert.match(await el("#localHour").textContent(),/2:25.*AM EST/);
  await click('.pages [href="#events"]');
  await click("#guidePlan");
  await checkWidths("Moon calendar");
  assert.ok(await el("#planSave").isVisible());
  const iCal=decodeURIComponent((await el("#planSave").getAttribute("href")).split(",")[1]);
  assert.ok(iCal.includes("DTSTART:20261216T034600Z\r\nDTEND:20261216T104800Z"));
  await click('[data-plan-day="23"]');
  assert.ok(!await el("#planSave").isVisible());
  assert.match(await el("#planWindow").textContent(), /0h 00m/);
  await click("#planBest");
  assert.match(await el("#planDate").textContent(),/Dec 10/);
  assert.match(await el("#planWindow").textContent(),/11h 38m/);
  await click("#planJump");
  await el("#atlas").waitFor();
  assert.equal(await el("#nightDate").inputValue(),"2026-12-10");
  assert.match(await el("#localHour").textContent(),/11:56.*PM EST/);
  assert.equal(await el("#sunState").textContent(),"Night");
  await click('.pages [href="#events"]');
  await page.clock.setFixedTime(new Date("2027-02-21T02:00:00Z"));
  await click("[data-kind=all]");
  assert.equal(await el(".past .sky-card").count(), 6);
  assert.equal(await el("#schedule > .event-grid .sky-card").count(), 5);
  await click(".past summary");
  await click("[data-event=eclipse]");
  assert.equal(await el("#event .save").count(), 0);
  await click("#event .atlas-link");
  await el("#atlas").waitFor();
  assert.ok(!await el("#event").isVisible());
  assert.equal(await el("#scene").inputValue(), "eclipse");
  assert.equal(await el("#nightDate").inputValue(), "2027-02-20");
  assert.match(await el("#localHour").textContent(), /6:12\s*PM EST/);
  await checkWidths("Star atlas");

  // Local maximum from timeanddate.com/eclipse/in/canada/{city}?iso=20270220.
  // One degree allows for atmospheric refraction and different city centres.
  for (const [city, expected] of [["Toronto", 3], ["Ottawa", 5.8], ["Montréal", 7.3]]) {
    await click(`[data-city="${city}"]`);
    assert.equal(await el("#target").textContent(), "Moon");
    const altitude = Number(await el("#target").getAttribute("data-alt"));
    assert.ok(Math.abs(altitude - expected) < 1, `${city} Moon altitude ${altitude}°`);
    assert.ok((await el("#skyChart").getAttribute("aria-label")).includes(city));
  }
  for (const id of ["lines", "names", "red"]) {
    const control = el("#" + id);
    const pressed = await control.getAttribute("aria-pressed");
    await click("#" + id);
    assert.notEqual(await control.getAttribute("aria-pressed"), pressed);
    if (id === "red") assert.ok(await el("body.red-light").count());
    await click("#" + id);
    assert.equal(await control.getAttribute("aria-pressed"), pressed);
  }
  // The nearest match to 2018 from this night is Sirius, 8.6 light-years away.
  await el("#lightYear").fill("2018");
  await click("#lightForm button");
  assert.equal(await el("#target").textContent(), "Sirius");
  assert.match(await el("#story").textContent(), /8\.6 light-years/);
  assert.match(await el("#mapTip").textContent(), /Sirius .*2018/);
  assert.ok(Number(await el("#target").getAttribute("data-alt")) > 0);
  await click("#another");
  assert.notEqual(await el("#target").textContent(), "Sirius");

  await click(".print-again");
  await el("#printDialog").waitFor();
  await el("#dedication").fill("Montréal · night of the eclipse");
  const waiting = page.waitForEvent("download");
  await click("#savePrint");
  const png = await waiting;
  assert.match(png.suggestedFilename(), /2027-02-20\.png$/);
  const bytes = await readFile(await png.path());
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), 1440);
  assert.equal(bytes.readUInt32BE(20), 1800);
  await click("#printDialog button");

  // Toronto's spring and autumn DST transitions give unequal noon-to-noon spans.
  for (const [date, minutes] of [["2027-03-13", 1380], ["2027-11-06", 1500]]) {
    await el("#nightDate").fill(date);
    assert.equal(await el("#nightRange").getAttribute("max"), String(minutes));
  }
  await click("#planOpen");
  assert.match(await el("#planWindow").textContent(), /5h 23m/);
  await click("#planNext");
  assert.match(await el("#planMonth").textContent(),/December/);
  await click("#planPrev");
  await click("#planWeekend");
  assert.match(await el("#planDate").textContent(),/Fri|Sat/);
  assert.match(await el("#planMonth").textContent(),/February 2027|March 2027/);
  const freeReady=page.waitForEvent("download");
  await click("#planSave");
  const freeFile=await freeReady;
  assert.match(await readFile(await freeFile.path(),"utf8"),/Moonless sky in Montréal/);
  await click("#planDialog form button");

  await click("#findOpen");
  await checkWidths("Path");
  await el("#lookup").fill("not an object");
  assert.equal(await el("#matches button").count(),0);
  await el("#lookup").fill("HIP 32349");
  await click("#matches button");
  assert.equal(await el("#trackName").textContent(), "Sirius");
  await el("#lookup").fill("Polaris");
  await click("#matches button");
  await click("#highPoint");
  await click("#pathJump");
  assert.equal(await el("#target").textContent(),"Polaris");
  assert.equal(await el("#sunState").textContent(),"Night");
  assert.ok(Math.abs(Number(await el("#target").getAttribute("data-alt"))-45.509)<1);
  await click("#trackOpen");
  assert.equal(await el("#trackName").textContent(), "Polaris");
  await click("#findDialog form button");

  await click("#trailsOpen");
  await checkWidths("Trails");
  await el("#expose").press("End");
  await click('[data-face="1"]');
  assert.match(await el("#trailCanvas").getAttribute("aria-label"),/East star trails .*6 h/);
  const trailReady=page.waitForEvent("download");
  await click("#saveTrail");
  const trailFile=await trailReady;
  assert.match(trailFile.suggestedFilename(),/East-360min.png/);
  const trail=await readFile(await trailFile.path());
  assert.equal(trail.readUInt32BE(16),1600);
  assert.equal(trail.readUInt32BE(20),1190);
  await click("#trailsDialog form button");
  await el("#scene").selectOption("perseids");
  assert.equal(await el("#target").getAttribute("data-object"), "perseids");
  assert.match(await el("#story").textContent(), /Meteor trails/);
  const beforePlay = await el("#nightRange").inputValue();
  await click("#spin");
  await page.waitForFunction(v => document.querySelector("#nightRange").value !== v, beforePlay);
  await click("#spin");
  assert.equal(await el("#spin").getAttribute("aria-label"), "Play sky time lapse");
  await click('.pages [href="#replay"]');
  await el("#history").waitFor();
  assert.equal(await slider.inputValue(), "29");
  assert.equal(await el("#total").textContent(), "18");
  assert.equal(await el("[data-clock=submitted]").getAttribute("aria-pressed"), "true");
  await click('.pages [href="#atlas"]');
  await el("#atlas").waitFor();
  // Complete a full randomized round, place its answer, then start again.
  for(let round=1;round<=5;round++) {
    assert.match(await el("#quizRound").textContent(),new RegExp("Round "+round+" of 5"));
    assert.equal(await el("#quizAnswers button").count(),3);
    await click("#quizHint");
    assert.match(await el("#quizClue").textContent(),/brightest star/);
    await click("#quizAnswers button:first-child");
    assert.match(await el("#quizClue").textContent(),/This is/);
    if(round===1) {
      await click("#quizLocate");
      assert.ok(Number(await el("#target").getAttribute("data-alt"))>=0);
      assert.equal(await el("#lines").getAttribute("aria-pressed"),"true");
    }
    if(round===5) assert.match(await el("#quizClue").textContent(),/scored/);
    await click("#quizNext");
  }
  assert.match(await el("#quizRound").textContent(),/Round 1 of 5 · 0 correct/);
  await el("#scene").selectOption("eclipse");
  await el("#scene").selectOption("perseids");
  const savedTime=await el("#localHour").textContent();
  await click("#notesOpen");
  await el("#entryText").fill("A <b>bright</b> sky & 2 meteors");
  await click("#writeNote");
  assert.equal(await el("#entries p").textContent(),"A <b>bright</b> sky & 2 meteors");
  assert.equal(await el("#entries p b").count(),0);
  await checkWidths("Field notes");
  await click("#entries button:nth-child(2)");
  await el("#entryText").fill("Arcs over Montréal");
  await click("#writeNote");
  const noteReady=page.waitForEvent("download");
  await click("#exportNotes");
  const note=await noteReady;
  assert.match(await readFile(await note.path(),"utf8"), /Arcs over Montréal/);
  await page.reload();
  await click("#notesOpen");
  assert.equal(await el("#entries p").textContent(),"Arcs over Montréal");
  await click("#entries button:last-child");
  assert.equal(await el("#entries article").count(),0);
  await click("#undoNote");
  await click("#entries button:first-child");
  assert.equal(await el("#localHour").textContent(), savedTime);
  assert.equal(await el("#target").getAttribute("data-object"),"perseids");
  assert.equal(await el('[data-city="Montréal"]').getAttribute("aria-pressed"),"true");
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS", mobile ? "touch emulation" : "desktop", "· 576 replay states and cumulative tallies, audio controls, layout, eleven events, calendar, atlas, DST, late arrivals, Jupiter, moonless nights, paths, trails, constellation quiz, field notes and downloads");
}

try {
  await check(false);
  await check(true);
} finally {
  await browser.close();
}
