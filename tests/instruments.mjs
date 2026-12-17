// Run against the bundled page offline. Keep Eastern dates reproducible even
// when the browser's local time zone is on a different calendar day.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("../dist/index.html", import.meta.url).href;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

async function open() {
  const page = await browser.newPage({
    offline: true, timezoneId: "Asia/Tokyo", viewport: { width: 1280, height: 850 },
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", e => { errors.push(e.message); console.error(e); });
  page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.clock.setFixedTime(new Date("2027-02-12T16:00:00Z"));
  return page;
}

// Each model lives inside a course lesson. Hash-only navigation can resolve
// before the course has mounted, so wait for the specific instrument.
async function instrument(page, route, selector) {
  const hash = "#courses/" + route;
  await page.goto(url + hash);
  await page.locator("#demonstration " + selector).waitFor();
  assert.equal(new URL(page.url()).hash, hash);
  await page.evaluate(() => document.fonts.ready);
  await widths(page, route);
}

async function widths(page, name) {
  const original = page.viewportSize();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() => {
      const panels = document.querySelectorAll(
        ".mast,#lesson,#demonstration,.world-grid,.world-info,.world-chart,.moonlab-figure," +
        ".starlab-shell,.meteorlab-shell,.auroralab-figure,.bh-layout,.bh-toolbar,.relab-shell,.evo-layout"
      );
      return [document.documentElement, ...panels].filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => el.className || el.id || el.tagName);
    });
    assert.deepEqual(overflow, [], name+" overflow at "+width+"px: "+overflow.join(", "));
  }
  await page.setViewportSize(original);
  // Let ResizeObserver rescale the canvas before sampling it or clicking it.
  await page.evaluate(() => new Promise(done =>
    requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function planets(page) {
  await instrument(page, "orbits/1", "#planetName");
  const el = s => page.locator(s);
  assert.equal(await el("#planetName").textContent(), "Saturn");
  assert.equal(await el("#planetPick button").count(), 8);
  assert.match(await el("#worldHint").textContent(), /0\.309$/);
  await el("#useDate").press("Enter");
  assert.equal(await el("#planetValue").textContent(),"7.8°");
  assert.match(await el("#worldHint").textContent(), /0\.136$/);
  await el("#planetRange").press("Home");
  assert.equal(await el("#planetValue").textContent(), "0°");
  assert.match(await el("#worldHint").textContent(), /0\.000$/);
  await el("#worldLabels").press("Space");
  assert.equal(await el("#worldLabels").getAttribute("aria-pressed"), "true");
  await el("#planetNext").press("Enter");
  assert.equal(await el("#planetName").textContent(), "Uranus");
  await el("#planetPick button").first().click();
  assert.equal(await el("#orbitYear").textContent(), "88 days");
  await el("#planetPrev").press("Enter");
  assert.equal(await el("#planetName").textContent(), "Neptune");
  await el("#orbitMap").press("Enter");
  assert.equal(await el("#orbitMap").getAttribute("aria-pressed"), "true");
  assert.match(await el("#world").getAttribute("aria-label"), /Neptune.*compressed/i);
  assert.match(await el("#worldHint").textContent(), /^(29|30)\.\d+ AU · 5\.\d+ km\/s$/);
  await el("#worldPlay").press("Enter");
  await page.waitForFunction(() => document.querySelector("#planetRange").valueAsNumber > 0);
  await el("#worldPlay").press("Enter");
  assert.equal(await el("#worldPlay").getAttribute("aria-label"), "Play orbits");
  await el("#portrait").press("Enter");
  assert.ok(await el("#worldPlay").isHidden());
}

async function moon(page) {
  await instrument(page, "orbits/3", ".moonlab-range");
  const range = page.locator(".moonlab-range");
  const stops = page.locator(".moonlab-stops button");
  assert.equal(await stops.count(), 8);
  const light = [0,15,50,85,100,85,50,15];
  for (const [i, percent] of light.entries()) {
    await stops.nth(i).press("Enter");
    assert.equal(await page.locator(".moonlab-phase").textContent(), await stops.nth(i).textContent());
    assert.equal(await page.locator(".moonlab-light").textContent(), percent+"% illuminated");
    assert.ok((await range.getAttribute("aria-valuetext")).includes(percent+"% illuminated"));
  }
  await page.locator(".moonlab-now").press("Enter");
  assert.equal(await page.locator(".moonlab-angle").textContent(),"D = 73.2°");
  assert.equal(await page.locator(".moonlab-fraction").textContent(),"k = 0.355");
  assert.match(await page.locator(".moonlab-ephemeris").textContent(), /D = 69\.2° · k = 0\.324/);
  await range.press("Home");
  assert.ok(!await page.locator(".moonlab-ephemeris").textContent());
  await range.press("ArrowRight");
  const start = Number(await range.inputValue());
  assert.ok(start > 0);
  await page.locator(".moonlab-play").press("Enter");
  await page.waitForFunction(n => document.querySelector(".moonlab-range").valueAsNumber > n, start);
  await range.press("ArrowLeft");
  assert.equal(await page.locator(".moonlab-play").getAttribute("aria-label"), "Play lunar cycle");
}

async function phaseCalendar(page) {
  const calendar=page.locator("#lesson .phase-calendar summary");
  await calendar.press("Enter");
  const list=page.locator("#lesson .phase-list");
  assert.deepEqual(await list.locator("b").allTextContents(),["First quarter","Full Moon","Last quarter","New Moon"]);
  assert.match(await list.locator("time").nth(1).textContent(),/Feb 20, 2027.*6:24.*EST/);
  const expected = [2,4,6,0].map(step => "#courses/orbits/3/" + step);
  assert.deepEqual(await list.locator("a").evaluateAll(links => links.map(a => a.hash)), expected);
  await list.locator("a").nth(1).press("Enter");
  await page.locator(".moonlab-stops button:focus").waitFor();
  assert.equal(new URL(page.url()).hash, expected[1]);
  assert.equal(await page.locator(".moonlab-phase").textContent(),"Full Moon");
  await page.locator(".moonlab-range").press("Home");
  assert.equal(await page.locator(".moonlab-phase").textContent(),"New Moon");
  // A repeated click on the same hash should restore the displayed phase.
  if (!await list.isVisible()) await calendar.press("Enter");
  await list.locator("a").nth(1).click();
  await page.locator(".moonlab-stops button:focus").waitFor();
  assert.equal(await page.locator(".moonlab-phase").textContent(),"Full Moon");
}

async function starlight(page) {
  await instrument(page, "stars/1", ".starlab-select");
  const el = s => page.locator(".starlab-"+s);
  assert.equal(await el("select option").count(), 2512);
  assert.equal(await el("name").textContent(), "Sirius");
  assert.equal(await el("app").textContent(), "−1.44");
  assert.equal(await el("abs").textContent(), "1.45");
  assert.match(await el("rank").textContent(), /2,064 of 2,512/);
  assert.equal(await el("reference").inputValue(),"24436");
  assert.equal(await el("flux").textContent(),"4.45×");
  assert.equal(await el("luminosity").textContent(),"0.000442×");
  await el("swap").press("Enter");
  assert.equal(await el("flux").textContent(),"0.225×");
  assert.equal(await el("luminosity").textContent(),"2,260×");
  await el("swap").press("Enter");
  await el("reference").selectOption("32349");
  assert.equal(await el("flux").textContent(),"1×");
  assert.equal(await el("luminosity").textContent(),"1×");
  await el("mode [data-view=apparent]").press("Space");
  assert.match(await el("rank").textContent(), /Rank 1 of 2,512/);
  await el("picks [data-hip='24436']").press("Enter");
  assert.equal(await el("name").textContent(), "Rigel");
  assert.equal(await el("abs").textContent(), "−6.93");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await el("mode [data-view=absolute]").click();
  await el("plot canvas").click({ position: { x: 30, y: 300 } });
  assert.notEqual(await el("name").textContent(), "Rigel");
  await el("select").selectOption("69673");
  assert.equal(await el("name").textContent(), "Arcturus");
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

async function meteors(page) {
  await instrument(page, "sky/1", ".meteorlab-sky");
  const sky=page.locator(".meteorlab-sky");
  const status=page.locator(".meteorlab-status");
  const fit=page.locator(".meteorlab-fit");
  await sky.press("ArrowRight");
  await sky.press("Shift+ArrowUp");
  assert.equal(await status.textContent(),"Estimate (0.510, 0.349)");
  await sky.press("Enter");
  assert.equal(await fit.getAttribute("aria-pressed"),"true");
  assert.match(await status.textContent(), /0\.642, 0\.409.*RMS residual 0\.0055.*Your offset 0\.1451/);
  await page.locator(".meteorlab-model summary").press("Space");
  assert.equal(await page.locator(".meteorlab-data tr").count(),7);
  await widths(page,"Meteor fit and data");
  const first=await page.locator(".meteorlab-data").innerText();
  await page.locator(".meteorlab-next").press("Enter");
  await page.locator(".meteorlab-sky:focus").waitFor();
  assert.notEqual(await page.locator(".meteorlab-data").innerText(),first);
  assert.equal(await fit.getAttribute("aria-pressed"),"false");
  await fit.press("Space");
  assert.match(await status.textContent(), /RMS residual/);
}

async function auroras(page) {
  await instrument(page, "sky/3", ".auroralab-title");
  for (const [colour, gas] of [["red","Oxygen"], ["green","Oxygen"], ["pink","Nitrogen"]]) {
    await page.locator(`[data-aurora=${colour}]`).press("Enter");
    assert.equal(await page.locator(".auroralab-title").textContent(), gas);
    assert.equal(await page.locator(".auroralab-guide > div:visible").count(), 1);
    assert.ok(await page.locator(".auroralab-"+colour).isVisible());
  }
  await page.locator("[data-aurora=all]").click();
  assert.equal(await page.locator(".auroralab-guide > div:visible").count(), 3);
  await page.locator(".auroralab-labels").press("Space");
  assert.ok(await page.locator(".auroralab-guide").isHidden());
  await page.locator(".auroralab-model summary").press("Enter");
  const rate=page.locator(".auroralab-rate");
  const yields=async()=>page.locator(".auroralab-red-fraction,.auroralab-green-fraction").allTextContents();
  assert.deepEqual(await yields(),["8.3%","93.5%"]);
  for(let i=0;i<10;i++) await rate.press("ArrowRight");
  assert.equal(await rate.getAttribute("aria-valuetext"),"1 per second");
  assert.deepEqual(await yields(),["0.9%","58.8%"]);
  await widths(page,"Oxygen emission model");
}

async function blackHoles(page) {
  await instrument(page, "gravity/3", ".bh-scene");
  const el=name=>page.locator(".bh-"+name);
  const range=el("range");
  assert.equal(await el("value").textContent(),"80°");
  // Check for emitted light on the far side above the hole. A straight
  // projection at 80 degrees cannot reach the top quarter of the image.
  const upperArc=()=>page.evaluate(()=>{
    const c=document.querySelector(".bh-scene");
    const pixels=c.getContext("2d").getImageData(c.width*.4,c.height*.13,c.width*.2,c.height*.12).data;
    let bright=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>90)bright++;
    return bright/pixels.length;
  });
  await page.waitForFunction(()=>document.querySelector(".bh-scene").width!==300);
  assert.ok(await upperArc()>.1);
  const probe=el("probe");
  const box=await probe.boundingBox();
  const sample=async(x,y)=>probe.click({position:{x:box.width*x,y:box.height*y}});
  await probe.press("Enter");
  assert.match(await el("caption").textContent(),/Direct image.*r ≈.*νobs/);
  const reading=await el("caption").textContent();
  await probe.press("ArrowRight");
  assert.notEqual(await el("caption").textContent(),reading);
  await sample(.5,.5);
  assert.match(await el("caption").textContent(),/Captured ray/);
  await sample(.5,.80);
  assert.match(await el("caption").textContent(),/Second crossing/);
  await sample(.33,.60);
  assert.match(await el("caption").textContent(),/νemit ≈ 1\./);
  await sample(.67,.56);
  assert.match(await el("caption").textContent(),/νemit ≈ 0\./);
  await probe.press("Escape");
  assert.ok(await el("point").isHidden());
  await el("bending input").press("Space");
  await page.waitForFunction(()=>{
    const c=document.querySelector(".bh-scene");
    return c.getContext("2d").getImageData(c.width*.5,c.height*.2,1,1).data[0]<50;
  });
  assert.ok(await upperArc()<.01);
  await range.press("Home");
  assert.equal(await el("value").textContent(),"0°");
  await el("reset").press("Enter");
  assert.ok(await el("bending input").isChecked());
  await el("play").press("Space");
  assert.equal(await el("play").getAttribute("aria-label"),"Pause disk animation");
  await el("rays").press("Enter");
  assert.match(await el("result").textContent(),/Deflection 125.0°/);
  await el("reset").press("Enter");
  assert.equal(await el("result").textContent(),"Critical orbit");
  await range.press("ArrowLeft");
  assert.equal(await el("result").textContent(),"Captured");
  await range.press("ArrowRight");
  await range.press("ArrowRight");
  assert.match(await el("result").textContent(),/519.8°/);
  await el("method summary").press("Enter");
  await widths(page,"Photon paths");
  await el("play").press("Enter");
  assert.equal(await el("play").getAttribute("aria-label"),"Pause photon path");
}

async function relativity(page) {
  await instrument(page, "gravity/1", ".relab-speed");
  const el=name=>page.locator(".relab-"+name);
  assert.equal(await el("gamma").textContent(),"1.667");
  assert.equal(await el("labtime").textContent(),"1.667 s");
  assert.equal(await el("travel").textContent(),"1.333 ls");
  await el("phase").press("End");
  assert.equal(await el("time").textContent(),"1.667 s");
  await page.locator("[data-frame=clock]").press("Enter");
  assert.equal(await el("time").textContent(),"1.000 s");
  assert.equal(await el("phase").inputValue(),"1000");
  await page.locator("[data-frame=lab]").press("Space");
  await el("front").press("Enter");
  assert.equal(await el("front").getAttribute("aria-pressed"),"false");
  await el("speed").press("End");
  assert.equal(await el("gamma").textContent(),"7.089");
  await el("speed").press("Home");
  assert.equal(await el("gamma").textContent(),"1.000");
  assert.equal(await el("travel").textContent(),"0.000 ls");
  await el("phase").press("Home");
  await el("play").press("Enter");
  await page.waitForFunction(()=>document.querySelector(".relab-phase").valueAsNumber>0);
  await el("phase").press("ArrowLeft");
  assert.equal(await el("play").getAttribute("aria-label"),"Play light clock");
  await el("method summary").press("Space");
  await widths(page,"Light clock with notes");
}

async function evolution(page) {
  await instrument(page, "stars/3", ".evo-range");
  const el=name=>page.locator(".evo-"+name);
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await el("name").textContent(),"Main sequence");
  assert.equal(await el("temp").textContent(),"5,772 K");
  assert.equal(await el("radius").textContent(),"1 R☉");
  await el("range").press("ArrowRight");
  assert.equal(await el("name").textContent(),"Red giant");
  assert.equal(await el("radius").textContent(),"258 R☉");
  await el("range").press("End");
  assert.equal(await el("name").textContent(),"White dwarf");
  assert.equal(await el("radius").textContent(),"0.0133 R☉");
  await el('mass [data-mass="15"]').press("Enter");
  assert.equal(await el("name").textContent(),"Main sequence");
  await el("range").press("End");
  assert.equal(await el("name").textContent(),"Core collapse");
  assert.ok(await el("readings").isHidden());
  await el("method summary").press("Space");
  await widths(page,"Massive star endpoint");
  await el("play").press("Enter");
  assert.equal(await el("name").textContent(),"Main sequence");
  assert.ok(await el("readings").isVisible());
  await page.waitForFunction(()=>document.querySelector(".evo-range").valueAsNumber>0);
  await el("play").press("Enter");
  assert.equal(await el("play").getAttribute("aria-label"),"Play stellar evolution");
  await page.emulateMedia({reducedMotion:"no-preference"});
}


try {
  const page = await open();
  await planets(page);
  await moon(page);
  await phaseCalendar(page);
  await starlight(page);
  await meteors(page);
  await auroras(page);
  await blackHoles(page);
  await relativity(page);
  await evolution(page);
  await page.close();
  assert.deepEqual(errors, []);
  console.log("PASS offline course instruments · eight models, five widths, lunar dates, keyboard controls and physical readouts.");
} finally {
  await browser.close();
}
