import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url=new URL("../dist/index.html",import.meta.url).href;
const key="polarlichter.courses.v1";
const browser=await chromium.launch({channel:"chrome",headless:true});
const errors=[];
const base=["gravity","stars","orbits","sky"];
const full=key=>[1,2,3,4].map(i=>key+"/"+i);
const save=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
async function open(done,fail=false) {
  const page=await browser.newPage({offline:true,reducedMotion:"reduce",viewport:{width:1100,height:850}});
  page.setDefaultTimeout(6000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if (/^https?:/.test(r.url())) errors.push(r.url());});
  await page.addInitScript(({key,done,fail})=>{
    if(localStorage.getItem(key)===null) localStorage.setItem(key,JSON.stringify({done,active:{}}));
    if(fail){
      const old=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===key) throw new DOMException("full","QuotaExceededError");
        return old.call(this,k,v);
      };
    }
  },{key,done,fail});
  await page.goto(url+"#courses");
  await page.locator(".course-list").first().waitFor();
  return page;
}
async function widths(page) {
  for(const width of [320,390,510,768,1280]) {
    await page.setViewportSize({width,height:850});
    assert.deepEqual(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll(
      ".mast,.course-row,.finished-row,.numeric,.unlocks,.course-nav"
    )].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.tagName)),[],page.url()+" width "+width);
  }
}
async function finishOutOfOrder(fail) {
  const initial=["gravity/4","gravity/3","gravity/2"];
  const page=await open(initial,fail);
  const el=s=>page.locator(s);
  const run=async()=>{
    await el("#predict button").first().press("Enter");
    for(let j=0;j<20;j++) await el(".relab-speed").press("ArrowLeft");
    await el("#check").press("Enter");
    await el("#apply button").last().press("Enter");
    await el("#success:focus").waitFor();
  };
  await el('.course-row[href="#courses/gravity/1"]').press("Enter");
  await run();
  assert.equal(await el(".unlocks a").count(),2);
  assert.equal(await el(".unlocks a").first().getAttribute("href"),"#courses/exoplanets/1");
  assert.equal(await el(".unlocks a").last().getAttribute("href"),"#courses/gravity-2/1");
  await widths(page);
  await el('.pages a[href="#finished"]').press("Enter");
  await el(".finished-row").waitFor();
  await widths(page);
  assert.equal(await el(".level-link").getAttribute("href"),"#courses/gravity-2/1");
  await el(".history-actions a").first().press("Enter");
  await run();
  assert.equal(await el(".unlocks a").count(),1);
  await el(".next-lesson").press("Enter");
  await el('.course-row[href="#courses/exoplanets/1"]').waitFor();
  await widths(page);
  assert.equal(await el(".course-row").count(),5);
  assert.equal(await el('.course-row[href="#courses/doppler/1"]').count(),0);
  if(fail) {
    assert.deepEqual((await save(page)).done,initial);
    assert.match(await el("#progressNote").textContent(),/only in this tab/);
  } else {
    await page.reload();
    await el('.course-row[href="#courses/gravity-2/1"]').waitFor();
    assert.equal((await save(page)).done.length,4);
  }
  await page.close();
}

async function advanced() {
  const page=await open(base.flatMap(full));
  const el=s=>page.locator(s);
  const enter=s=>el(s).press("Enter");
  const range=(s,n)=>el(s).evaluate((input,v)=>{
    input.valueAsNumber=v;input.dispatchEvent(new Event("input",{bubbles:true}));
  },n);
  const pair=async(a,b)=>{
    await el(".starlab-select").selectOption(a);
    await el(".starlab-reference").selectOption(b);
  };
  const steps=[
    [87.178,()=>range(".relab-speed",.9)],
    [10.3072,async()=>{await range(".relab-speed",.99);await el(".relab-phase").press("End");}],
    [5428.672,async()=>{await enter(".bh-rays");await enter(".bh-reset");await enter(".bh-minus");}],
    [32.6531,async()=>{await el(".bh-range").press("Home");await enter(".bh-probe");}],
    [46.3639,async()=>{await pair("27989","69673");await enter("[data-view=apparent]");}],
    [4,()=>pair("24436","27989")],
    [2.56467,()=>range(".evo-range",4)],
    [5.06329,async()=>{await enter('[data-mass="15"]');await range(".evo-range",3);}],
    [1.71836,async()=>{await enter("#worldLabels");await el("#planetRange").press("Home");}],
    [565.01186,async()=>{await enter("#orbitMap");await enter("#planetPick button:nth-child(4)");}],
    [1.35356,()=>enter(".moonlab-stops button:nth-child(2)")],
    [9.40307,()=>enter(".moonlab-stops button:nth-child(5)")],
    [.00927362,async()=>{await enter(".meteorlab-fit");await enter(".meteorlab-model summary");}],
    [18,async()=>{
      await enter(".meteorlab-fit");
      for(let i=0;i<20;i++)await el(".meteorlab-sky").press(i<14?"ArrowRight":"ArrowDown");
    }],
    [56.774,async()=>{await enter("[data-aurora=green]");await enter(".auroralab-model summary");await range(".auroralab-rate",-2);}],
    [.920495,()=>enter("[data-aurora=pink]")],
  ];
  for(const [i,[value,measure]] of steps.entries()){
    const course=base[Math.floor(i/4)];
    if(i%4===0){
      await enter('.pages a[href="#finished"]');
      await enter('.level-link[href="#courses/'+course+'-2/1"]');
    }
    await el("#predict button").first().press("Enter");
    await measure();
    await enter("#check");
    assert.ok(await el("#answer").isVisible(),course+" "+i+" "+await el("#issue").textContent());
    if(i===0){
      await widths(page);
      for(const wrong of ["NaN","1e999","2 km","0"]) {
        await el("#answer").fill(wrong);
        await enter("#answer");
        assert.equal(await el("#answer").getAttribute("aria-invalid"),"true");
        assert.equal((await save(page)).done.length,16);
      }
    }
    await el("#answer").fill(value.toExponential());
    await enter("#answer");
    await el("#success:focus").waitFor();
    assert.equal((await save(page)).done.length,17+i);
    if(i%4!==3)await enter(".next-lesson");
    else {
      const choices=await el(".unlocks a").evaluateAll(links=>links.map(l=>l.hash));
      assert.deepEqual(choices,["#courses/case"+((i+1)/4)+"/1","#courses/"+course+"-3/1"]);
    }
  }
  await enter('.pages a[href="#finished"]');
  await el(".finished-row").first().waitFor();
  assert.equal(await el(".finished-row").count(),8);
  await widths(page);
  await enter('.level-link[href="#courses/gravity-3/1"]');
  await el("#lessonTitle").waitFor();
  await el("#predict button").first().press("Enter");
  await range(".relab-speed",.9);
  await enter("#check");
  assert.match(await el("#applyText").textContent(),/constant speed/);
  await page.close();
}
try {
  await finishOutOfOrder(false);
  await finishOutOfOrder(true);
  await advanced();
  assert.deepEqual(errors,[]);
  console.log("PASS course progression · out-of-order finishes, replay, quota, Level 2 numerical solutions, Level 3 and repeat releases.");
} finally {await browser.close();}
