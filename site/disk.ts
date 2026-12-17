import { diskRadius, rayTable } from "./schwarzschild";

// Colour and surface texture are illustrative. Geometry comes from individual
// disk intersections, including the far-side image above the black hole.
const tau=Math.PI*2;
const columns=1024,rows=768;
function generator() {
  let seed=13527;
  return ()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}
function makeTexture() {
  const rand=generator();
  const noise=Float32Array.from({length:256*256},rand);
  const lerp=(a:number,b:number,x:number)=>a+(b-a)*x;
  function field(x:number,y:number,width:number) {
    const i=Math.floor(x),j=Math.floor(y);
    const u=x-i,v=y-j;
    const a=i&(width-1),b=(i+1)&(width-1);
    const p=(j&255)*256,q=((j+1)&255)*256;
    return lerp(lerp(noise[p+a],noise[p+b],u),lerp(noise[q+a],noise[q+b],u),v)-.5;
  }
  const result=new Float32Array(rows*columns);
  for(let j=0;j<rows;j++){
    const bands=.23*field(0,j*.14,1)+.16*field(0,j*.49,1);
    for(let i=0;i<columns;i++) {
      const x=i/columns+j*.00045;
      const v=j+12*field(12+x*8,j/43,8)+4*field(x*16,j/16,16);
      const grain=bands+.6*field(x*8,v/22,8)+.6*field(x*16,v/8,16)
        +.46*field(x*32,v/3.5,32)+.4*field(x*64,v/1.9,64)+.25*field(x*128,v,128);
      result[j*columns+i]=Math.exp(2.12*grain)*(1+.13*(rand()-.5));
    }
  }
  return result;
}
let texture:Float32Array|undefined;
const palette=new Uint8ClampedArray(4096*3);
for(let i=0;i<4096;i++){
  const heat=i/420;
  palette[i*3]=255*(1-Math.exp(-2.7*heat));
  palette[i*3+1]=248*(1-Math.exp(-.92*heat));
  palette[i*3+2]=246*(1-Math.exp(-.39*heat));
}

// The probe and renderer share this exact screen-to-emitter mapping.
// Reuse a result object in the pixel loop. Consume it before the next ray.
export function projectDisk(width:number,height:number,angle:number,bending:boolean) {
  const table=rayTable();
  const hit={r:0,X:0,Y:0,g:0,velocity:0,crossing:1};
  const si=Math.sin(angle*tau/360),co=Math.cos(angle*tau/360);
  const scale=Math.max(47/width,(27+23*co)/height);
  return (x:number,y:number)=>{
    const dx=(x-width/2)*scale,dy=((.5+.065*si)*height-y)*scale;
    // Slight position angle on the sky. Positive Y is up. The projected
    // disk normal is vertical in the rotated image coordinates (X,Y).
    const X=.9968017*dx+.0799147*dy,Y=-.0799147*dx+.9968017*dy;
    const b=Math.sqrt(X*X+Y*Y);
    const phi=Math.atan2(co*b,-Y*si);
    hit.crossing=1;
    const r0=bending?diskRadius(table,b,phi,hit):Math.sqrt(X*X+Y*Y/(co*co));
    const r=Math.abs(r0);
    hit.r=r;hit.X=X;hit.Y=Y;
    if(r<6||r>26){
      hit.g=0;hit.crossing=0;hit.velocity=0;
      return hit;
    }
    const velocity=1/(r*Math.sqrt(r));
    // g=ν_obs/ν_emit for circular Schwarzschild orbits at r>=6.
    // The sign convention chooses the approaching limb on the left.
    const g=Math.sqrt(1-3/r)/(1+X*si*velocity);
    hit.g=g;hit.velocity=velocity;
    return hit;
  };
}

export function diskImage(width:number,height:number,angle:number,bending:boolean) {
  const base=document.createElement("canvas");
  base.width=width;base.height=height;
  const c=base.getContext("2d")!;
  const image=c.createImageData(width,height),rgba=image.data;
  const tex=texture??=makeTexture();
  const project=projectDisk(width,height,angle,bending);
  const co=Math.cos(angle*tau/360);
  const pixels=width*height;
  const brightness=new Float32Array(pixels),spin=new Float32Array(pixels);
  const sample=new Uint32Array(pixels),active=new Uint32Array(pixels);
  const rand=generator();
  let count=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const offset=y*width+x;
    const {r,X,Y,g,velocity,crossing}=project(x+.5,y+.5);
    rgba[offset*4+3]=255;
    if(r<6||r>26){
      if(X*X+Y*Y>27 && rand()<.00065){
        const light=rand()**3*150;
        rgba[4*offset]=light*.84;rgba[4*offset+1]=light*.93;rgba[4*offset+2]=light;
      }
      continue;
    }
    const emissivity=(6/r)**3*(1-Math.exp(-2.8*(r-6)))*Math.min(1,(26-r)/8);
    const azimuth=Math.atan2(Y/co,X)/tau+(crossing===2?1.5:1);
    const row=Math.min(rows-1,Math.floor(Math.log(r/6)/Math.log(26/6)*rows));
    sample[count]=row*columns+(Math.floor(azimuth*columns)&1023);
    spin[count]=velocity*columns;
    // Apply bolometric g^4 weighting before the artistic tone curve.
    brightness[count]=420*2.72*Math.sqrt(emissivity*g**4);
    active[count++]=offset*4;
  }

  return (ctx:CanvasRenderingContext2D,time:number)=>{
    for(let j=0;j<count;j++) {
      const origin=sample[j];
      const phase=(origin-Math.floor(spin[j]*time))&1023;
      const value=tex[(origin&~1023)+phase]*brightness[j];
      const k=3*Math.min(4095,Math.floor(value)),p=active[j];
      rgba[p]=palette[k];rgba[p+1]=palette[k+1];rgba[p+2]=palette[k+2];
    }
    c.putImageData(image,0,0);
    const w=ctx.canvas.width,h=ctx.canvas.height;
    ctx.drawImage(base,0,0,w,h);
    ctx.save();
    ctx.globalCompositeOperation="screen";
    ctx.globalAlpha=.28;
    ctx.filter="blur("+Math.max(2,w*.009)+"px)";
    ctx.drawImage(base,0,0,w,h);
    ctx.globalAlpha=.26;
    ctx.filter="blur("+Math.max(5,w*.038)+"px)";
    ctx.drawImage(base,0,0,w,h);
    ctx.restore();
  };
}
