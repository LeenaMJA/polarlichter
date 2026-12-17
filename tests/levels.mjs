// Load a pre-level save, work through each newly posted subject and open a case.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("../dist/index.html", import.meta.url).href;
const key = "polarlichter.courses.v1";
const originals = ["gravity","stars","orbits","sky"];
const done = originals.flatMap(name => [1,2,3,4].map(n => name+"/"+n));
const answers = {
  exoplanets:[1,2,0,1], doppler:[1,2,0,2], distance:[1,2,0,1], waves:[0,1,2,0],
};
const browser = await chromium.launch({channel:"chrome", headless:true});
const errors = [];

async function set(page, selector, value) {
  await page.locator(selector).evaluate((el,v) => {
    el.valueAsNumber=v;
    el.dispatchEvent(new Event("input",{bubbles:true}));
  },value);
  assert.equal(Number(await page.locator(selector).inputValue()),value);
}

async function measure(page, subject, i, hard=false) {
  const el = selector => page.locator(selector);
  if (subject==="exoplanets") {
    const hint = await el(".assist details p").textContent();
    const fit = /Set p to (\d+)%, b to ([\d.]+) and f to (\d+)%/.exec(hint);
    assert.ok(fit,hint);
    for (const [j,name] of ["radius","impact","blend"].entries()) {
      await set(page,".exo-"+name,Number(fit[j+1]));
    }
    const pairs = await el(".exo tbody tr").evaluateAll(rows =>
      rows.map(row => [...row.querySelectorAll("td")].map(td => td.textContent)));
    assert.equal(pairs.length,3);
    for (const [model,data] of pairs) assert.equal(model,data);
  } else if (subject==="doppler") {
    const line = [0,1,2,0][i], speed = (hard?[13,-8,9,16]:[6,-5,10,15])[i];
    await el('.dpl [data-line="'+line+'"]').press("Enter");
    if (i===3) await el(".dpl-linear").press("Space");
    await set(page,".dpl-speed",speed);
    const wavelength = [656.3,486.1,434][line]*Math.sqrt((100+speed)/(100-speed));
    assert.equal(await el(".dpl-observed").textContent(),wavelength.toFixed(1)+" nm");
  } else {
    if (hard) {
      const targets=subject==="distance"?[[15,6],[15,2],[10,2,0],[50,2,.5]]:[[8,42],[8,42],[16,21],[20,60]];
      for(const [j,value] of targets[i].entries()) await set(page,"#scope"+j,value);
      return;
    }
    const targets = subject==="distance"
      ? [[10,6],[10,3],[10,2,0],[50,2,.4]]
      : [[7,40],[7,40],[16,20],[20,60]];
    for (const [j,value] of targets[i].entries()) await set(page,"#scope"+j,value);
    const expected = subject==="distance" ? ["200.0 mas","100.0 mas","4.00","7.89"] : ["20.0 Hz","20.0 Hz","10.0 Hz","30.0 Hz"];
    const readings = await el(".scope dd").allTextContents();
    assert.equal(readings[subject==="waves"?0:i<2?1:3],expected[i]);
    assert.ok(readings.every(v => Number.isFinite(parseFloat(v))));
  }
}

try {
  const page = await browser.newPage({offline:true, reducedMotion:"reduce"});
  page.setDefaultTimeout(6500);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if (/^https?:/.test(r.url())) errors.push(r.url());});
  await page.addInitScript(({key,done})=>{
    if (localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify({done,active:{}}));
  },{key,done});
  const el = selector=>page.locator(selector);
  let finished=originals.length;
  for (const [subject,indices] of Object.entries(answers)) {
    for (const [i,answer] of indices.entries()) {
      await page.goto(url+"#courses/"+subject+"/"+(i+1));
      await el(".course-done").waitFor({state:"hidden"});
      await el("#predict button").first().press("Enter");
      await el("#check").waitFor();
      await page.evaluate(()=>document.fonts.ready);
      for (const width of [320,390,768,1280]) {
        await page.setViewportSize({width,height:850});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),
          subject+"/"+(i+1)+" overflows at "+width);
      }
      await measure(page,subject,i);
      await el("#check").press("Enter");
      await el("#apply button").nth(answer).press("Enter");
      await el(".course-done").waitFor();
    }
    await el('.pages [href="#finished"]').press("Enter");
    await el(".finished-row").first().waitFor();
    assert.equal(await el(".finished-row").count(),++finished);
  }
  await page.reload();
  await el('.pages [href="#courses"]').press("Enter");
  await el('[href="#courses/case1/1"]').first().press("Enter");
  await el("#demonstration .scope").waitFor();
  assert.equal(await el("#predict button").count(),3);
  assert.equal(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key)).done.length,32);
  const levelTwo={
    exoplanets:[10.83,220,23.304,315.33],
    doppler:[517/Math.sqrt(113/87),417/Math.sqrt(92/108),100*(1.29**2-1)/(1.29**2+1),100*(Math.sqrt(116/84)-1-.16)/.16],
    distance:[4000/24**2,500/24,1000/24*10**.24,10*10**.54],
    waves:[62*21/4,9*1.3**(11/3),8*1.3**.6,63/72*(1-2**(-8/3))],
  };
  for (const [subject,solutions] of Object.entries(levelTwo)) {
    for(const [i,solution] of solutions.entries()){
      await page.goto(url+"#courses/"+subject+"-2/"+(i+1));
      await el(".course-done").waitFor({state:"hidden"});
      await el("#predict button").first().press("Enter");
      await el("#check").waitFor();
      await measure(page,subject,i,true);
      await el("#check").press("Enter");
      assert.ok(await el("#answer").isVisible(),subject+" / "+(i+1)+" "+await el("#issue").textContent());
      await el("#answer").fill(String(solution));
      await el("#answer").press("Enter");
      assert.ok(await el(".course-done").isVisible(),subject+" / "+(i+1));
    }
  }
  await page.reload();
  await el('.pages [href="#finished"]').press("Enter");
  await el(".finished-row").first().waitFor();
  assert.equal(await el(".finished-row").count(),12);
  assert.equal(await el(".level-link").count(),8);
  await el('.pages [href="#courses"]').press("Enter");
  await el('[href="#courses/case8/1"]').first().waitFor();
  assert.deepEqual(errors,[]);
  console.log("PASS offline course releases · 4 subjects, 32 experiments across two levels, 4 widths, Finished history and a posted case.");
} finally {
  await browser.close();
}
