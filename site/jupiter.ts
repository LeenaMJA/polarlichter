import {
  BackdatePosition, Body, Equator, Horizon, JupiterMoons, RotationAxis,
  KM_PER_AU, JUPITER_EQUATORIAL_RADIUS_KM, JUPITER_POLAR_RADIUS_KM,
  IO_RADIUS_KM, EUROPA_RADIUS_KM, GANYMEDE_RADIUS_KM, CALLISTO_RADIUS_KM,
} from "astronomy-engine";
import { observers, type City } from "./sky";
import { icon } from "./icons";

const moons = [
  { key:"io", name:"Io", numeral:"I", color:"#ffcf6c", note:"Io is the most volcanically active world in our solar system. Watch how quickly it passes the outer moons." },
  { key:"europa", name:"Europa", numeral:"II", color:"#ffe8d4", note:"Europa’s fractured ice may hide a liquid ocean. Its orbit lies between those of Io and Ganymede." },
  { key:"ganymede", name:"Ganymede", numeral:"III", color:"#c2d7ef", note:"Ganymede is the largest moon in the solar system. Even Mercury is smaller across." },
  { key:"callisto", name:"Callisto", numeral:"IV", color:"#deae9a", note:"Callisto’s crust is pitted by ancient impacts. Of these four moons, it travels the widest orbit." },
] as const;
const radii = [IO_RADIUS_KM, EUROPA_RADIUS_KM, GANYMEDE_RADIUS_KM, CALLISTO_RADIUS_KM];
const stamp = new Intl.DateTimeFormat("en-US", {timeZone:"America/Toronto",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
const crossing = Date.parse("2026-12-17T06:25:00Z");
const minute = 60000;
type Vec = { x:number; y:number; z:number };
const dot = (a:Vec,b:Vec) => a.x*b.x+a.y*b.y+a.z*b.z;
function unit(v:Vec) {
  const r=Math.hypot(v.x,v.y,v.z);
  return {x:v.x/r,y:v.y/r,z:v.z/r};
}
function normal(a:Vec,b:Vec) {
  return unit({x:a.y*b.z-a.z*b.y, y:a.z*b.x-a.x*b.z, z:a.x*b.y-a.y*b.x});
}

// Astronomy Engine provides both the Earth-to-Jupiter line of sight and
// the light departure time. All vectors here use the same EQJ frame.
function positions(date:Date) {
  const j=BackdatePosition(date,Body.Earth,Body.Jupiter,false);
  const distance=j.Length();
  const pole=RotationAxis(Body.Jupiter,j.t).north;
  const look=unit(j), west=normal(look,pole), up=normal(west,look);
  const system=JupiterMoons(j.t);
  const flattening=JUPITER_POLAR_RADIUS_KM/JUPITER_EQUATORIAL_RADIUS_KM;
  const polar=Math.hypot(flattening*dot(pole,up),dot(pole,look));
  const points=moons.map(({key},index)=>{
    const v=system[key];
    const depth=dot(v,look);
    // Tangent plane offsets in apparent equatorial radii of Jupiter.
    const scale=KM_PER_AU/JUPITER_EQUATORIAL_RADIUS_KM*distance/(distance+depth);
    const x=scale*dot(v,west), y=scale*dot(v,up);
    const onDisk=Math.hypot(x,y/polar)<=1;
    const behind=onDisk && depth>0;
    const state=onDisk ? behind ? "Behind" : "In front" : (Math.abs(x).toFixed(1)+(x>0?" W":" E"));
    return {index,x,y,depth,behind,state};
  });
  return {points,polar};
}

// Illustrative belts. Their colours and shapes do not predict weather on Jupiter.
function planet(c:CanvasRenderingContext2D, radius:number, polar:number) {
  c.save();
  c.scale(radius/100, radius*polar/100);
  c.beginPath();
  c.arc(0,0,100,0,2*Math.PI);
  c.clip();
  c.fillStyle="#fae5c2";
  c.fillRect(-100,-100,200,200);
  for(let i=-100;i<=100;i+=1.75) {
    const lat=Math.abs(i);
    const belt=lat>16 && lat<36 || lat>54 && lat<65;
    c.strokeStyle=belt ? (i<0 ? "#a84f2a" : "#b26b42") : lat>68 ? "#554238" : "#d7af86";
    c.lineWidth=1.4+Math.cos(i*.67)*.75;
    c.beginPath();
    for(let x=-100;x<=100;x+=2) {
      const turbulence=Math.sin(x*.1+i*.12)+.6*Math.sin(x*.37+i*.22);
      c.lineTo(x,i+turbulence+2.5*Math.cos(x*.015));
    }
    c.stroke();
  }
  const rim=c.createRadialGradient(0,0,40,0,0,102);
  rim.addColorStop(0,"#fbe6b200"); rim.addColorStop(.76,"#63281720"); rim.addColorStop(1,"#230f0c9e");
  c.fillStyle=rim; c.fillRect(-100,-100,200,200);
  c.restore();
}

export function setupJupiter(root:HTMLElement,jump:(date:Date)=>void) {
  root.classList.add("jove");
  root.innerHTML=`
    <div class="jove-top">
      <div><strong id="joveTime"></strong><span id="joveAltitude"></span></div>
      <div class="jove-tools">
        <button type="button" id="joveMirror" aria-pressed="false">Mirror</button>
        <button type="button" id="joveTracks" aria-pressed="false">Tracks</button>
        <button type="button" id="joveZoom" aria-pressed="false">Close-up</button>
      </div>
    </div>
    <canvas id="joveField" role="img" aria-label="Jupiter and its four largest moons"></canvas>
    <div class="jove-scroll">
      <button type="button" id="joveBack" aria-label="One hour earlier">−1h</button>
      <input type="range" id="joveScroll" min="-1440" max="1440" step="5" value="0" aria-label="Telescope time in five-minute steps">
      <button type="button" id="joveNext" aria-label="One hour later">+1h</button>
    </div>
    <div class="jove-moons" role="group" aria-label="Identify a moon">
      ${moons.map(m=>`<button type="button" data-moon="${m.key}"><span>${m.numeral}</span>${m.name}<small></small></button>`).join("")}
    </div>
    <p id="joveNote" role="status"></p>
    <div class="jove-actions">
      <button type="button" id="joveDemo">See a double transit ${icon("arrow")}</button>
      <button type="button" id="joveReset">Reset</button>
      <button type="button" id="joveJump">Show in atlas ${icon("orbit")}</button>
    </div>
    <details>
      <summary>Reading the telescope</summary>
      <p>Jupiter’s north pole points up. The numbers give horizontal distances east or west of the centre, in Jupiter radii. Mirror swaps left and right. Close-up crops the outer moons. Use the slider to explore a day either side of the starting time.</p>
      <p>Tracks plots east–west position against time. Read from top to bottom, from 24 hours earlier to 24 hours later. The centre line is your selected time. The shaded strip spans Jupiter’s width. Tracks continue through hidden positions.</p>
      <p>In front means a moon’s centre crosses the visible disk. A moon behind the disk is hidden. The moon markers are enlarged and cloud bands are artistic. These approximate positions account for light travel from Jupiter to Earth. They omit shadows, eclipses and mutual coverage between moons.</p>
      <p>For the double transit, compare an hour before and after 1:25 am EST on December 17, 2026. Io passes Ganymede while Europa is behind Jupiter.</p>
      <div class="sources">
        <a href="https://science.nasa.gov/jupiter/jupiter-moons/" target="_blank" rel="noopener">NASA · Moons</a>
        <a href="https://www.astronomy.com/observing/sky-this-month-december-2026/" target="_blank" rel="noopener">Astronomy · Double transit</a>
        <a href="https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md#jupitermoonsdate--jupitermoonsinfo" target="_blank" rel="noopener">Astronomy Engine</a>
      </div>
    </details>`;
  const get=(id:string)=>root.querySelector<HTMLElement>("#jove"+id)!;
  const canvas=get("Field") as HTMLCanvasElement;
  const slider=get("Scroll") as HTMLInputElement;
  const buttons=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-moon]"));
  let original:Date, date:Date, origin:number, city:City;
  let selected=0, zoom=false, mirror=false, tracks=false;
  let field:ReturnType<typeof positions>;
  let marks:{x:number;y:number;index:number}[]=[];

  function drawTracks(c:CanvasRenderingContext2D, cx:number, cy:number, radius:number) {
    const times=Array.from({length:49},(_,i)=>positions(new Date(date.getTime()+(i-24)*60*minute)));
    const height=cy-33;
    c.fillStyle="#ffd59322";
    c.fillRect(cx-radius,cy-height,2*radius,2*height);
    c.fillStyle="#c5cfd8";
    c.fillText("−24h",cx,19); c.fillText("+24h",cx,2*cy-18);
    for (let t=-2;t<=2;t++) {
      c.strokeStyle=t===0?"#faf6ecaa":"#91a7c533";
      c.beginPath(); c.moveTo(10,cy+t*height/2); c.lineTo(2*cx-10,cy+t*height/2); c.stroke();
    }
    for(const [index,m] of moons.entries()) {
      c.lineWidth=selected===index?2:1.3;
      c.strokeStyle=m.color;
      c.globalAlpha=selected===index?1:.6;
      c.beginPath();
      for(const [step,position] of times.entries()) {
        const x=position.points[index].x*(mirror?-1:1);
        c.lineTo(cx+radius*x,cy+height*(step-24)/24);
      }
      c.stroke();
    }
    c.lineWidth=1; c.globalAlpha=1;
  }

  function paint() {
    if (!field || canvas.clientWidth < 64 || !canvas.clientHeight) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const c=canvas.getContext("2d")!;
    canvas.width=2*w; canvas.height=2*h;
    c.scale(2,2);
    const radius=zoom ? Math.min(w*.29,h*.305) : (w-26)/56;
    const cx=w/2,cy=h/2;
    c.textAlign="center";
    c.textBaseline="middle";
    c.font="12px Plex, monospace";
    c.fillStyle="#c5cfd8";
    c.fillText(mirror?"W":"E",18,20); c.fillText(mirror?"E":"W",w-18,20);
    c.fillStyle="#e6cf9b";
    if(!zoom && !tracks) c.fillText("GALILEAN MOONS",cx,20);
    c.strokeStyle="#91a7c540"; c.lineWidth=1;
    const step=radius*(zoom?1:5);
    c.beginPath();
    c.moveTo(10,cy); c.lineTo(w-10,cy);
    for(let n=0;n*step<cx-7;n++) {
      for(const x of [cx-n*step,cx+n*step]) {
        c.moveTo(x,cy-3); c.lineTo(x,cy+3);
      }
    }
    c.stroke();
    if(tracks) drawTracks(c,cx,cy,radius);
    else { c.save(); c.translate(cx,cy); planet(c,radius,field.polar); c.restore(); }

    marks=field.points.filter(p=>tracks || !p.behind).map(p=>({
      x:cx+radius*p.x*(mirror?-1:1),y:tracks?cy:cy-radius*p.y,index:p.index,
    })).filter(p=>p.x>4 && p.x<w-4 && p.y>6 && p.y<h-6);
    // Split labels above and below the track, with spacing for close passes.
    const used:number[][]=[[],[]];
    for(const p of marks.slice().sort((a,b)=>a.x-b.x)) {
      const gap=(row:number)=>p.x-(used[row].at(-1)??-60);
      const side=gap(0)<43 && gap(1)>gap(0)?1:0;
      const top=side===0;
      const y=cy+(top?-1:1)*(zoom?h*.345:tracks?33:52);
      const margin=zoom?39:20;
      const x=Math.max(margin,Math.min(w-margin,Math.max(p.x,(used[side].at(-1)??-50)+32)));
      used[side].push(x);
      const active=p.index===selected;
      c.strokeStyle=active?"#ffcf6c":"#9dabbd";
      c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(x,y+(top?10:-10)); c.stroke();
      c.fillStyle=active?"#ffcf6c":"#e2e7f6";
      c.font="14px Plex, monospace";
      c.lineWidth=4; c.strokeStyle="#08132a";
      c.strokeText(moons[p.index].numeral,x,y); c.lineWidth=1;
      c.fillText(moons[p.index].numeral,x,y);
    }
    for(const p of marks.slice().sort((a,b)=>field.points[b.index].depth-field.points[a.index].depth)) {
      const r=zoom?Math.max(1.8,radius*radii[p.index]/JUPITER_EQUATORIAL_RADIUS_KM):w<390?2.6:3.4;
      c.beginPath(); c.arc(p.x,p.y,r,0,Math.PI*2);
      c.fillStyle=field.points[p.index].behind?"#08132a":moons[p.index].color; c.fill();
      c.strokeStyle=field.points[p.index].behind?"#faf6ec":"#0a1730"; c.lineWidth=1; c.stroke();
      if (p.index===selected) {
        c.beginPath(); c.arc(p.x,p.y,r+4,0,Math.PI*2);
        c.strokeStyle="#0a1730"; c.lineWidth=2.5; c.stroke();
        c.strokeStyle="#ffcf6c"; c.lineWidth=1.25; c.stroke();
      }
    }
    const m=field.points[selected];
    if(!tracks && (m.behind || !marks.some(p=>p.index===selected))) {
      c.fillStyle="#ffcf6c"; c.font="12px Plex, monospace";
      const side=m.x*(mirror?-1:1)<0?"left":"right";
      const note=moons[selected].name+(m.behind?" behind Jupiter":" outside view · "+side);
      c.fillText(note,cx,h-15);
    } else if(!tracks && !zoom) {
      c.font="11px Plex, monospace"; c.fillStyle="#c5cfd8";
      c.fillText("Distances in Jupiter radii",cx,h-22);
    }
  }

  function update() {
    date=new Date(origin+slider.valueAsNumber*minute);
    field=positions(date);
    const altitude=(body:Body)=>{
      const eq=Equator(body,date,observers[city],true,true);
      return Horizon(date,observers[city],eq.ra,eq.dec).altitude;
    };
    const alt=altitude(Body.Jupiter);
    const light=altitude(Body.Sun)>0?" · daylight":"";
    const local=stamp.format(date);
    get("Time").textContent=local;
    get("Altitude").textContent=`${city} · Jupiter ${Math.abs(Math.round(alt))}° ${alt<0?"below":"above"} horizon${light}`;
    slider.setAttribute("aria-valuetext",local);
    (get("Back") as HTMLButtonElement).disabled=slider.value===slider.min;
    (get("Next") as HTMLButtonElement).disabled=slider.value===slider.max;
    get("Mirror").setAttribute("aria-pressed",String(mirror));
    get("Zoom").setAttribute("aria-pressed",String(zoom));
    get("Tracks").setAttribute("aria-pressed",String(tracks));
    buttons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(i===selected));
      button.querySelector("small")!.textContent=field.points[i].state;
    });
    const description=field.points.map((p,i)=>moons[i].name+" "+p.state).join(", ");
    canvas.setAttribute("aria-label","Jupiter at "+local+". "+description+". Offsets in Jupiter radii.");
    const demo=origin===crossing && Math.abs(slider.valueAsNumber)<=90 && (selected===0 || selected===2);
    const note=get("Note");
    if (tracks) {
      note.textContent=`Follow ${moons[selected].name} from top to bottom over 48 hours. The horizontal line marks your time. An open dot means the moon is behind Jupiter.`;
    } else if (demo) {
      note.textContent="Io overtakes Ganymede around 1:25 am EST. Step one hour either way to compare their positions.";
    } else {
      note.textContent=moons[selected].note;
    }
    paint();
  }

  function start(base:number, closeUp:boolean) {
    origin=base;
    // Stay within the atlas's supported Eastern observing nights.
    slider.min=String(Math.max(-1440,Math.ceil((Date.parse("1970-01-01T17:00Z")-base)/(5*minute))*5));
    slider.max=String(Math.min(1440,Math.floor((Date.parse("2100-01-01T17:00Z")-base)/(5*minute))*5));
    slider.value="0"; zoom=closeUp; tracks=false; mirror=false; selected=0;
    update();
  }
  function pick(i:number) {
    selected=i;
    if(zoom && !field.points[i].behind && !marks.some(m=>m.index===i)) zoom=false;
    update();
  }
  buttons.forEach((b,i)=>b.onclick=()=>pick(i));
  canvas.onclick=e=>{
    const box=canvas.getBoundingClientRect();
    let distance=18;
    let id=-1;
    for(const p of marks) {
      const d=Math.hypot(p.x-e.clientX+box.left,p.y-e.clientY+box.top);
      if(d<distance){id=p.index; distance=d;}
    }
    if(id>=0) pick(id);
  };
  slider.oninput=update;
  get("Back").onclick=()=>{slider.valueAsNumber-=60;update();};
  get("Next").onclick=()=>{slider.valueAsNumber+=60;update();};
  get("Mirror").onclick=()=>{mirror=!mirror;update();};
  get("Zoom").onclick=()=>{zoom=!zoom;tracks=false;update();};
  get("Tracks").onclick=()=>{tracks=!tracks;zoom=false;update();};
  get("Jump").onclick=()=>jump(date);
  get("Demo").onclick=()=>start(crossing,true);
  get("Reset").onclick=()=>start(original.getTime(),false);
  new ResizeObserver(paint).observe(canvas);
  document.fonts.ready.then(paint);
  return (time:Date,place:City)=>{
    original=time;
    city=place;
    root.querySelector("details")!.open=false;
    start(time.getTime(),false);
  };
}
