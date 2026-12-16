// Original, illustrative surface maps. All lengths here are in equatorial radii.
// The lit globe and ring plane are intersected independently along each ray.
import coast from "./coast.json";
type Pen=CanvasRenderingContext2D;
const tau=Math.PI*2;
export function random(seed:number) {
  return ()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
}
const prng=random(492);
const samples=Float32Array.from({length:65536},()=>prng()-.5);
const ease=(t:number)=>t*t*(3-2*t);
function noise(x:number,y:number) {
  const a=Math.floor(x), b=Math.floor(y);
  const u=ease(x-a),v=ease(y-b);
  const i=(a+b*257)&65535;
  return (1-v)*(samples[i]*(1-u)+samples[(i+1)&65535]*u)+v*(samples[(i+257)&65535]*(1-u)+samples[(i+258)&65535]*u);
}
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function cloud(x:number,y:number) {
  return noise(x,y)+.5*noise(x*2,y*2)+.25*noise(x*4,y*4)+.125*noise(x*8,y*8);
}

export function night(c:Pen,w:number,h:number,seed=470) {
  const rand=random(seed);
  const fill=c.createLinearGradient(0,0,w*.38,h);
  fill.addColorStop(0,"#162637");fill.addColorStop(.6,"#0c1827");fill.addColorStop(1,"#070f1c");
  c.fillStyle=fill;c.fillRect(0,0,w,h);
  for (let k=0;k<160;k++) {
    const x=rand()*w,y=(.95-x/w*.94)*h+(rand()-.5)*h*.47;
    const g=c.createRadialGradient(x,y,0,x,y,h*.19);
    g.addColorStop(0,k%2?"#7f75850b":"#42618811");g.addColorStop(1,"#29385400");
    c.fillStyle=g;c.fillRect(x-h*.19,y-h*.19,h*.38,h*.38);
  }
  for (let i=0;i<w*h/230;i++) {
    const x=rand()*w,y=rand()*h;
    const b=rand()**8;
    c.globalAlpha=.16+rand()*.7;
    c.fillStyle= i%8 ? "#d9e7f9" : "#ffdea2";
    c.beginPath();c.arc(x,y,.23+b*.85,0,tau);c.fill();
    if(b>.95 && i%4===0) {
      c.fillRect(x-3,y-.25,6,.5);c.fillRect(x-.25,y-4,.5,8);
    }
  }
  c.globalAlpha=1;
}

// Concentric ice and dust bands with a dark separation between the B and A rings.
function ring(d:number) {
  if (d<1.21 || d>2.34) return 0;
  const v=80*noise(d*260,0)+42*noise(d*53,0)+31*noise(d*780,0);
  if (d<1.525) return 39+v*.5;
  if (d<1.944) return 190+v+19*Math.sin(d*18);
  if (d<2.022) return 20+v*.23;
  if (d<2.268) return (d>2.2 && d<2.214) ? 32 : 140+v*.75;
  return Math.abs(d-2.324)<.005?115:0;
}

const base=[
  [169,156,143],[248,195,115],[37,107,169],[204,104,66],
  [237,205,170],[243,210,158],[151,222,222],[84,140,237],
];

function craterField(x:number,y:number) {
  let result=0;
  for (let step=5;step<130;step*=2.3) {
    const u=x*step,v=y*step;
    const cell=(Math.floor(u)+Math.floor(v)*271)&65535;
    const size=.18+samples[cell]*.32;
    const dx=u-Math.floor(u)-.5+samples[(cell+1)&65535]*.26;
    const dy=v-Math.floor(v)-.5+samples[(cell+2)&65535]*.26;
    const d=Math.sqrt(dx*dx+dy*dy)/size;
    if(d<1.3) result+=(1-Math.abs(d-1)*3)*Math.max(0,1-Math.abs(d-1)*3)*((dx+dy)*180+10)-Math.max(0,1-d)*26;
  }
  return result;
}

// Natural Earth 1:110m coastlines, in tenths of a degree. Rasterize once
// so the rotating globe can sample by geographic longitude and latitude.
const land=(()=>{
  const map=document.createElement("canvas");
  map.width=1440;map.height=720;
  const c=map.getContext("2d")!;
  c.beginPath();
  for(const ring of coast) {
    ring.forEach(([lng,lat],i)=>{
      const x=720+lng*.4,y=360-lat*.4;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    });
    c.closePath();
  }
  c.fill("evenodd");
  return c.getImageData(0,0,1440,720).data;
})();

