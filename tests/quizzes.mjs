import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("../dist/index.html", import.meta.url).href;
const storageKey = "polarlichter.learn.v2";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

async function open(failure = "") {
  const page = await browser.newPage({
    offline: true, timezoneId: "Asia/Tokyo", viewport: { width: 1280, height: 850 },
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", e => { errors.push(e.message); console.error(e); });
  page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.clock.setFixedTime(new Date("2027-02-12T16:00:00Z"));
  if (failure) await page.addInitScript(({failure,key}) => {
    const method = failure === "quota" ? "setItem" : "getItem";
    const original = Storage.prototype[method];
    Storage.prototype[method] = function (name, ...args) {
      if (name === key) throw new DOMException("Unable to save progress", failure === "quota" ? "QuotaExceededError" : "SecurityError");
      return original.call(this, name, ...args);
    };
  }, {failure,key:storageKey});
  await page.goto(url + "#quizzes");
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function widths(page, name) {
  const original = page.viewportSize();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() => {
      const panels = document.querySelectorAll(
        ".mast,#lesson,.quiz-index,.study,.quiz-result"
      );
      return [document.documentElement, ...panels].filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => el.className || el.id || el.tagName);
    });
    assert.deepEqual(overflow, [], name+" overflow at "+width+"px: "+overflow.join(", "));
  }
  await page.setViewportSize(original);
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

// Check every quiz → lesson → quizzes round trip with the keyboard.
const lessons = {
  planets:"orbits/1", moon:"orbits/3", stars:"stars/1", evolution:"stars/3",
  meteors:"sky/1", auroras:"sky/3", relativity:"gravity/1", "black-holes":"gravity/3",
};
async function lessonLinks(page) {
  for (const [topic, path] of Object.entries(lessons)) {
    const start = page.locator('.go-quiz[href="#quizzes/'+topic+'"]');
    const row = page.locator(".quiz-index article").filter({has:start});
    const link = row.getByRole("link",{name:/^Open lesson on /});
    assert.equal(await link.getAttribute("href"),"#courses/"+path);
    await link.press("Enter");
    await page.locator('.pages [href="#courses"][aria-current="page"]').waitFor();
    assert.equal(new URL(page.url()).hash,"#courses/"+path);
    await page.locator(".quiz-index").waitFor({state:"detached"});
    await page.locator('.pages [href="#quizzes"]').press("Enter");
    await page.locator(".quiz-index").waitFor();
  }
}

async function quiz(page) {
  await page.evaluate(()=>localStorage.setItem("polarlichter.learn.v1",'["moon-2"]'));
  await page.reload();
  assert.equal(await page.locator(".quiz-dots .done").count(),0);
  await page.locator(".quiz-index").waitFor();
  await widths(page, "Quiz list");
  assert.equal(await page.locator(".quiz-index article").count(), 8);
  await lessonLinks(page);
  await page.locator('.go-quiz[href="#quizzes/moon"]').press("Enter");
  const missed = await page.locator("#studyPrompt").textContent();
  await widths(page, "Question");
  for (let i=0;i<4;i++) await answerMoon(page, i===0);
  assert.equal(await page.locator("#quizScore:focus").textContent(), "3 out of 4 correct");
  assert.equal(await page.locator(".quiz-result article h3").textContent(), missed);
  assert.equal(await page.locator(".quiz-result article a").getAttribute("href"),"#courses/orbits/3");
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
  for(const topic of Object.keys(lessons)){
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
  const solved=await page.evaluate(name=>JSON.parse(localStorage.getItem(name)),storageKey);
  const expected=Object.keys(lessons).flatMap(k=>[0,1,2,3].map(i=>k+"-"+i));
  assert.deepEqual(solved.sort(),expected.sort());
  await page.locator("#newRound").press("Enter");
  await page.locator("#calculation input").fill("0");
  await page.locator("#calculation input").press("Enter");
  assert.match(await page.locator("#feedback:focus").textContent(),/^Answer — /);
  await page.keyboard.press("Tab");
  await page.locator("#advance:focus").waitFor();
  await page.close();
}

async function blockedProgress(failure) {
  const page = await open(failure);
  await page.locator('.go-quiz[href="#quizzes/moon"]').click();
  await answerMoon(page);
  await page.locator('.study-left a[href="#quizzes"]').click();
  await page.locator(".quiz-index").waitFor();
  assert.equal(await page.locator(".quiz-dots .done").count(), 1);
  assert.match(await page.locator("#lesson .diagram-note").innerText(), /only in this tab/);
  await page.reload();
  assert.equal(await page.locator(".quiz-dots .done").count(), 0);
  await page.close();
}

try {
  const page = await open();
  await quiz(page);
  await page.close();
  await calculations();
  await blockedProgress("blocked");
  await blockedProgress("quota");
  assert.deepEqual(errors, []);
  console.log("PASS offline quizzes · 32 numerical solutions, keyboard lesson links, 5 widths, retries, mixed sets and storage failures.");
} finally {
  await browser.close();
}
