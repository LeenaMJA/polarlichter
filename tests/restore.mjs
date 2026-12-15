// Run after npm run build with a local Google Chrome installation.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const pageUrl = new URL("../dist/index.html#atlas/perseids", import.meta.url).href;
const key = "polarlichter.notes.v1";
const note = 'A <em id="import-markup">bright</em> sky 🌌\nMontréal & Québec';
const backup = entries => ({ format: "polarlichter-field-notes", version: 1, entries });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];

async function openNotes(page) {
  await page.locator("#notesOpen").press("Enter");
  await page.locator("#notesDialog").waitFor();
}

async function freshPage(init) {
  const page = await browser.newPage({
    offline: true, timezoneId: "Asia/Tokyo", viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  if (init) await page.addInitScript(init, key);
  await page.goto(pageUrl);
  await openNotes(page);
  return page;
}

// Use real sequential focus and activation, including the native file chooser.
async function tabTo(page, selector) {
  for (let i = 0; i < 24; i++) {
    if (await page.locator(selector + ":focus").count()) return;
    await page.keyboard.press("Tab");
  }
  assert.fail("Could not tab to " + selector);
}

async function activate(page, selector) {
  await tabTo(page, selector);
  await page.keyboard.press("Enter");
}

async function choose(page, contents) {
  const waiting = page.waitForEvent("filechooser");
  await activate(page, "#restoreNotes");
  const chooser = await waiting;
  await chooser.setFiles({
    name: "field-notes.json", mimeType: "application/json",
    buffer: Buffer.isBuffer(contents) ? contents : Buffer.from(JSON.stringify(contents)),
  });
}

async function preview(page, contents) {
  const before = await stored(page);
  await choose(page, contents);
  await page.locator("#importTitle:focus").waitFor();
  await page.getByRole("heading", {name:"Review backup"}).waitFor();
  assert.ok(await page.locator("#entries").isHidden());
  assert.ok(await page.locator("#importSummary").innerText());
  assert.equal(await stored(page), before);
}

async function finished(page) {
  await page.locator("#restoreNotes:focus").waitFor();
  assert.ok(await page.locator("#importPreview").isHidden());
  assert.ok(await page.locator("#notesDialog").isVisible());
}

async function confirm(page) {
  await activate(page, "#confirmImport");
  await finished(page);
  assert.ok((await page.locator("#noteStatus").innerText()).trim());
}

async function errorShown(page) {
  await page.locator('#importError[role="alert"]:focus').waitFor();
  assert.ok((await page.locator("#importError").innerText()).trim());
}

const stored = page => page.evaluate(k => localStorage.getItem(k), key);
const texts = async page => JSON.parse(await stored(page)).map(e => e.note).sort();

async function download(page) {
  const waiting = page.waitForEvent("download");
  await activate(page, "#backupNotes");
  const file = await waiting;
  assert.match(file.suggestedFilename(), /\.json$/);
  return readFile(await file.path());
}

async function roundTrip() {
  const source = await freshPage();
  await tabTo(source, "#entryText");
  await source.keyboard.insertText(note);
  await activate(source, "#writeNote");
  const bytes = await download(source);
  const original = JSON.parse(bytes).entries[0];
  assert.deepEqual(JSON.parse(bytes), backup([{
    time: Date.parse("2027-08-13T07:00:00Z"), city: "Ottawa", scene: "perseids", target: "perseids", note,
  }]));
  await source.close();

  const page = await freshPage();
  for (const cancel of ["Escape", "button"]) {
    await preview(page, bytes);
    assert.equal(await page.locator("#entries article").count(), 0);
    assert.ok((await page.locator("#importRows").textContent()).includes("Montréal & Québec"));
    assert.equal(await page.locator("#import-markup").count(), 0);
    if (cancel === "Escape") await page.keyboard.press("Escape");
    else await activate(page, "#cancelImport");
    await finished(page);
    assert.equal(await stored(page), null);
  }
  await preview(page, bytes);
  await confirm(page);
  await page.reload();
  await openNotes(page);
  assert.equal(await page.locator("#entries p").textContent(), note);
  assert.equal(await page.locator("#import-markup").count(), 0);
  assert.deepEqual(JSON.parse(await download(page)), backup([original]));
  await activate(page, "#entries button:first-child");
  assert.equal(await page.locator("#target").getAttribute("data-object"), "perseids");
  await openNotes(page);
  return { page, original };
}

async function conflicts(page, original, other) {
  const variant = { ...original, note: "Same sky, different words" };
  const box = '#importRows li[data-state="conflict"] input[type="checkbox"]';
  await activate(page, "#entries button:nth-child(2)");
  await page.locator("#entryText").fill("Unsaved draft");
  await preview(page, backup([variant]));
  assert.ok(await page.locator(box).isChecked());
  const choice = page.getByRole("checkbox", {name:/Keep both for note 1, Perseids radiant/});
  assert.equal(await choice.count(), 1);
  const details = await page.locator("#"+await choice.getAttribute("aria-describedby")).textContent();
  assert.ok(details.includes(note) && details.includes(variant.note));
  await tabTo(page, box);
  await page.keyboard.press("Space");
  assert.ok(await page.locator("#confirmImport").isDisabled());
  await activate(page, "#cancelImport");
  await finished(page);

  await preview(page, backup([original, variant, other, other]));
  for (const [state, count] of Object.entries({ duplicate: 2, conflict: 1, new: 1 })) {
    assert.equal(await page.locator("#importRows li[data-state=" + state + "]").count(), count);
  }
  await tabTo(page, box);
  await page.keyboard.press("Space");
  await confirm(page);
  assert.deepEqual(await texts(page), [note, other.note].sort());
  await preview(page, backup([variant]));
  await confirm(page);
  assert.deepEqual(await texts(page), [note, variant.note, other.note].sort());
  await preview(page, backup([original, variant, other]));
  assert.ok(await page.locator("#confirmImport").isDisabled());
  await page.keyboard.press("Escape");
  await finished(page);

  assert.equal(await page.locator("#entryText").inputValue(), "Unsaved draft");
  await activate(page, "#writeNote");
  assert.deepEqual(await texts(page), ["Unsaved draft", variant.note, other.note].sort());
}

async function malformed(page, original) {
  const before = await stored(page);
  const valid = backup([original]);
  const oversized = Buffer.alloc(8 * 1024 * 1024 + 1, 32);
  oversized.write(JSON.stringify(valid)); // Valid JSON with excessive trailing whitespace.
  const badEntries = [
    null, [], { ...original, time: original.time + 1 }, { ...original, time: -60000 },
    { ...original, time: Date.UTC(2100,0,1,17,1) }, { ...original, note: undefined },
    { ...original, city: "constructor" }, { ...original, scene: "unknown" },
    { ...original, scene: "custom" }, { ...original, target: 32349 },
    { ...original, target: "unknown" }, { ...original, x: 0 },
    { ...original, note: 42 }, { ...original, note: "a".repeat(2001) },
  ];
  for (const input of [
    Buffer.from("{broken"), Buffer.from([0xff,0xfe]), null, { ...valid, format: "wrong" },
    { ...valid, version: 2 }, { ...valid, extra:true }, backup([]), backup(Array(5001).fill(original)),
    { ...valid, entries: null }, ...badEntries.map(entry => backup([original, entry])), oversized,
  ]) {
    await page.reload();
    await openNotes(page);
    await choose(page, input);
    await errorShown(page);
    assert.ok(await page.locator("#importPreview").isHidden());
    assert.equal(await stored(page), before);
  }
}

async function legacyAndKeyboard(original) {
  // This literal matches the unversioned array from before JSON backups.
  const seeded = await freshPage(k => localStorage.setItem(k, JSON.stringify([{
    city:"Ottawa",time:Date.parse("2027-08-13T07:00:00Z"),scene:"perseids",target:"perseids",
    name:"Perseids radiant",x:30,y:-50,up:true,note:"Original notebook",
  }])));
  const initial=JSON.parse(await stored(seeded));
  assert.equal(await seeded.locator("#entries p").textContent(),initial[0].note);
  assert.match(await seeded.locator("#notePrivacy").innerText(),/approximate/);
  const variants=Array.from({length:6},(_,i)=>({...original,note:"Variant "+i}));
  await preview(seeded,backup(variants));
  await activate(seeded,"#skipChoices");
  assert.ok(await seeded.locator("#cancelImport:focus").count());
  await confirm(seeded);
  const merged=JSON.parse(await stored(seeded));
  assert.equal(merged.length,7);
  assert.deepEqual(merged[0],initial[0]);
  await seeded.close();

  const page=await freshPage();
  const earlier={...original,target:"Moon",scene:"custom",note:""};
  const later={...earlier,scene:"replay"};
  await page.setViewportSize({width:320,height:568});
  await preview(page,backup([earlier,later,later]));
  assert.equal(await page.locator('#importRows li[data-state="conflict"]').count(),1);
  assert.equal(await page.locator('#importRows li[data-state="duplicate"]').count(),1);
  assert.match(await page.locator("#importRows").innerText(),/Earlier in this file/);
  for (const id of ["#notesDialog","#importRows"]) {
    assert.ok(await page.locator(id).evaluate(el=>el.scrollWidth<=el.clientWidth));
  }
  await confirm(page);
  assert.deepEqual(JSON.parse(await download(page)),backup([earlier,later]));
  // Preserve a pending undo across a successful import.
  await activate(page,"#entries article:first-child button:last-child");
  await preview(page,backup([original]));
  await confirm(page);
  await activate(page,"#undoNote");
  assert.deepEqual(JSON.parse(await download(page)),backup([earlier,later,original]));
  await page.close();
}

async function damagedStorage(original) {
  const page=await freshPage(k=>localStorage.setItem(k,JSON.stringify([null,{
    city:"Toronto",time:Date.parse("2024-05-11T02:00:00Z"),scene:"replay",target:"Sun",
    name:"Sun",x:0,y:330,up:false,note:"Readable sky",
  }])));
  const raw=await stored(page);
  assert.match(await page.locator("#notePrivacy").innerText(),/unreadable/i);
  assert.equal(await page.locator("#entries p").textContent(),"Readable sky");
  await preview(page,backup([original]));
  assert.match(await page.locator("#importSummary").innerText(),/tab/);
  await confirm(page);
  assert.equal(await stored(page),raw);
  assert.equal(JSON.parse(await download(page)).entries.length,2);
  await page.close();

  const broken=await freshPage(k=>localStorage.setItem(k,"{broken"));
  await preview(broken,backup([original]));
  await confirm(broken);
  assert.equal(await stored(broken),"{broken");
  await broken.close();
}

async function storageFailures(page, original) {
  const before = await stored(page);
  await preview(page, backup([original]));
  await page.evaluate(k => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === k) throw new DOMException("Full", "QuotaExceededError");
      set.call(this, name, value);
    };
  }, key);
  await activate(page, "#confirmImport");
  await errorShown(page);
  assert.equal(await stored(page), before);
  assert.ok(await page.locator("#importPreview").isVisible());
  await activate(page, "#cancelImport");
  await finished(page);
  assert.deepEqual((await page.locator("#entries p").allTextContents()).sort(), await texts(page));

  // Storage can also become unreadable between preview and confirmation.
  // A retry should add the selection exactly once, with the same choices.
  const retry=await freshPage();
  await preview(retry,backup([original,{...original,note:"Skip this version"}]));
  await tabTo(retry,'#importRows input[type="checkbox"]');
  await retry.keyboard.press("Space");
  await retry.evaluate(k=>{
    const get=Storage.prototype.getItem;
    Storage.prototype.getItem=function (name) {
      if (name===k) {
        Storage.prototype.getItem=get;
        throw new DOMException("Blocked","SecurityError");
      }
      return get.call(this,name);
    };
  },key);
  await activate(retry,"#confirmImport");
  await errorShown(retry);
  assert.equal(await stored(retry),null);
  assert.equal(await retry.locator("#importRows input").isChecked(),false);
  await confirm(retry);
  assert.deepEqual(await texts(retry),[note]);
  await retry.close();

  await page.reload();
  await openNotes(page);
  await preview(page, backup([original]));
  await page.evaluate(k => {
    const current = JSON.parse(localStorage.getItem(k));
    current[0].note = "A change from another tab";
    localStorage.setItem(k, JSON.stringify(current));
  }, key);
  const changed = await stored(page);
  await activate(page, "#confirmImport");
  await errorShown(page);
  assert.equal(await stored(page), changed);
  await page.close();

  const blocked = await freshPage(k => {
    const get = Storage.prototype.getItem, set = Storage.prototype.setItem;
    window.noteWrites = 0;
    Storage.prototype.getItem = function (name) {
      if (name === k) throw new DOMException("Blocked", "SecurityError");
      return get.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === k) window.noteWrites++;
      set.call(this, name, value);
    };
  });
  assert.match(await blocked.locator("#notePrivacy").innerText(), /tab|temporar|session/i);
  await choose(blocked, backup([original]));
  await blocked.locator("#importTitle:focus").waitFor();
  assert.match(await blocked.locator("#importSummary").innerText(), /tab|temporar|session/i);
  assert.equal(await blocked.locator("#entries article").count(), 0);
  await confirm(blocked);
  assert.equal(await blocked.locator("#entries p").textContent(), note);
  assert.equal(await blocked.evaluate(() => window.noteWrites), 0);
  assert.deepEqual(JSON.parse(await download(blocked)), backup([original]));
  await blocked.close();
}

try {
  const { page, original } = await roundTrip();
  const other = { ...original, city: "Montréal", scene: "custom", target: "32349", note: "Sirius" };
  await conflicts(page, original, other);
  await legacyAndKeyboard(original);
  await damagedStorage(original);
  await malformed(page, original);
  await storageFailures(page, original);
  assert.deepEqual(errors, []);
  console.log("Offline field notes passed keyboard, round-trip, merge, validation and storage checks.");
} finally {
  await browser.close();
}
