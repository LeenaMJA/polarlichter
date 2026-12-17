// Exercise the actual TypeScript integrator offline without writing a second build.
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const bundle=await build({
  entryPoints:[fileURLToPath(new URL("../site/schwarzschild.ts",import.meta.url))],
  format:"esm",bundle:true,write:false,
});
const code=Buffer.from(bundle.outputFiles[0].contents).toString("base64");
const {critical,traceRay,diskRadius,rayTable}=await import("data:text/javascript;base64,"+code);
const near=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,a+" differs from "+b);
const table=rayTable();

// Independent quadrature of the first integral. For known turning radius R,
// substitute u=(1-x²)/R to remove the square-root singularity at periapsis.
function inboundAngle(R){
  const n=16000;
  let sum=0;
  for(let k=0;k<n;k++){
    const t=1-((k+.5)/n)**2;
    sum+=2/Math.sqrt(1+t-2*(1+t+t*t)/R);
  }
  return sum/n;
}
for(const R of [3.03,3.2,4,5,7,10,15,24]){
  const b=R/Math.sqrt(1-2/R);
  const phi=inboundAngle(R);
  const ray=traceRay(b);
  near(ray.nearest,R,.00015);
  near(ray.deflection,(2*phi-Math.PI)*180/Math.PI,.0001);
  if(R>6)near(diskRadius(table,b,phi),R,.003);
}

// Inspect all reachable slider positions, including one step either side of
// the separatrix, and check that captured rays end at the event horizon.
near(critical,Math.sqrt(27),1e-12);
for(let k=-100;k<=100;k++){
  const ray=traceRay(critical+k*Math.abs(k)*.0004);
  const {x,y}=ray.path.at(-1);
  if(k<0)near(Math.hypot(x,y),2,1e-9);
  else if(k===0)near(Math.hypot(x,y),3,1e-6);
  else {
    assert.ok(Math.hypot(x,y)>25&&ray.nearest>3);
    assert.ok(ray.deflection>0);
  }
}
assert.ok(traceRay(critical+.0004).deflection>360);
assert.equal(diskRadius(table,4,Math.PI/2),0);
assert.ok(diskRadius(table,5.6,Math.PI/2)<-6); // underside, second plane crossing
assert.ok(diskRadius(table,8,Math.PI/2)>6);
console.log("PASS Schwarzschild optics · capture, critical orbit, escape, disk intersections and independent deflection integral.");