export function portrait(index:number,radius:number,angle:number) {
  const canvas=document.createElement("canvas");
  const saturn=index===5;
  const r=Math.max(1,Math.round(radius));
  const cx=Math.ceil(r*(saturn?2.35:1.06)),cy=Math.ceil(r*(saturn?1.72:1.06));
  canvas.width=cx*2;canvas.height=cy*2;
  const ctx=canvas.getContext("2d")!;
  const image=ctx.createImageData(canvas.width,canvas.height);
  const pixels=image.data;
  const elev=(saturn?angle:9)*tau/360,s=Math.sin(elev),co=Math.cos(elev);
  const longitude=saturn?0:angle*tau/360;
  const [red,green,blue]=base[index];
  const rx=-.56,ry=-.58,rz=Math.sqrt(1-rx*rx-ry*ry);
  const normalLight=-co*ry+s*rz;
  const flat=saturn?.92:index===4?.94:1;
  const rand=random(75);
  for (let j=0;j<cy*2;j++) {
    const y=(j-cy+.5)/r;
    const shadowY=y/flat;
    const ringY2=saturn && s ? y*y/(s*s) : Infinity;
    if(Math.abs(shadowY)>1 && ringY2>5.48) continue;
    for (let i=0;i<cx*2;i++) {
      const x=(i-cx+.5)/r;
      const pos=(i+j*cx*2)*4;
      const disk=x*x+shadowY*shadowY;
      let R=red,G=green,B=blue;
      let amount=1;
      if (disk<1) {
        const z=Math.sqrt(1-disk);
        const phi=-co*shadowY+s*z;
        const lon=Math.atan2(x,z*co+s*shadowY)+longitude;
        const u=Math.cos(lon)*Math.sqrt(Math.max(0,1-phi*phi)),v=Math.sin(lon)*Math.sqrt(Math.max(0,1-phi*phi));
        const light=x*rx+shadowY*ry+z*rz;
        amount=.055+.96*Math.pow(clamp(light*1.04+.013),.55);
        const grain=(rand()-.5)*8;
        if (index===4 || saturn) {
          let lat=phi;
          const spot=Math.hypot(Math.atan2(Math.sin(lon+.25),Math.cos(lon+.25))*4.6,(phi+.34)*12);
          const turbulent=cloud(v*5+u*3,phi*20);
          if (!saturn) lat+=turbulent*.044+.035*Math.sin(lon*4+phi*9)*Math.exp(-spot);
          else lat+=turbulent*.0055;
          const stripe=14*noise(0,lat*156)+11*noise(0,lat*350)+21*noise(1,lat*34);
          if(saturn) {
            const belt=14*Math.sin(23*lat)+9*Math.sin(51*lat)+stripe*.6+grain;
            const pole=clamp((Math.abs(lat)-.39)*2.1);
            R+=belt-pole*98;G+=belt-pole*62;B+=belt*.77-pole*16;
            if (s>0 && phi<0) {
              const t=-phi/normalLight;
              const d=Math.sqrt((x+t*rx)**2+(shadowY+t*ry)**2+(z+t*rz)**2);
              amount*=1-.77*clamp(ring(d)/146);
            }
            amount+=.07*clamp(-phi*3);
          } else {
            const belts=clamp((Math.abs(lat)-.11)*18)*clamp((.39-Math.abs(lat))*13);
            const dark=clamp(belts*.72+(.21+.23*Math.sin(lat*38))+turbulent*.35);
            const tint=stripe+grain+cloud(lon*7,lat*48)*33;
            R+=tint-50*dark;G+=tint-91*dark;B+=tint-96*dark;
            if(spot<1.35) {
              const edge=30*Math.sin(spot*33+turbulent*6);
              R=215+edge;G=(spot<1?92:173)+edge;B=(spot<1?47:134)+edge;
            }
          }
        } else if(index===0 || index===3) {
          const mineral=cloud(u*4+v,phi*6)+cloud(v*14,phi*13)*.41;
          const d=grain+mineral*85+craterField(lon,Math.asin(phi))*(index===0?1:.2);
          R+=d;G+=d;B+=d;
          if (index===3 && Math.abs(phi)+mineral*.04>.946) {R=240;G=220;B=204;}
        } else if(index===2) {
          const a=cloud(u*3+v*2,phi*4+u*3);
          const col=Math.floor(1440*(1.3+lon/tau))%1440;
          const row=Math.min(719,Math.floor(720*(.5-Math.asin(phi)/Math.PI)));
          const continent=land[4*(row*1440+col)+3]/255;
          const sand=clamp(1.5-7*Math.abs(Math.abs(phi)-.38)+a);
          R+=continent*(63+sand*106);G+=continent*(22+sand*41);B-=continent*(86-sand*13);
          const haze=clamp((cloud(u*7+v*4,phi*17+a*1.8)-.04)*1.4);
          const white=Math.max(haze,clamp((Math.abs(phi)+a*.07-.9)*22));
          R+=(255-R)*white;G+=(250-G)*white;B+=(248-B)*white;
        } else {
          const wave=cloud(v*4+u*.7,phi*(index===1?7:26)+cloud(u*2,phi*5)*.85);
          const t=grain+wave*(index===1?71:index===7?33:15)+noise(0,phi*80)*6;
          R+=t;G+=t;B+=t;
        }
        const rim=Math.pow(1-z,3)*clamp(light+.7);
        pixels[pos]=R*amount+32*rim;
        pixels[pos+1]=G*amount+48*rim+1;
        pixels[pos+2]=B*amount+(index===2?167:72)*rim+6;
        pixels[pos+3]=255;
      }
      if (saturn && (disk>=1 || y>0) && ringY2+x*x<5.48) {
        const d=Math.sqrt(x*x+ringY2);
        const value=ring(d);
        if (value<=0) continue;
        const z=co*y/s;
        const sun=x*rx+y*ry+z*rz;
        const shadow=sun<0?clamp(10*(1-d*d+sun*sun)+.5):0;
        amount=(value+(rand()-.5)*21)*(1-.86*shadow)*(1-.09*x);
        const a=clamp(value/70);
        pixels[pos]=pixels[pos]*(1-a)+a*amount*1.13;
        pixels[pos+1]=pixels[pos+1]*(1-a)+a*amount*1.014;
        pixels[pos+2]=pixels[pos+2]*(1-a)+a*(amount*.85+6);
        pixels[pos+3]=disk<1?255:255*a;
      }
    }
  }
  ctx.putImageData(image,0,0);
  return canvas;
}

export const tilt = (i:number)=>[0,-.07,-.27,.26,.08,-.355,1.4,-.18][i];
export function stamp(c:Pen,canvas:HTMLCanvasElement,i:number,x:number,y:number,r:number) {
  const scale=r/(canvas.width/2)*(i===5?2.35:1.06);
  c.save();c.translate(x,y);c.rotate(tilt(i));c.scale(scale,scale);
  c.drawImage(canvas,-canvas.width/2,-canvas.height/2);c.restore();
}
