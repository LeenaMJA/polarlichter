// Run after npm run build with a local Google Chrome installation.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const pageUrl = new URL("../dist/index.html", import.meta.url).href;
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
  async function checkWidths(section) {
    const original = page.viewportSize();
    for (const width of [320, 390, 525, 526, 621, 768, 960, 961, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 850 });
      const overflow = await page.evaluate(() => {
        const panels = document.querySelectorAll(
          ".mast,.event-tools,.sky-card,dialog[open],.planner,.jove"
        );
        return [document.documentElement, ...panels].filter(n => n.scrollWidth > n.clientWidth + 1)
          .map(n => n.className || n.tagName);
      });
      if (overflow.length) errors.push(`${section} overflow at ${width}px: ${overflow.join(", ")}`);
    }
    await page.setViewportSize(original);
  }

  await page.clock.setFixedTime(new Date("2026-12-15T15:00:00Z"));
  await page.goto(pageUrl+"#events");
  await page.evaluate(() => document.fonts.ready);
  await el("#guide").waitFor();
  await checkWidths("Events");
  assert.equal(await el(".sky-card").count(), 11);
  assert.equal(await el(".up-next").textContent(), "In 2 days");
  for (const kind of ["planet", "moon", "meteor"]) {
    await click(`[data-kind=${kind}]`);
    assert.equal(await el(".sky-card").count(), kind==="moon"?3:4);
    assert.equal(await el("#nextPhases").isVisible(), kind==="moon");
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
    const topic = ["cold-moon", "eclipse", "crescent"].includes(key) ? "orbits/3"
      : ["quadrantids", "eta-aquariids", "ursids", "perseids"].includes(key) ? "sky/1" : "orbits/1";
    assert.equal(await el("#event .event-learn").getAttribute("href"), "#courses/" + topic);
    assert.equal(await el("#eventTransit").count(), Number(key === "transit"));
    if (key === "perseids") {
      const waiting = page.waitForEvent("download");
      await click("#event .save");
      const download = await waiting;
      assert.equal(download.suggestedFilename(), "perseids.ics");
      assert.equal(await readFile(await download.path(), "utf8"), ics);
    }
    await click("#event form button");
  }
  await click("[data-event=transit]");
  await el("#eventTransit").press("Enter");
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
  assert.match(await el("#joveTime").textContent(), /2:25.*EST/);
  await click("#joveReset");
  assert.match(await el("#joveTime").textContent(), /1:25.*EST/);
  await page.keyboard.press("Escape");
  assert.ok(await el("#event").isVisible());
  assert.equal(await page.evaluate(() => document.activeElement.id), "eventTransit");
  await page.keyboard.press("Escape");
  assert.equal(await el("dialog[open]").count(), 0);

  await el("#guidePlan").press("Enter");
  assert.equal(await el("#planCity").inputValue(), "Ottawa");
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
  await page.keyboard.press("ArrowRight");
  assert.match(await el("#planDate").textContent(), /Dec 11/);
  await click("#planNext");
  assert.match(await el("#planMonth").textContent(), /January 2027/);
  await click("#planPrev");
  await el("#planCity").selectOption("Montréal");
  assert.match(await el("#planDate").textContent(), /Dec 11/);
  assert.match(await el("#planPlace").textContent(), /Montréal/);
  await click("#planWeekend");
  assert.match(await el("#planDate").textContent(), /Fri|Sat/);
  const waiting = page.waitForEvent("download");
  await click("#planSave");
  const download = await waiting;
  assert.match(await readFile(await download.path(), "utf8"), /Moonless sky in Montréal/);
  await page.keyboard.press("Escape");
  await click("[data-event=transit]");
  await click("#eventTransit");
  assert.match(await el("#joveAltitude").textContent(), /Montréal/);
  await click("#joveDialog form button");
  await click("#event form button");

  await page.clock.setFixedTime(new Date("2027-02-21T02:00:00Z"));
  await click("[data-kind=all]");
  assert.equal(await el(".past .sky-card").count(), 6);
  assert.equal(await el("#schedule > .event-grid .sky-card").count(), 5);
  await click(".past summary");
  await click("[data-event=eclipse]");
  assert.equal(await el("#event .save").count(), 0);
  await el("#event .event-learn").press("Enter");
  await page.waitForURL(pageUrl+"#courses/orbits/3");
  assert.ok(!await el("#event").isVisible());
  await page.clock.setFixedTime(new Date("2028-01-02T10:00:00Z"));
  await page.goBack();
  await el("#guide").waitFor();
  assert.equal(await el(".past[open] .sky-card").count(), 11);
  await click("#nextPhases summary");
  const phases = el("#nextPhases .phase-date");
  assert.equal(await phases.count(), 4);
  const nextPhase = await phases.first().getAttribute("href");
  assert.match(nextPhase, /^#courses\/orbits\/3\/[0246]$/);
  await phases.first().press("Enter");
  await page.waitForURL(pageUrl + nextPhase);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS", mobile ? "touch emulation" : "desktop", "· 11 events, calendar files, transit, moonless nights, course links and layout");
}

try {
  await check(false);
  await check(true);
} finally {
  await browser.close();
}
