import { RotateVector, Rotation_EQJ_HOR } from "astronomy-engine";
import { observers, stars, type City } from "./sky";

type Ctx = CanvasRenderingContext2D;
const w = 1600, h = 1000;
const compass = ["North", "East", "South", "West"];
const month = new Intl.DateTimeFormat("en-CA", {month:"short", day:"numeric", year:"numeric",timeZone:"America/Toronto"});
const clock = new Intl.DateTimeFormat("en-US", {hour:"numeric", minute:"2-digit", timeZone:"America/Toronto",timeZoneName:"short"});
const label = (m:number) => (m>=60?Math.floor(m/60)+" h ":"")+(m%60?m%60+" min":"");

// Draw the landscape once. The mountains, light and cabin are fictional.
function lake() {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const sky = canvas.getContext("2d")!;
  const hills = document.createElement("canvas");
  hills.width = w; hills.height = h;
  const c = hills.getContext("2d")!;
  let seed = 23;
  const rnd = () => ((seed = (Math.imul(seed, 1664525)+1013904223)>>>0) / 4294967296);
  const g = sky.createLinearGradient(0,0,0,h);
  g.addColorStop(0,"#040a1b"); g.addColorStop(.39,"#0e1c37");
  g.addColorStop(.59,"#1a4156"); g.addColorStop(.7,"#718075"); g.addColorStop(.8,"#ffb578");
  g.addColorStop(1,"#112039");
  sky.fillStyle=g; sky.fillRect(0,0,w,h);
  for (let j=0;j<9;j++) {
    const x = rnd()*w, y = 715-rnd()*240;
    const mist = sky.createRadialGradient(x,y,0,x,y,400);
    mist.addColorStop(0,j%2?"#66dfc02a":"#be91f027"); mist.addColorStop(1,"#8fc0ff00");
    sky.fillStyle=mist; sky.fillRect(0,0,w,h);
  }
  function pine(x:number, y:number, height:number, ink:string) {
    const spine=height*.024;
    c.fillStyle=ink; c.fillRect(x-spine*.5,y-height,spine,height+2);
    for (let n=1;n<height;n+=1.1) {
      const r = (0.09 + 0.12*rnd())*n;
      const z = y-height+n;
      c.beginPath(); c.moveTo(x, z-height*.075);
      c.lineTo(x+r,z+r*.4); c.lineTo(x,z);
      c.lineTo(x-r*(.6+rnd()*.55),z+r*.3); c.fill();
    }
  }
  for(let j=0;j<4;j++) {
    const ink = ["#394b5e","#1a3548","#0e2233","#081422"][j];
    let noise = 0;
    for(let x=0;x<w;x++) {
      noise=.96*noise+rnd()*3-1.5;
      const y = 695+j*37+noise+(1-j/4)*(37*Math.sin(x*.005+j*2)-25*Math.cos(x*.011-j));
      c.fillStyle=ink; c.fillRect(x,y,1,840-y);
      if(j>0 && rnd()<.32) pine(x,y,4+rnd()**2*(2+j*7),ink);
    }
  }
  c.fillStyle="#070e1b"; c.fillRect(1058,774,76,44);
  c.beginPath(); c.moveTo(1045,777); c.lineTo(1075,752); c.lineTo(1124,752);
  c.lineTo(1147,777); c.fill();
  c.fillStyle="#ffc070";
  for (const x of [1067,1072,1109,1114,1122]) c.fillRect(x,782,4,7);
  for(let j=0;j<120;j++) {
    const x = rnd()*w;
    pine(x,829,(10+95*rnd()**2)*(Math.abs(x-w/2)/800)**1.6,"#060e19");
  }
  return {sky:canvas,hills};
}

function picture(c:Ctx, backdrop:ReturnType<typeof lake>, start:Date, city:City, facing:number, minutes:number) {
  c.drawImage(backdrop.sky,0,0);
  const rot = Array.from({length:Math.ceil(minutes/3)+1},(_,i)=>
    Rotation_EQJ_HOR(new Date(+start+Math.min(minutes,i*3)*60000),observers[city]));
  const angle = Math.PI * facing / 2;
  const tilt = 26 * Math.PI / 180;
  const ca = Math.cos(angle), sa = Math.sin(angle), ct = Math.cos(tilt), st = Math.sin(tilt);
  c.save();
  c.lineCap="round"; c.lineJoin="round"; c.globalCompositeOperation="lighter";
  // Horizontal coordinates are north, west, up. A stereographic lens keeps
  // circles round. Draw only above the silhouette of the illustrated hills.
  for (const star of stars) {
    let x=0, y=0, connected=false, started=false;
    const strength = Math.max(.09,Math.min(1,Math.pow(1.56,1.1-star.mag)));
    c.beginPath();
    for (const matrix of rot) {
      const p=RotateVector(matrix,star.position);
      if (p.z<0) {connected=false; continue;}
      const d=ca*p.x-sa*p.y;
      const lens=1+d*ct+p.z*st;
      if(lens<.85) {connected=false; continue;}
      x=800+1210*(-sa*p.x-ca*p.y)/lens;
      y=500-1210*(p.z*ct-d*st)/lens;
      if(x< -10 || x>w+10 || y< -10 || y>780) {connected=false; continue;}
      if(connected) c.lineTo(x,y); else c.moveTo(x,y);
      connected=true; started=true;
    }
    if(!started) continue;
    c.lineWidth=.74+strength*1.45;
    c.strokeStyle=star.color;
    c.globalAlpha=Math.min(.97,.9*strength+.055);
    c.stroke();
    if (star.mag<3.5) {
      c.lineWidth=4.1; c.globalAlpha=strength*.108; c.stroke();
      if (connected) {
        c.beginPath(); c.arc(x,y,1+strength*1.9,0,2*Math.PI);
        c.globalAlpha=.86; c.fillStyle=star.color; c.fill();
      }
    }
  }
  c.restore();
  // Repaint the actual ridge silhouette over the trails, then ripple its
  // reflection in the foreground. All foreground effects stay in image space.
  c.drawImage(backdrop.hills,0,0);
  c.save();
  c.globalAlpha=.64;
  for(let y=0;y<160;y++) {
    const dx = (.91*Math.sin(y*31.78)+Math.sin(y*1.4))*(1+y*.13);
    c.drawImage(c.canvas,0,839-y*1.7,w,2,dx,840+y,w,1);
  }
  c.restore();
  const water=c.createLinearGradient(0,840,0,1000);
  water.addColorStop(0,"#00172b55");water.addColorStop(1,"#051225ee");
  c.fillStyle=water; c.fillRect(0,840,w,160);
  c.fillStyle="#fcbd6a7a";
  for(let i=0;i<20;i++) c.fillRect(1100+Math.sin(i*52)*24,846+i*3,1+Math.sin(i*17)**2*14,1.4);
}

