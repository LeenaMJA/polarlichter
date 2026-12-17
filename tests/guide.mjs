// Run against the bundled page offline. Keep Eastern dates reproducible even
// when the browser's local time zone is on a different calendar day.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("../dist/index.html", import.meta.url).href;
const storageKey = "polarlichter.learn.v2";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

async function open(blocked = false) {
  const page = await browser.newPage({
    offline: true, timezoneId: "Asia/Tokyo", viewport: { width: 1280, height: 850 },
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", e => { errors.push(e.message); console.error(e); });
  page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.clock.setFixedTime(new Date("2027-02-12T16:00:00Z"));
  if (blocked) await page.addInitScript(key => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new DOMException("Storage disabled", "SecurityError");
      return get.call(this, name);
    };
  }, storageKey);
  await page.goto(url + (blocked ? "#quizzes" : ""));
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function widths(page, name) {
  const original = page.viewportSize();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() => {
      const panels = document.querySelectorAll(
        ".mast,.lesson-tail,#lesson,.world-grid,.world-info,.world-chart,.moonlab-figure," +
        ".starlab-shell,.meteorlab-shell,.auroralab-figure,.bh-layout,.bh-toolbar,.relab-shell,.evo-layout,.quiz-index,.study,.quiz-result"
      );
      return [document.documentElement, ...panels].filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => el.className || el.id || el.tagName);
    });
    assert.deepEqual(overflow, [], name+" overflow at "+width+"px: "+overflow.join(", "));
  }
  await page.setViewportSize(original);
}

async function chapter(page, key) {
  const link=page.locator(`#chapters [href="#learn/${key}"]`);
  await page.locator("#topicSwitch summary").press("Enter");
  await link.waitFor();
  await link.press("Enter");
  await page.locator(`#chapters [href="#learn/${key}"][aria-current=page]`).waitFor({state:"attached"});
  assert.ok(await link.isHidden());
  await page.locator("#learnTitle:focus").waitFor();
  assert.equal(await page.locator("#lesson a[href='#quizzes/"+key+"']").count(), 1);
  await widths(page, key);
}

async function planets(page) {
  const el = s => page.locator(s);
  await el("#learning").waitFor();
  assert.equal(new URL(page.url()).hash, "");
  assert.equal(await el(".pages [aria-current=page]").getAttribute("href"), "#learn");
  assert.equal(await el("#planetName").textContent(), "Saturn");
  assert.equal(await el("#chapters a").count(), 8);
  assert.ok(await el("#history").isHidden());
  await el('.pages a[href="#learn"]').press("Enter");
  await el("#learnTitle:focus").waitFor();
  assert.equal(await el("#planetPick button").count(), 8);
  await widths(page, "Planets");
  await el("#topicSwitch summary").press("Space");
  await page.keyboard.press("Tab");
  await el("#chapters a:focus").press("Escape");
  await el("#topicSwitch summary:focus").waitFor();
  assert.ok(await el("#chapters").isHidden());
  await el(".theory summary").press("Enter");
  assert.match(await el(".derivation").innerText(), /187,300 km/);
  await el(".theory summary").press("Enter");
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
  await chapter(page, "moon");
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
  await list.locator("a").nth(1).press("Enter");
  await page.locator(".moonlab-stops button:focus").waitFor();
  assert.equal(await page.locator(".moonlab-phase").textContent(),"Full Moon");
  await page.locator(".moonlab-range").press("Home");
  await calendar.press("Enter");
  await list.locator("a").nth(1).click();
  assert.equal(await page.locator(".moonlab-phase").textContent(),"Full Moon");
}

async function afterArchive() {
  const page=await open();
  await page.clock.setFixedTime(new Date("2028-01-02T10:00:00Z"));
  await page.locator('.pages [href="#events"]').click();
  await page.locator("#nextPhases summary").click();
  assert.equal(await page.locator(".past .sky-card").count(),11);
  assert.equal(await page.locator("#nextPhases .phase-date").count(),4);
  await page.locator("#nextPhases .phase-date").first().click();
  await page.locator(".moonlab-stops button:focus").waitFor();
  assert.equal(await page.locator(".moonlab-phase").textContent(),"First quarter");
  assert.match(await page.locator("#nextNight").textContent(),/Next phase.*2028/);
  assert.match(await page.locator("#lesson .phase-date time").first().textContent(),/Jan 4, 2028.*8:41.*EST/);
  await page.close();
}

async function starlight(page) {
  await chapter(page, "stars");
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
  await el("atlas").press("Enter");
  await page.locator("#atlas").waitFor();
  assert.equal(new URL(page.url()).hash, "#atlas/star/69673");
  assert.equal(await page.locator("#target").getAttribute("data-object"), "69673");
  assert.equal(await page.locator("#atlasLesson").getAttribute("href"),"#learn/stars");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator('.pages [href="#learn"]').click();
  // The persistent topic picker is available even before hashchange has
  // mounted the guide and moved focus back from the atlas.
  await page.locator("#planetName").waitFor();
  await page.locator("#learnTitle:focus").waitFor();
}

