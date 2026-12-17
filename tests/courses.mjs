// Complete the courses in the offline bundle using the same controls as a reader.
// Keep the answers independent of the curriculum's grading functions.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("../dist/index.html", import.meta.url).href;
const key = "polarlichter.courses.v1";
const broken = '{"done":["gravity/4"],';
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

async function open(failure) {
  const page = await browser.newPage({
    offline: true, reducedMotion: "reduce", timezoneId: "Asia/Tokyo",
    viewport: { width: failure ? 390 : 1280, height: 850 },
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", e => { errors.push(e.message); console.error(e); });
  page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.clock.setFixedTime(new Date("2027-02-12T16:00:00Z"));
  if (failure) await page.addInitScript(({ key, broken, failure }) => {
    if (failure === "corrupt") return localStorage.setItem(key, broken);
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException("Storage full", "QuotaExceededError");
      return set.call(this, name, value);
    };
  }, { key, broken, failure });
  await page.goto(url + "#courses");
  await page.locator(".course-list a.course-row").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function repeat(page, selector, arrow, count) {
  await page.locator(selector).focus();
  for (let i = 0; i < count; i++) await page.keyboard.press(arrow);
}

const lessons = {
  gravity: [
    ["1.25 s", "15 min", async page => {
      await repeat(page, ".relab-speed", "ArrowLeft", 20);
      assert.equal(await page.locator(".relab-labtime").innerText(), "1.250 s");
    }],
    ["c²Δt² − Δx²", "5 years", async page => {
      await page.locator(".relab-phase").press("End");
      await page.locator("[data-frame=clock]").press("Enter");
      assert.equal(await page.locator(".relab-time").innerText(), "1.000 s");
    }],
    ["The arch disappears", "0.174", async page => {
      await page.locator(".bh-bending input").press("Space");
      assert.equal(await page.locator(".bh-value").innerText(), "80°");
    }],
    ["More than a full turn", "It is captured", async page => {
      await page.locator(".bh-rays").press("Enter");
      await page.locator(".bh-reset").press("Enter");
      await page.locator(".bh-range").press("ArrowRight");
      assert.match(await page.locator(".bh-result").innerText(), /519\.8°/);
    }],
  ],
  stars: [
    ["Sirius", "1.1", async page => {
      await page.locator("[data-view=apparent]").press("Enter");
      assert.equal(await page.locator(".starlab-flux").innerText(), "4.45×");
    }],
    ["About 2,250×", "10", async page => {
      await page.locator(".starlab-swap").press("Enter");
      await page.locator("[data-view=absolute]").press("Enter");
      assert.equal(await page.locator(".starlab-luminosity").innerText(), "2,260×");
    }],
    ["258 R☉", "4×", async page => {
      await page.locator(".evo-range").press("ArrowRight");
      assert.equal(await page.locator(".evo-radius").innerText(), "258 R☉");
    }],
    ["Electron capture", "Remnant mass", async page => {
      await page.locator('[data-mass="15"]').press("Enter");
      await page.locator(".evo-range").press("End");
      assert.equal(await page.locator(".evo-name").innerText(), "Core collapse");
    }],
  ],
  orbits: [
    ["14.5°", "50%", async page => {
      await page.locator("#worldLabels").press("Space");
      await repeat(page, "#planetRange", "ArrowLeft", 35);
      assert.match(await page.locator("#worldHint").innerText(), /0\.250$/);
    }],
    ["Near perihelion", "1.52", async page => {
      await page.locator("#orbitMap").press("Enter");
      await page.locator("#planetPick button").first().press("Enter");
      // 2027-02-06 UTC, near perihelion. Position updates on the next frame.
      await repeat(page, "#planetRange", "ArrowLeft", 6);
      await page.locator("#worldHint").filter({ hasText: "0.308 AU · 58.97 km/s" }).waitFor();
    }],
    ["Two", "270°", async page => {
      const stops = page.locator(".moonlab-stops button");
      await stops.nth(2).press("Enter");
      await stops.nth(6).press("Enter");
      assert.equal(await page.locator(".moonlab-angle").innerText(), "D = 270.0°");
    }],
    ["Near a full Moon", "9.84 days", async page => {
      await page.locator(".moonlab-stops button").nth(5).press("Enter");
      await repeat(page, ".moonlab-range", "ArrowRight", 12);
      assert.equal(await page.locator(".moonlab-light").innerText(), "75% illuminated");
    }],
  ],
  sky: [
    ["Fit perpendicular offsets", "It quadruples", async page => {
      await page.locator(".meteorlab-sky").press("Enter");
      assert.match(await page.locator(".meteorlab-status").innerText(), /RMS residual 0\.0055/);
    }],
    ["5°", "0.020", async page => {
      await page.locator(".meteorlab-fit").press("Enter");
      await repeat(page, ".meteorlab-sky", "ArrowRight", 14);
      await repeat(page, ".meteorlab-sky", "ArrowDown", 6);
      assert.match(await page.locator(".meteorlab-status").innerText(), /Your offset 0\.00/);
    }],
    ["Red · 110 s", "0.0091 s⁻¹", async page => {
      await page.locator("[data-aurora=green]").press("Enter");
      await page.locator("[data-aurora=red]").press("Enter");
      assert.equal(await page.locator(".auroralab-title").innerText(), "Oxygen");
    }],
    ["0.50", "0.082 s⁻¹", async page => {
      await page.locator(".auroralab-model summary").press("Enter");
      await repeat(page, ".auroralab-rate", "ArrowRight", 10);
      assert.equal(await page.locator(".auroralab-red-fraction").innerText(), "0.9%");
    }],
  ],
};

async function choose(page, group, answer) {
  const buttons = page.locator(group + " button");
  await buttons.first().waitFor();
  assert.equal(await buttons.count(), 3);
  const choices = await buttons.allTextContents();
  const index = choices.indexOf(answer);
  assert.notEqual(index, -1, answer + " missing from " + choices.join(" / "));
  await buttons.nth(index).press("Enter");
}

const read = page => page.evaluate(name => localStorage.getItem(name), key);
const rows = page => page.locator(".course-list a.course-row");

async function start(page, course, lesson) {
  const hash = "#courses/" + course + "/" + lesson;
  await rows(page).and(page.locator('[href="' + hash + '"]')).press("Enter");
  await page.locator("#predict button").first().waitFor();
  assert.equal(new URL(page.url()).hash, hash);
}

async function complete(page, course, lesson, retry = false) {
  const [prediction, answer, measure] = lessons[course][lesson - 1];
  const done = page.locator(".course-done");
  const check = page.locator("#check");
  const apply = page.locator("#apply button").first();
  if (retry) {
    const syllabus = page.locator(".syllabus summary");
    await syllabus.press("Enter");
    await page.locator(".syllabus a").first().waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".syllabus:not([open]) summary:focus").waitFor();
    await page.keyboard.press("Tab");
    await page.locator("#predict button:focus").waitFor();
    // An incorrect prediction still opens the experiment. The initial 0.80c
    // speed is the wrong measurement for a tick of 1.25 seconds.
    await choose(page, "#predict", "0.80 s");
    await check.press("Enter");
    await page.locator("#issue:focus").filter({ hasText: /\S/ }).waitFor();
    assert.ok(await apply.isHidden());
    assert.ok(await done.isHidden());
  } else {
    await choose(page, "#predict", prediction);
  }
  await measure(page);
  await check.press("Enter");
  await apply.waitFor();
  assert.equal(await page.locator("#finding:focus").textContent(),
    retry ? "Compare your prediction" : "Your prediction held up");
  if (retry) {
    assert.ok((await page.locator(".comparison").textContent()).includes(prediction));
    await choose(page, "#apply", "9.6 min");
    assert.match(await page.locator("#reason").textContent(), /^Try again\./);
    assert.ok(await done.isHidden());
    assert.deepEqual(JSON.parse(await read(page))?.done ?? [], []);
  }
  await choose(page, "#apply", answer);
  await done.waitFor();
  assert.match(await page.locator("#success:focus").textContent(),
    lesson === 4 ? /^Course complete/ : /^Lesson complete/);
  if (lesson < 4) {
    const link = page.locator(".next-lesson");
    const hash = "#courses/" + course + "/" + (lesson + 1);
    assert.equal(await link.getAttribute("href"), hash);
    await link.press("Enter");
    await done.waitFor({ state: "hidden" });
    await page.locator("#predict button").first().waitFor();
    assert.equal(new URL(page.url()).hash, hash);
  } else {
    assert.equal(await page.locator(".next-lesson").getAttribute("href"), "#courses");
  }
}

async function catalog(page) {
  await page.locator('.pages [href="#courses"]').press("Enter");
  await rows(page).first().waitFor();
  assert.equal(await page.locator(".course-list:not(.levels) .course-row").count(),4);
}

async function navigation() {
  const page = await open();
  const sentinel = {"polarlichter.notes.v1": "private notes", "polarlichter.learn.v2": '["moon-2"]'};
  await page.evaluate(data => {
    for (const [name, value] of Object.entries(data)) localStorage.setItem(name, value);
  }, sentinel);
  await page.locator('.pages [href="#finished"]').press("Enter");
  await page.locator(".history-empty a").press("Enter");
  await page.locator(".course-list .course-row").first().waitFor();
  for (const locked of ["gravity-2","gravity-3","exoplanets","case1","gravity-02","toString"]) {
    await page.goto(url+"#courses/"+locked+"/1");
    await page.locator(".course-list .course-row").first().waitFor();
    assert.equal(await page.locator("#demonstration").count(),0);
  }
  for (const hash of ["", "#learn", "#atlas", "#replay"]) {
    await page.goto(url + hash);
    await page.waitForURL(url + "#courses");
    await rows(page).first().waitFor();
    assert.equal(await page.locator('a[href^="#atlas"],a[href^="#learn"],a[href^="#replay"]').count(),0);
  }
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({width, height:844});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await start(page,"gravity",1);
  await page.locator(".syllabus summary").press("Enter");
  await page.locator(".syllabus a").last().press("Enter");
  await page.waitForURL(url + "#courses/gravity/4");
  await page.locator(".bh-rays").click();
  await page.locator(".bh-reset").click();
  await page.locator(".bh-plus").click();
  assert.match(await page.locator(".bh-result").textContent(),/519\.8°/);
  await page.locator(".bh-minus").click();
  assert.equal(await page.locator(".bh-result").textContent(),"Critical orbit");
  await catalog(page);
  assert.deepEqual(JSON.parse(await read(page)).done,[]);
  for (const [name, value] of Object.entries(sentinel)) {
    assert.equal(await page.evaluate(k => localStorage.getItem(k),name),value);
  }
  await page.close();
}

async function curriculum() {
  const page = await open();
  const expected = [];
  assert.deepEqual(await page.locator(".pages a").allTextContents(), ["Courses", "Finished", "Events", "Quizzes"]);
  assert.equal(await rows(page).count(), 4);
  for (const course of Object.keys(lessons)) {
    await start(page, course, 1);
    for (let lesson = 1; lesson <= 4; lesson++) {
      const first = course === "gravity" && lesson === 1;
      await complete(page, course, lesson, first);
      expected.push(course + "/" + lesson);
      if (first) {
        await catalog(page);
        await page.reload();
        assert.equal(JSON.parse(await read(page)).active.gravity, 2);
        await start(page, "gravity", 2);
      }
      assert.deepEqual(JSON.parse(await read(page)).done.sort(), [...expected].sort());
    }
    await catalog(page);
  }
  await page.reload();
  assert.equal(JSON.parse(await read(page)).done.length, 16);
  assert.equal(await page.locator(".catalog-heading span").textContent(), "4 finished");
  assert.equal(await page.locator(".levels .course-row").count(),4);
  await page.locator('.pages [href="#finished"]').press("Enter");
  await page.locator(".finished-row").first().waitFor();
  assert.equal(await page.locator(".finished-row").count(),4);
  assert.equal(await page.locator(".level-link").count(),4);
  assert.equal(await page.locator(".catalog-heading span").textContent(), "16 lessons complete");
  await page.close();
}

async function localOnly(failure) {
  const page = await open(failure);
  await start(page, "gravity", 1);
  await complete(page, "gravity", 1);
  await catalog(page);
  await page.locator("#progressNote").filter({ hasText: /only in this tab/i }).waitFor();
  assert.equal(await page.locator(".catalog-heading span").textContent(), "1 of 16 lessons complete");
  assert.equal(await read(page), failure === "corrupt" ? broken : null);
  // A failed save must keep the reader's place across routes in this tab.
  await start(page, "gravity", 2);
  await page.close();
}

try {
  await navigation();
  await curriculum();
  await localOnly("corrupt");
  await localOnly("quota");
  assert.deepEqual(errors, []);
  console.log("PASS offline courses · all 16 experiments and applications, keyboard retries, resume, corrupt data and quota failures.");
} finally {
  await browser.close();
}
