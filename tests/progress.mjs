// Stress the release rules independently of the DOM, including earlier saves.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const {outputFiles}=await build({
  entryPoints:[fileURLToPath(new URL("../site/progress.ts",import.meta.url))],
  format:"esm",bundle:true,write:false,
});
const code=Buffer.from(outputFiles[0].contents).toString("base64");
const {Progress}=await import("data:text/javascript;base64,"+code);
let saved=null;
Object.defineProperty(globalThis,"localStorage",{value:{
  getItem:()=>saved,
  setItem:(_,data)=>{saved=data;},
},configurable:true});
const load=()=>{const p=new Progress();p.read();return p;};
const first=load();
assert.deepEqual([...first.open.keys()],["gravity","stars","orbits","sky"]);
for (const bad of ["#gravity","gravity-0","gravity--1","gravity-1","gravity-2","case1","exoplanets","__proto__"]) {
  assert.equal(first.available(bad),false);
}
for (let n=1;n<=60;n++) {
  const state=load(),level=n===1?"gravity":"gravity-"+n;
  const next="gravity-"+(n+1);
  const posted=["exoplanets","doppler","distance","waves"][n-1]??"case"+(n-4);
  for(const id of [2,3,4,4]) assert.equal(state.complete(level,id),undefined);
  assert.equal(state.finished.length,n-1);
  assert.equal(state.available(next),false);
  assert.equal(state.available(posted),false);
  assert.equal(state.complete(level,1),posted);
  assert.equal(state.complete(level,1),undefined);
  const fresh=load();
  assert.equal(fresh.done.size,n*4);
  assert.equal(fresh.finished.length,n);
  assert.ok(fresh.available(next) && fresh.available(posted));
  assert.equal(fresh.next(next),1);
}
const cases=load();
for(const id of [2,1,4,3]) cases.complete("case1",id);
assert.ok(load().available("case1-2"));
assert.equal(load().open.size,65);
for(const broken of [
  {done:["gravity/1","gravity-2/2"],active:{}},
  {done:["sky/1","case1/3"],active:{}},
  {done:["stars/2"],active:{"orbits":5}},
  {done:["sky/4"],active:{"gravity-2":1}},
  {done:["stars/4","stars/4/2"],active:{}},
]){
  const raw=saved=JSON.stringify(broken),state=load();
  assert.match(state.note,/only in this tab/);
  assert.equal(state.done.size,0);
  state.complete("gravity",1);
  assert.equal(saved,raw);
}
console.log("PASS local progress · 60 successive levels, case progression, duplicate finishes and invalid saves.");
