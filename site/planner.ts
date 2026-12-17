import { calendar } from "./calendar";
import { Body, Equator, Horizon, MoonPhase, SearchAltitude } from "astronomy-engine";
import { observers, type City } from "./sky";
import { icon } from "./icons";

const minute = 60_000;
const day = 24 * 60 * minute;
const eastern = (options:Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", {timeZone:"America/Toronto", ...options});
const dateKey = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Toronto"});
const hour = eastern({hourCycle:"h23", hour:"numeric"});
const month = eastern({month:"long", year:"numeric"});
const monthDay = eastern({month:"short", day:"numeric"});
const weekday = eastern({weekday:"short", month:"short", day:"numeric"});
const time = eastern({hour:"numeric", minute:"2-digit", timeZoneName:"short"});
const duration = (minutes:number) => Math.floor(minutes/60)+"h "+String(minutes%60).padStart(2,"0")+"m";

// A civil day is keyed by UTC midnight on its calendar date. Never add a
// fixed 24 h to a local clock to get the next noon on a DST transition.
function noon(key:number) {
  const midday = key + day/2;
  return midday + (12 - Number(hour.format(midday))) * 60 * minute;
}

type Span = { from:number; to:number };
type Night = {
  evening:number; phase:number; lit:number; dusk:number; dawn:number;
  windows:Span[]; minutes:number;
};

// The three supported locations have astronomical night throughout the year.
// Keep only whole elapsed minutes between crossings for the planner.
function forecast(key:number, city:City):Night {
  const evening = noon(key);
  const place = observers[city];
  const limit = (noon(key+day)-evening) / day;
  const sun = (direction:1|-1) =>
    SearchAltitude(Body.Sun,place,direction,new Date(evening),limit,-18)!.date.getTime();
  const start = sun(-1);
  const end = sun(1);
  const dusk = Math.ceil(start/minute)*minute;
  const dawn = Math.floor(end/minute)*minute;
  const phase = MoonPhase(new Date(evening+10*60*minute));
  const lit = Math.round((1-Math.cos(phase*Math.PI/180))*50);
  const windows:Span[] = [];
  const atDusk = new Date(start);
  const moon = Equator(Body.Moon,atDusk,place,true,true);
  let below = Horizon(atDusk,place,moon.ra,moon.dec).altitude < 0;
  let cursor = start;
  while (cursor < end) {
    // Search for the centre crossing the geometric horizon. Standard moonrise
    // tables include refraction and the upper limb, so their times will differ.
    const crossing = SearchAltitude(Body.Moon,place,below?1:-1,new Date(cursor),(end-cursor)/day,0);
    const boundary = Math.min(end, crossing?.date.getTime() ?? end);
    if (below) {
      const from = Math.ceil(cursor/minute)*minute;
      const to = Math.floor(boundary/minute)*minute;
      if (to > from) windows.push({from,to});
    }
    if (boundary >= end) break;
    below = !below;
    cursor = boundary + 1; // Skip the solved crossing.
  }
  const minutes = windows.reduce((n,w)=>n+(w.to-w.from)/minute,0);
  return {evening,phase,lit,dusk,dawn,windows,minutes};
}

// The bright portion spans the outer semicircle and a projected terminator.
function disc(phase:number, large=false) {
  const waxing = phase<180;
  const x = Math.cos(phase*Math.PI/180);
  const arc = `M0 -20 A20 20 0 0 1 0 20 A${Math.abs(20*x)} 20 0 0 ${x>0?0:1} 0 -20Z`;
  return `<svg class="plan-moon" aria-hidden="true" viewBox="-24 -24 48 48">
    <circle r="20" fill="var(--plan-shadow)"/>
    <path transform="scale(${waxing?1:-1},1)" d="${arc}" fill="var(--plan-light)"/>
    <circle r="20" fill="none" stroke="currentColor" stroke-width="${large?0.8:2}"/>
    ${large?`<circle r="23" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray=".6 2"/>
      <g fill="none" stroke="var(--plan-shadow)" opacity=".6" stroke-width=".42">
        <circle cx="-5" cy="-9" r="5"/><circle cx="4" cy="-8" r="2.9"/>
        <circle cx="10" cy="-4" r="3.7"/><circle cx="14" cy="-9" r="1.4"/>
        <circle cx="-10" cy="4" r="4.2"/><circle cx="-5" cy="9" r="2.8"/>
        <circle cx="4" cy="11" r="1.3"/><circle cx="8" cy="5" r="2.1"/>
      </g>`:""}
  </svg>`;
}

export function setupPlanner(root:HTMLElement) {
  root.classList.add("planner");
  root.innerHTML = `
    <div class="plan-top">
      <div class="plan-title">
        <button id="planPrev" type="button" aria-label="Previous month">${icon("arrow")}</button>
        <h3 id="planMonth" aria-live="polite"></h3>
        <button id="planNext" type="button" aria-label="Next month">${icon("arrow")}</button>
      </div>
      <select id="planCity" aria-label="Observing city">
        ${Object.keys(observers).map(city=>`<option>${city}</option>`).join("")}
      </select>
      <button id="planBest" type="button" title="Select the evening with the most moonless time this month"></button>
    </div>
    <div class="plan-columns">
      <section aria-labelledby="planMonth">
        <div class="plan-week" aria-hidden="true">${["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=>`<span>${d}</span>`).join("")}</div>
        <div id="planDays" role="group" aria-label="Choose an evening"></div>
        <p class="plan-key">Longer bars mean more moonless time.</p>
        <button id="planWeekend" type="button" title="Compare upcoming Fridays and Saturdays"></button>
      </section>
      <section class="plan-detail" aria-label="Selected night">
        <div class="plan-heading">
          <span id="planDisc"></span>
          <div><div id="planPlace"></div><h3 id="planDate"></h3><span id="planPhase"></span></div>
        </div>
        <div id="planWindow" aria-live="polite"></div>
        <div class="plan-strip">
          <div id="planBands" aria-hidden="true"></div>
          <input id="planTime" aria-label="Time between astronomical dusk and dawn" type="range" min="0" step="1">
        </div>
        <div id="planLimits"></div>
        <div id="planChoice"></div>
        <a class="save" id="planSave" hidden>${icon("download")} Save moonless window (.ics)</a>
      </section>
    </div>
    <p class="plan-note">Choose an evening, then slide from dusk to dawn. Shaded bars show when the Sun’s centre is more than 18° below the horizon and the Moon’s centre is below it. The weekend pick compares the next four Friday and Saturday nights. Times use whole minutes and a level horizon. Clouds and city lights can still obscure the sky.</p>`;

  const get = (id:string) => root.querySelector<HTMLElement>("#"+id)!;
  const prev = get("planPrev") as HTMLButtonElement;
  const next = get("planNext") as HTMLButtonElement;
  const slider = get("planTime") as HTMLInputElement;
  const days = get("planDays");
  const place = get("planCity") as HTMLSelectElement;
  let city:City = "Ottawa";
  place.value = city;
  let nights:Night[];
  let best:Night;
  let selected:Night;

  function moveTime() {
    const moment = selected.dusk + Number(slider.value)*minute;
    const free = selected.windows.find(w=>w.from<=moment && w.to>=moment);
    const save=get("planSave") as HTMLAnchorElement;
    save.hidden=!free || free.to<=Date.now();
    if(free && !save.hidden) {
      const start=new Date(free.from).toISOString();
      const end=new Date(free.to).toISOString();
      save.download="Polarlichter-"+city+"-"+dateKey.format(selected.evening)+".ics";
      save.href=calendar({key:"moonless-"+city+"-"+free.from,title:"Moonless sky in "+city,start,end});
    }
    const reading = monthDay.format(moment)+" · "+time.format(moment);
    const state = free ? "Moon down" : "Moon up";
    get("planChoice").textContent = reading+" · "+state;
    slider.setAttribute("aria-valuetext",reading+", "+state);
  }

  function select(night:Night, focus=false) {
    selected = night;
    for (const el of days.querySelectorAll<HTMLButtonElement>("[data-plan-day]")) {
      const chosen = nights[Number(el.dataset.planDay)-1]===night;
      el.setAttribute("aria-pressed",String(chosen));
      el.tabIndex=chosen?0:-1;
      if (chosen && focus) el.focus();
    }
    const {evening,lit,phase,minutes,windows,dusk,dawn} = night;
    get("planDate").textContent = weekday.format(evening);
    get("planDisc").innerHTML = disc(phase,true);
    get("planPhase").textContent = lit+"% lit at 10 pm";
    get("planWindow").innerHTML = `<strong>${duration(minutes)}</strong> moonless
      ${windows.length ? windows.map(w=>`<span>${time.format(w.from)} – ${time.format(w.to)}</span>`).join("")
      : "<span>The Moon is up throughout the dark hours.</span>"}`;
    const percent = (length:number) => (100*length/(dawn-dusk))+"%";
    get("planBands").innerHTML = windows.map(w=>`<span style="left:${percent(w.from-dusk)};width:${percent(w.to-w.from)}"></span>`).join("");
    get("planLimits").innerHTML = `<span>Dusk<br>${time.format(dusk)}</span><span>Dawn<br>${time.format(dawn)}</span>`;
    const longest = windows.reduce<Span|undefined>((a,b)=>!a||b.to-b.from>a.to-a.from?b:a,undefined);
    const middle = longest ? (longest.from+longest.to)/2 : (dusk+dawn)/2;
    slider.max = String((dawn-dusk)/minute);
    slider.value = String(Math.round((middle-dusk)/minute));
    moveTime();
  }

  function render(year:number, index:number, date:number, focus=false) {
    const first = new Date(Date.UTC(year,index,1));
    if (first.getUTCFullYear()<1970 || first.getUTCFullYear()>2099) return;
    const count = new Date(Date.UTC(year,index+1,0)).getUTCDate();
    nights = Array.from({length:count}, (_, i)=>forecast(first.getTime()+i*day,city));
    best = nights.reduce((a,b)=>b.minutes>a.minutes?b:a);
    prev.disabled = first.getTime()===Date.UTC(1970,0,1);
    next.disabled = first.getTime()===Date.UTC(2099,11,1);
    get("planPlace").textContent = city+" · Eastern";
    get("planMonth").textContent = month.format(nights[0].evening);
    get("planBest").innerHTML = `${icon("stars")} Best night · ${monthDay.format(best.evening)} ${icon("arrow")}`;
    days.innerHTML = nights.map((n,i)=>{
      const label = weekday.format(n.evening)+", "+duration(n.minutes)+" moonless";
      const width = best.minutes ? n.minutes*100/best.minutes : 0;
      const start = i===0 ? `style="grid-column-start:${first.getUTCDay()+1}"` : "";
      return `<button type="button" data-plan-day="${i+1}" ${start} aria-label="${label}" title="${label}">
          ${i+1}${disc(n.phase)}
          <span class="plan-length"><span style="width:${width}%"></span></span>
        </button>`;
    }).join("");
    select(nights[Math.min(date,count)-1],focus);
  }

  function changeMonth(delta:number) {
    const current = new Date(dateKey.format(selected.evening));
    render(current.getUTCFullYear(),current.getUTCMonth()+delta,current.getUTCDate());
  }
  prev.onclick = ()=>changeMonth(-1);
  next.onclick = ()=>changeMonth(1);
  get("planBest").onclick = ()=>select(best,true);
  days.onclick = e=>{
    const day = (e.target as Element).closest<HTMLButtonElement>("[data-plan-day]")?.dataset.planDay;
    if (day) select(nights[Number(day)-1]);
  };
  days.onkeydown = e=>{
    const delta:Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
    if (!delta[e.key]) return;
    e.preventDefault();
    const next = new Date(Date.parse(dateKey.format(selected.evening))+delta[e.key]*day);
    if (month.format(selected.evening)===month.format(next.getTime()+day/2)) select(nights[next.getUTCDate()-1],true);
    else render(next.getUTCFullYear(),next.getUTCMonth(),next.getUTCDate(),true);
  };
  slider.oninput = moveTime;

  place.onchange = () => {
    city = place.value as City;
    open(new Date(selected.evening));
  };

  function open(date:Date) {
    // Weekend picks are relative to today, independent of the selected month.
    const today=Date.parse(dateKey.format(new Date()));
    let friday=today+(5-new Date(today).getUTCDay()+7)%7*day;
    if(today===friday && Date.now()>=forecast(today,city).dusk)friday+=7*day;
    const weekends=Array.from({length:8},(_,i)=>friday+(Math.floor(i/2)*7+i%2)*day)
      .filter(d=>d<=Date.UTC(2099,11,31) && d>=Date.UTC(1970,0,1));
    const weekend=get("planWeekend");
    weekend.hidden=!weekends.length;
    if(weekends.length) {
      const winner=weekends.map(d=>forecast(d,city)).reduce((a,b)=>b.minutes>a.minutes?b:a);
      weekend.innerHTML=`${icon("calendar")} Weekend pick · ${weekday.format(winner.evening)} ${icon("arrow")}`;
      weekend.onclick=()=>{
        const pick=new Date(dateKey.format(winner.evening));
        render(pick.getUTCFullYear(),pick.getUTCMonth(),pick.getUTCDate(),true);
      };
    }
    const key = Date.parse(dateKey.format(date));
    const evening = new Date(Math.max(Date.UTC(1970,0,1),Math.min(key,Date.UTC(2099,11,31))));
    render(evening.getUTCFullYear(),evening.getUTCMonth(),evening.getUTCDate());
  }
  return { open, get city() { return city; } };
}