export function setupTrails(root:HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.id="trailCanvas"; canvas.width=w; canvas.height=h; canvas.setAttribute("role","img");
  const c=canvas.getContext("2d")!;
  root.innerHTML=`
    <div class="trail-head"><span id="trailDate"></span>
      <div class="trail-aspect" aria-label="Camera direction" role="group">${compass.map((n,i)=>
        `<button type="button" data-face="${i}" aria-pressed="${i===0}" aria-label="Face ${n}">${n[0]}</button>`).join("")}</div>
    </div>
    <div class="trail-controls">
      <label for="expose">Exposure <output id="exposure" for="expose"></output></label>
      <input id="expose" type="range" min="5" max="360" value="180" step="5">
      <a class="save" download id="saveTrail">Save print <i aria-hidden="true">↓</i></a>
    </div>
    <p id="trailNote"></p>
    <details class="trail-method"><summary>How these trails are drawn</summary>
    <p>Each line follows one catalogued star as Earth turns. The sky uses the atlas time and city, with a camera tilted 26° above the horizon. The landscape and night colours are imagined. Daylight, moonlight, weather and local obstructions are omitted.</p>
    <p>Star tracks adapted from <a href="https://www.astronexus.com/projects/hyg">David Nash’s HYG 4.2</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></details>`;
  root.querySelector(".trail-head")!.after(canvas);
  const range=root.querySelector<HTMLInputElement>("#expose")!;
  const save=root.querySelector<HTMLAnchorElement>("#saveTrail")!;
  const buttons=root.querySelectorAll<HTMLButtonElement>("[data-face]");
  let base:ReturnType<typeof lake>;
  let face=0, date:Date, city:City, frame:number;
  const duration=()=>label(range.valueAsNumber).trim();
  function render() {
    cancelAnimationFrame(frame);
    const end = new Date(+date+range.valueAsNumber*60000);
    const when = city+" · "+month.format(date)+" · "+clock.format(date)+" – "+clock.format(end);
    root.querySelector("#trailDate")!.textContent=when;
    root.querySelector("#exposure")!.textContent=duration();
    range.setAttribute("aria-valuetext",duration());
    canvas.setAttribute("aria-label",compass[face]+" star trails · "+duration()+" · "+when);
    root.querySelector("#trailNote")!.textContent=[
      "Look for the tiny arc of Polaris near the centre of the rings.",
      "Face east to see the stars climb from the horizon.",
      "Face south to see the stars sweep in wide arcs from left to right.",
      "Face west to see the stars sink toward the horizon."
    ][face]+" Simulated night sky and landscape.";
    save.download="Polarlichter-"+city+"-"+compass[face]+"-"+range.value+"min.png";
    picture(c,base,date,city,face,range.valueAsNumber);
  }
  range.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render);};
  for(const b of buttons) b.onclick=()=>{
    face=Number(b.dataset.face);
    for(const btn of buttons) btn.setAttribute("aria-pressed",String(b===btn));
    render();
  };
  save.href="#";
  save.onclick=()=>{
    render();
    const print=document.createElement("canvas");
    print.width=w; print.height=1190;
    const ctx=print.getContext("2d")!;
    ctx.fillStyle="#f6f1e6"; ctx.fillRect(0,0,w,1190);
    ctx.drawImage(canvas,0,0); ctx.fillStyle="#142d39"; ctx.textAlign="center";
    ctx.font="italic 62px Newsreader,serif";
    ctx.fillText(city+" · "+compass[face],800,1080);
    ctx.font="24px Plex,monospace";
    ctx.fillText(month.format(date)+"   /   "+clock.format(date)+"   /   "+duration()+" exposure",800,1121);
    ctx.font="18px DM Sans";ctx.fillStyle="#515a58";
    ctx.fillText("Polarlichter  ·  Simulated trails adapted from HYG 4.2, David Nash  ·  astronexus.com/projects/hyg  ·  CC BY-SA 4.0  ·  creativecommons.org/licenses/by-sa/4.0/  ·  Astronomy Engine  ·  GeoNames",800,1164,1490);
    save.href=print.toDataURL("image/png");
  };
  return (start:Date,place:City)=>{
    base ??= lake();
    date=start; city=place;
    render();
  };
}
