import { Body, Equator, Horizon, RotateVector, Rotation_EQJ_HOR } from "astronomy-engine";
import { direction, observers, radiants, stars, type City, type Sky, type Target } from "./sky";
import { icon } from "./icons";

const zone="America/Toronto";
const time = new Intl.DateTimeFormat("en-US",{timeZone:zone,hour:"numeric",minute:"2-digit",timeZoneName:"short"});
const when = new Intl.DateTimeFormat("en-US",{timeZone:zone,month:"short",day:"numeric"});
const minute=60_000;
const normal = (s:string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const get = (id:string)=>document.getElementById(id)!;
function altitude(n:number) { return (n<0?"−":"")+Math.abs(n).toFixed(1)+"°"; }

function position(target:Target, city:City, date:Date) {
  if (target.type==="body") {
    const eq = Equator(target.id as Body,date,observers[city],true,true);
    const h = Horizon(date,observers[city],eq.ra,eq.dec);
    return {alt:h.altitude,az:h.azimuth};
  }
  const v = target.type==="star" ? stars.find(s=>s.id===target.id)!.position
    : radiants[target.id as keyof typeof radiants].position;
  const {x,y,z}=RotateVector(Rotation_EQJ_HOR(date,observers[city]),v);
  return {alt:Math.atan2(z,Math.hypot(x,y))*180/Math.PI,az:(360-Math.atan2(y,x)*180/Math.PI)%360};
}

export function setupFinder(root:HTMLElement, jump:(date:Date,id:string)=>void) {
  root.innerHTML=`
    <div class="lookup">${icon("find")}<input id="lookup" type="search" placeholder="Try Polaris, Saturn or HIP 32349" aria-label="Search stars by name or identifier, or find a planet or the Moon" autocomplete="off"></div>
    <div id="matches" aria-label="Matches at the atlas hour" role="group"></div>
    <section aria-label="Altitude over time">
      <div class="track-title"><h3 id="trackName"></h3><span id="trackCity"></span></div>
      <div id="pathPlot" role="img"></div>
      <input type="range" id="pathRange" min="0" aria-label="Time for the selected object">
      <div class="time-labels"><span>Noon</span><span id="plotMid">Midnight</span><span>Noon</span></div>
      <div id="trackRead" aria-live="polite"></div>
      <div class="path-buttons">
        <button id="highPoint"></button>
        <button class="atlas-link" id="pathJump">Show on map ${icon("arrow")}</button>
      </div>
      <p class="path-info">The dark band marks astronomical night. The curve shows height above or below the horizon every ten minutes. Search results give positions at the original atlas time.</p>
    </section>`;
  const search = get("lookup") as HTMLInputElement;
  const range = get("pathRange") as HTMLInputElement;
  const go = get("pathJump") as HTMLButtonElement;
  const best = get("highPoint") as HTMLButtonElement;
  let all:Target[], current:Target, city:City, start:number, total:number;
  let sun:number[];
  let results:Target[]=[];
  const at=(m:number)=>new Date(start+m*minute);
  function move() {
    const date=at(range.valueAsNumber);
    const {alt,az}=position(current,city,date);
    const label=when.format(date)+" · "+time.format(date)+" · "+altitude(alt)+" · "+direction(az);
    get("trackRead").textContent=label;
    range.setAttribute("aria-valuetext",label);
    const plot=get("pathPlot");
    plot.style.setProperty("--where",100*range.valueAsNumber/total+"%");
    plot.style.setProperty("--up",100*(90-alt)/180+"%");
    go.disabled=alt<0;
    go.textContent=alt<0?"Below horizon":"Show on map →";
  }
  function showObject(p:Target) {
    current=p;
    for(const btn of get("matches").querySelectorAll("button")) btn.setAttribute("aria-pressed",String(btn.dataset.object===p.id));
    const heights = sun.map((_,i)=>position(p,city,at(i*10)).alt);
    const points = heights.map((h,i)=> (i*10*1000/total).toFixed(2)+","+(90-h).toFixed(2));
    const first = sun.findIndex(n=>n < -18);
    const last = sun.length-1-sun.slice().reverse().findIndex(n=>n < -18);
    let apex=-1;
    for (let i=0;i<heights.length;i++) if (sun[i]<-18 && heights[i]>=0 && (apex<0||heights[i]>heights[apex])) apex=i;
    best.disabled=apex<0;
    best.textContent=apex<0?"No night sample above horizon":"Night high · "+time.format(at(apex*10))+" ↗";
    best.onclick=()=>{range.value=String(apex*10);move();};
    get("trackName").textContent=p.name;
    const plot=get("pathPlot");
    plot.innerHTML=`<svg viewBox="0 0 1000 180" preserveAspectRatio="none" aria-hidden="true">
      <rect x="${first*10000/total}" width="${(last-first)*10000/total}" height="180" fill="var(--ink)" opacity=".14"/>
      <path d="M0 90H1000" stroke="var(--soft)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      <polyline points="${points.join(" ")}" stroke="var(--rust)" stroke-width="2" vector-effect="non-scaling-stroke" fill="none"/>
      </svg><i></i><span>+90°</span><span>0°</span><span>−90°</span>`;
    plot.setAttribute("aria-label",p.name+" · "+best.textContent);
    move();
  }
  function matches() {
    const q=normal(search.value);
    results = (q?all.filter(p=> normal(p.name).includes(q) || (p.type==="star" && p.id===q) ||
      (p.type==="star" && ((+p.id>0?"hip":"hyg")+Math.abs(+p.id))===q)) :
      [...all.filter(p=>p.type!=="star"),...all.filter(p=>p.type==="star" && p.alt>0)]).slice(0,9);
    const holder=get("matches");
    holder.replaceChildren();
    if(!results.length) holder.textContent="No match. Try the name of a bright star, the Moon or a planet.";
    for (const result of results) {
      const b=document.createElement("button");
      b.dataset.object=result.id;
      b.setAttribute("aria-pressed",String(result.id===current.id));
      const a=document.createElement("span"), h=document.createElement("small");
      a.textContent=result.name; h.textContent=altitude(result.alt);
      b.append(a,h);
      b.onclick=()=>{showObject(result);get("trackName").scrollIntoView({block:"nearest"});};
      holder.append(b);
    }
  }
  go.onclick=()=>jump(at(range.valueAsNumber),current.id);
  range.oninput=move;
  get("pathPlot").onclick=e=>{
    const r=get("pathPlot").getBoundingClientRect();
    range.value=String(Math.round((e.clientX-r.left)/r.width*total)); move();
  };
  search.oninput=matches;
  search.onkeydown=e=>{
    if(e.key==="Enter" && results.length) {e.preventDefault();showObject(results[0]);range.focus();}
  };
  return (sky:Sky, target:Target, place:City, evening:number, length:number, offset:number, direct:boolean)=>{
    city=place; start=evening; total=length;
    range.max=String(total);range.value=String(offset);
    get("plotMid").style.left=100*720/total+"%";
    const sol=sky.points.find(p=>p.id==="Sun")!;
    sun=Array.from({length:total/10+1},(_,i)=>position(sol,city,at(i*10)).alt);
    all=sky.points.filter(p=>p!==sol);
    get("trackCity").textContent=city+" · "+when.format(at(0));
    current=target;
    search.value=""; matches(); showObject(current);
    if(!direct) search.focus({preventScroll:true});
  };
}