async function meteors(page) {
  await chapter(page, "meteors");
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
  await chapter(page, "auroras");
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
  await chapter(page,"black-holes");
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
  await chapter(page,"relativity");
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
  await chapter(page,"evolution");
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

async function events(page) {
  await page.locator("#nextNight").press("Enter");
  await page.locator("#event").waitFor();
  assert.equal(await page.locator("#eventName").textContent(), "Mars at opposition");
  await page.keyboard.press("Escape");
  await page.locator("#nextNight:focus").waitFor();
  for (const [key, target, evening, time] of [
    ["mars", "Mars", "2027-02-19", "9:00 PM EST"],
    ["eta-aquariids", "eta-aquariids", "2027-05-05", "4:30 AM EDT"],
    ["crescent", "Moon", "2027-06-08", "10:30 PM EDT"],
    ["ursids", "ursids", "2027-12-22", "11:00 PM EST"],
  ]) {
    await page.locator('.pages [href="#events"]').click();
    await page.locator(`[data-event="${key}"]`).click();
    await page.locator("#event .event-learn").waitFor();
    await page.locator("#event .atlas-link").click();
    await page.locator("#atlas").waitFor();
    assert.equal(await page.locator("#scene").inputValue(), key);
    assert.equal(await page.locator("#target").getAttribute("data-object"), target);
    assert.equal(await page.locator("#nightDate").inputValue(), evening);
    assert.equal((await page.locator("#localHour").textContent()).replace(/\s+/g, " "), time);
    assert.ok(Number(await page.locator("#target").getAttribute("data-alt")) > 0);
  }
}

// The topic questions and choices are shuffled independently. Check the
// science with an answer key that does not depend on the quiz implementation.
const moonAnswers = new Set(["19.69 days", "2.21 days", "75 minutes", "165° E"]);
async function answerMoon(page, incorrect = false) {
  await page.locator("#showChoices").press("Enter");
  const choices = page.locator("#answers button");
  await choices.first().waitFor();
  const options = await choices.evaluateAll(buttons => buttons.map(b => b.lastChild.textContent));
  assert.equal(options.length, 3);
  const correct = options.findIndex(o => moonAnswers.has(o));
  assert.ok(correct >= 0, "Unknown Moon question: "+options.join(" / "));
  assert.ok(await page.locator("#advance").isHidden());
  await choices.nth(incorrect ? (correct+1)%3 : correct).press("Enter");
  assert.ok(await choices.nth(correct).evaluate(b => b.classList.contains("right")));
  const feedback = await page.locator("#feedback").innerText();
  assert.ok(feedback.startsWith(incorrect ? "Answer — "+options[correct] : "Correct."));
  assert.ok(feedback.length > options[correct].length+35);
  assert.equal(await page.locator('#answers [aria-disabled="true"]').count(), 3);
  // Deliver a second click despite aria-disabled to exercise the score guard.
  await choices.nth(incorrect ? correct : (correct+1)%3).dispatchEvent("click");
  assert.equal(await page.locator("#feedback").innerText(), feedback);
  await page.keyboard.press("Tab");
  await page.locator("#advance:focus").waitFor();
  await page.keyboard.press("Enter");
}

async function quiz(page) {
  await page.evaluate(()=>localStorage.setItem("polarlichter.learn.v1",'["moon-2"]'));
  await page.locator('.pages [href="#quizzes"]').click();
  await page.reload();
  assert.equal(await page.locator(".quiz-dots .done").count(),0);
  await page.locator(".quiz-index").waitFor();
  await widths(page, "Quiz list");
  assert.equal(await page.locator(".quiz-index article").count(), 8);
  await page.locator('.go-quiz[href="#quizzes/moon"]').press("Enter");
  const missed = await page.locator("#studyPrompt").textContent();
  await widths(page, "Question");
  for (let i=0;i<4;i++) await answerMoon(page, i===0);
  assert.equal(await page.locator("#quizScore:focus").textContent(), "3 out of 4 correct");
  assert.equal(await page.locator(".quiz-result article h3").textContent(), missed);
  await widths(page, "Review");
  await page.locator("#retryMissed").press("Enter");
  assert.equal(await page.locator("#studyPrompt:focus").textContent(), missed);
  await answerMoon(page);
  assert.equal(await page.locator("#quizScore").textContent(), "1 out of 1 correct");
  assert.equal(await page.locator("#retryMissed").count(), 0);
  await page.locator('.results-actions [href="#quizzes"]').click();
  await page.locator(".quiz-index").waitFor();
  await page.reload();
  assert.equal(await page.locator(".quiz-dots .done").count(), 4);
  const progress = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.equal(await page.evaluate(()=>localStorage.getItem("polarlichter.learn.v1")),'["moon-2"]');
  assert.deepEqual(progress.sort(), ["moon-0","moon-1","moon-2","moon-3"]);

  await page.locator('[href="#quizzes/mixed"]').press("Enter");
  const prompts = new Set(), topics = new Map();
  let score = 0;
  for (let i=0;i<16;i++) {
    prompts.add(await page.locator("#studyPrompt").textContent());
    const label = await page.locator(".study-main .overline").textContent();
    const name = label.split("/")[0].trim();
    topics.set(name, (topics.get(name) ?? 0)+1);
    assert.ok(label.endsWith("Question "+(i+1)+" of 16"));
    await page.locator("#showChoices").click();
    await page.locator("#answers button").first().click();
    const feedback = await page.locator("#feedback").innerText();
    assert.match(feedback, /^(Correct\.|Answer — )/);
    if (feedback.startsWith("Correct.")) score++;
    await page.locator("#advance").click();
  }
  assert.equal(prompts.size, 16);
  assert.deepEqual([...topics.values()], [2,2,2,2,2,2,2,2]);
  assert.equal(await page.locator("#quizScore").textContent(), score+" out of 16 correct");
  await page.locator("#newRound").press("Enter");
  assert.match(await page.locator(".study-main .overline").textContent(), /Question 1 of 16/);
}

// Check displayed precision and keyboard-only grading on all problems.
// The list is keyed by prompt fragments so shuffled order cannot affect it.
async function calculations() {
  const page=await open();
  const key=new Map([
    ["circular ring projects", ["18.1"]],
    ["narrow rings", ["1.59"]],
    ["eccentricity", ["2.78"]],
    ["returns to opposition", ["687"]],
    ["waning and 75%", ["19.69"]],
    ["365.26 days", ["2.21"]],
    ["umbra", ["75"]],
    ["Saros", ["165"]],
    ["Rigel", ["2.25e3"]],
    ["Dust adds", ["501"]],
    ["red giant", ["40"]],
    ["uniform space densities", ["8"]],
    ["120 km from", ["14.3"]],
    ["30-minute watch", ["120"]],
    ["calibration error", ["1.15"]],
    ["Poisson", ["36","8.5"]],
    ["110 s", ["8.3"]],
    ["equal energy", ["1.13"]],
    ["cameras", ["118"]],
    ["minimum number", ["28"]],
    ["shadow diameter",["4.06"]],
    ["hovering beacon",["5.56"]],
    ["disk tracer",["220"]],
    ["thin accretion disk",["269"]],
    ["light clock",["0.745"]],
    ["station beacons",["6"]],
    ["opposite jets",["0.962"]],
    ["receding galaxy",["0.385"]],
    ["turnoff mass",["1.01"]],
    ["shed its envelope",["25"]],
    ["radial pulsation",["9.66"]],
    ["collapsing core",["6"]]
  ]);
  for(const topic of ["planets","moon","stars","meteors","auroras","black-holes","relativity","evolution"]){
    await page.locator('.pages [href="#quizzes"]').press("Enter");
    await page.locator('.go-quiz[href="#quizzes/'+topic+'"]').press("Enter");
    for(let i=0;i<4;i++){
      const prompt=await page.locator("#studyPrompt").textContent();
      const match=[...key.keys()].find(k=>prompt.includes(k));
      assert.ok(match,prompt);
      const values=key.get(match);
      key.delete(match);
      const fields=page.locator("#calculation input");
      assert.equal(await fields.count(),values.length);
      assert.ok(await page.locator("#answers").isHidden());
      if(key.size===31){
        for(const invalid of ["","1e999","   ","0x20","2,34","12 km"]){
          await fields.first().fill(invalid);
          await fields.first().press("Enter");
          await page.locator('[aria-invalid="true"]:focus').waitFor();
          assert.ok(await page.locator("#advance").isHidden());
        }
      }
      if(values.length===2)await widths(page,"Rate with uncertainty");
      for(const [j,v] of values.entries())await fields.nth(j).fill(v);
      await fields.last().press("Enter");
      assert.match(await page.locator("#feedback:focus").textContent(),/^Correct\./);
      await fields.last().press("Enter");
      await page.locator("#advance").press("Enter");
    }
    assert.equal(await page.locator("#quizScore").textContent(),"4 out of 4 correct");
  }
  assert.equal(key.size,0);
  await page.locator("#newRound").press("Enter");
  await page.locator("#calculation input").fill("0");
  await page.locator("#calculation input").press("Enter");
  assert.match(await page.locator("#feedback:focus").textContent(),/^Answer — /);
  await page.keyboard.press("Tab");
  await page.locator("#advance:focus").waitFor();
  await page.close();
}

async function blockedProgress() {
  const page = await open(true);
  assert.match(await page.locator("#lesson .diagram-note").innerText(), /only in this tab/);
  await page.locator('.go-quiz[href="#quizzes/moon"]').click();
  await answerMoon(page);
  await page.locator('.study-left a[href="#quizzes"]').click();
  await page.locator(".quiz-index").waitFor();
  assert.equal(await page.locator(".quiz-dots .done").count(), 1);
  await page.reload();
  assert.equal(await page.locator(".quiz-dots .done").count(), 0);
  await page.close();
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
  await events(page);
  await quiz(page);
  await page.close();
  await afterArchive();
  await calculations();
  await blockedProgress();
  assert.deepEqual(errors, []);
  console.log("PASS offline guide · eight lessons, 5 widths, keyboard, event and atlas links, 32 numerical solutions, quiz scoring, retries, mixed rounds and progress.");
} finally {
  await browser.close();
}
