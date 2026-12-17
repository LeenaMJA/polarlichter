// Distances in gravitational radii GM/c². In its orbital plane, an incoming
// photon from infinity starts at u=1/r=0 with du/dφ=1/b. The geodesic
// satisfies (du/dφ)² = 1/b² − u² + 2u³. Use the second-order form to
// cross the turning point without manually changing a square-root sign.
export const critical=3*Math.sqrt(3);
const pi=Math.PI;
const acceleration=(u:number)=>u*(3*u-1);

class Ray {
  u=0;
  slope:number;
  constructor(b:number) {this.slope=1/b;}
  advance(h:number) {
    // Fourth-order Runge–Kutta for (u, du/dφ).
    const u=this.u,v=this.slope;
    const a=acceleration(u);
    const v2=v+h*a/2,a2=acceleration(u+h*v/2);
    const v3=v+h*a2/2,a3=acceleration(u+h*v2/2);
    const v4=v+h*a3,a4=acceleration(u+h*v3);
    this.u+=h*(v+2*v2+2*v3+v4)/6;
    this.slope+=h*(a+2*a2+2*a3+a4)/6;
  }
}

// The exact critical trajectory avoids numerical drift from the unstable orbit.
function criticalU(phi:number) {
  return 1/3-.5/Math.cosh(phi/2+Math.atanh(1/Math.sqrt(3)))**2;
}

export function traceRay(b:number) {
  const path:{x:number;y:number}[]=[];
  const h=pi/600;
  const ray=new Ray(b);
  let nearest=Infinity,deflection=0;
  const fate=b===critical?"Critical":b<critical?"Captured":"Escapes";
  for(let k=1;k<=3600;k++) {
    const phi=k*h,previous=ray.u;
    if(b===critical)ray.u=criticalU(phi);
    else ray.advance(h);
    if(ray.u<=0) {
      // Interpolate the return to infinity for the total deflection angle.
      deflection=(phi-h*ray.u/(ray.u-previous)-pi)*180/pi;
      break;
    }
    const r=1/Math.min(.5,ray.u);
    nearest=Math.min(r,nearest);
    if(r<75)path.push({x:-r*Math.cos(phi),y:-r*Math.sin(phi)});
    if(ray.u>=.5)break;
  }
  return {fate,path,nearest,deflection};
}

// The same trajectory supplies every pixel with the same impact parameter.
// Store 3 half-turns, concentrating samples near the critical curve.
// Clamp u outside the trajectory so interpolation cannot resurrect a ray.
const perHalf=128,stride=3*perHalf+1,centre=592,density=256;
let grid:Float32Array|undefined;
export function rayTable() {
  if(grid)return grid;
  const table=new Float32Array(2048*stride);
  const h=pi/perHalf;
  for(let row=0;row<2048;row++) {
    const delta=(row-centre)/density;
    const b=critical+delta*Math.abs(delta);
    if(b<=0)continue;
    const ray=new Ray(b);
    for(let j=1;j<stride;j++){
      if(row===centre)ray.u=criticalU(j*h);
      else ray.advance(h);
      if(ray.u<=0)break;
      if(ray.u>=.5){
        table.fill(.5,row*stride+j,(row+1)*stride);
        break;
      }
      table[row*stride+j]=ray.u;
    }
  }
  grid=table;
  return table;
}

// First emitting crossing of a razor-thin opaque annulus. Return a negative
// radius for the second crossing (opposite azimuth in the disk plane).
export function diskRadius(table:Float32Array,b:number,phi:number,hit?:{crossing:number}) {
  const row=centre+Math.sign(b-critical)*density*Math.sqrt(Math.abs(b-critical));
  if(row<0||row>=2047)return 0;
  const p=phi*perHalf/pi,i=Math.floor(row),j=Math.min(perHalf-1,Math.floor(p));
  const x=row-i,y=p-j;
  for(let n=0;n<3;n++) {
    const k=i*stride+j+n*perHalf;
    const a=table[k]*(1-y)+table[k+1]*y;
    const d=table[k+stride]*(1-y)+table[k+stride+1]*y;
    const u=a*(1-x)+d*x;
    if(u>=1/26 && u<=1/6){
      if(hit)hit.crossing=n+1;
      return (n===1?-1:1)/u;
    }
  }
  return 0;
}
