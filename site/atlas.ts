import { setupQuiz } from "./quiz";
import { setupNotebook } from "./notebook";
import { setupJupiter } from "./jupiter";
import { setupPlanner } from "./planner";
import { setupTrails } from "./trails";
import { setupFinder } from "./finder";
import { calculate, direction, drawSky, lightMatch, type City, type Sky, type Target } from "./sky";
import { icon } from "./icons";
import { printSky } from "./print";

type EventDate = {key:string; start:string; title:string};
const zone = "America/Toronto";
const fmt = (options:Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", {timeZone:zone,...options});
const dateKey = new Intl.DateTimeFormat("sv-SE",{timeZone:zone});
const hours = fmt({hourCycle:"h23", hour:"numeric"});
const clock = fmt({hour:"numeric",minute:"2-digit",timeZoneName:"short"});
const calendar = fmt({weekday:"short",month:"short",day:"numeric",year:"numeric"});
const minute = 60000;
const get = (id:string) => document.getElementById(id)!;
const input = (id:string) => get(id) as HTMLInputElement;
const set = (id:string,str:string) => {get(id).textContent = str;};
const offsetDate = (date:string,days:number) => new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);

// Noon is unambiguous even on DST boundaries. Work in elapsed minutes after noon.
function noon(date:string) {
  const utc = Date.parse(date+"T12:00:00Z");
  return utc + (12 - Number(hours.format(utc))) * 60 * minute;
}
const scenes:Record<string,string> = {
  transit:"Jupiter", "cold-moon":"Moon", eclipse:"Moon", jupiter:"Jupiter", saturn:"Saturn",
  mars:"Mars", crescent:"Moon", "eta-aquariids":"eta-aquariids", ursids:"ursids",
  quadrantids:"quadrantids", perseids:"perseids",
};
function observedYear(date:Date) {
  const yr = date.getUTCFullYear();
  return yr+(date.getTime()-Date.UTC(yr,0,1))/(Date.UTC(yr+1,0,1)-Date.UTC(yr,0,1));
}
function yearLabel(year:number) {
  return year < 1 ? (1-year)+" BCE" : String(year);
}

export function setupAtlas(events:EventDate[], replayTime:()=>Date, show:(name:string)=>void) {
  const chart = get("skyChart") as HTMLCanvasElement;
  const range = input("nightRange");
  const datePicker = input("nightDate");
  const year = input("lightYear");
  const scene = get("scene") as HTMLSelectElement;
  const cityButtons = document.querySelectorAll<HTMLButtonElement>("[data-city]");
  const timeControls = [{key:"tonight", title:"Tonight"}, {key:"replay",title:"Selected replay hour"}, ...events, {key:"custom",title:"Custom date"}];
  for (const entry of timeControls) scene.add(new Option(entry.title,entry.key));

  let city:City = "Ottawa";
  let timer:number|undefined;
  let date:Date;
  let sky:Sky;
  let selected:Target;
  let nightStart:number;
  let active = false;
  let requestYear:number|undefined;
  let lastScene = "tonight";
  let spotlight = false;
  let printLine = "";
  let showLines = true;
  let showLabels = true;
  let highlight="";
  const quiz=setupQuiz(get("skyQuiz"),(star,name)=>{
    showLines=true;
    get("lines").setAttribute("aria-pressed","true");
    spotlight=true;
    focus(star,undefined,name);
    chart.scrollIntoView({block:"center"});
  });

  function stop() {
    if(timer!==undefined) {
      get("skyQuiz").removeAttribute("inert");
      quiz(sky,city);
    }
    window.clearInterval(timer);
    timer = undefined;
    get("spin").innerHTML=icon("play");
    get("spin").setAttribute("aria-label","Play sky time lapse");
  }

  function paint() {
    const ctx=chart.getContext("2d")!;
    const size = chart.width;
    ctx.clearRect(0,0,size,size);
    ctx.save();
    ctx.translate(size/2,size/2);
    ctx.scale(size/700,size/700);
    drawSky(ctx,sky,selected,showLines,showLabels,chart.clientWidth<425,highlight);
    ctx.restore();
  }

  function focus(target:Target, requested?:number, pattern="") {
    highlight=pattern;
    selected = target;
    requestYear = requested;
    const {alt,az,name,distance,type,id} = target;
    const bearing = Math.round(Math.abs(alt))+"° "+(alt<0 ? "below" : "above")+" horizon · "+direction(az)+" "+(Math.round(az)%360)+"°";
    set("target",name); set("bearing",bearing);
    get("target").dataset.object=id;
    get("target").dataset.alt=alt.toFixed(2);
    get("target").dataset.az=az.toFixed(2);
    get("atlas").style.setProperty("--star",target.color);
    let story:string;
    let detail = bearing;
    printLine = "The sky above " + city;
    if (type==="radiant") story="Meteor trails appear to fan out from here. Look across a wide patch of sky to catch the longest streaks.";
    else if (type==="body") {
      if (id==="Moon") story=`${Math.round((1-Math.cos(sky.phase*Math.PI/180))*50)}% illuminated by the Sun. The chart marks the Moon’s position without modelling eclipse shading.`;
      else if (id==="Sun") story="The Sun is above the horizon. The map still plots stars that daylight hides.";
      else story="This is a planet. Its position changes against the background stars from one night to the next.";
    } else if (distance) {
      const year = yearLabel(Math.floor(observedYear(date) - distance));
      if (alt>=0) {
        detail = distance.toLocaleString("en-US")+" light-years · c. "+year;
        if (requested) printLine = "Light from "+name+" · c. "+year;
      }
      const match = requested ? `Closest match to ${requested} at the time of your search. ` : "";
      story=`${match}At roughly ${distance.toLocaleString("en-US")} light-years away, its light set out around ${year}.`;
    } else story="This star has no usable distance estimate in our catalogue.";
    get("trackOpen").hidden = id==="Sun";
    set("story",story);
    const [topic,lesson]=type==="star"?["stars","Compare star brightness"]:
      type==="radiant"?["meteors","Trace a meteor shower"]:id==="Moon"?["moon","Explore Moon phases"]:
      id==="Sun"?["auroras","How auroras form"]:["planets","Explore the planets"];
    const related=get("atlasLesson") as HTMLAnchorElement;
    related.href="#learn/"+topic;
    related.querySelector("span")!.textContent=lesson;
    set("mapTip",pattern ? pattern+" · "+name : spotlight ? name + " · " + detail : "Tap a star to explore · Centre is overhead");
    const report = name+". "+bearing+". "+story;
    if (!timer) set("skyStatus",report);
    chart.setAttribute("aria-label",`Sky over ${city}, ${calendar.format(date)} at ${clock.format(date)}. ${report}`);
    paint();
  }

  function draw(id?:string) {
    date = new Date(nightStart + range.valueAsNumber * minute);
    sky = calculate(date,city,scene.value);
    if(timer===undefined)quiz(sky,city);
    set("localHour",clock.format(date));
    set("nightStamp",calendar.format(date));
    range.setAttribute("aria-valuetext",calendar.format(date)+" "+clock.format(date));
    year.max=String(Math.floor(observedYear(date)));
    set("sunState",sky.solar>0?"Daylight":sky.solar>-18?"Twilight":"Night");
    const visible = sky.points.find(p=>p.alt>20 && p.distance && p.type==="star")!;
    const target = sky.points.find(p => p.id === id);
    focus(target || visible, target ? requestYear : undefined);
  }

  function choose(key:string, exact?:Date, target?:string) {
    stop();
    const event = events.find(e=>e.key===key);
    scene.value = event || ["custom","tonight","replay"].includes(key) ? key : "tonight";
    lastScene = scene.value;
    spotlight = !!event || !!target;
    const evening = scene.value==="custom" && datePicker.value ? datePicker.value : dateKey.format(new Date());
    let moment = noon(evening)+600*minute;
    if (key==="replay") moment = replayTime().getTime();
    if (event) moment=Date.parse(event.start)+(event.key==="eclipse"?12:60)*minute;
    if(exact) moment = exact.getTime();
    const day = dateKey.format(moment);
    const observingDate=Number(hours.format(moment))<12?offsetDate(day,-1):day;
    datePicker.value=observingDate>datePicker.max?datePicker.max:observingDate;
    nightStart = noon(datePicker.value);
    range.max=String((noon(offsetDate(datePicker.value,1))-nightStart)/minute);
    range.value=String(Math.round((moment-nightStart)/minute));
    get("midnight").style.left=100*720/Number(range.max)+"%";
    requestYear=undefined;
    if (Number(year.value)>new Date(moment).getUTCFullYear()) year.value=String(new Date(moment).getUTCFullYear()-25);
    draw(target ?? scenes[key]);
    if(key==="transit" && !exact) {
      get("joveOpen").click();
      get("joveDemo").click();
    }
  }

  function pickDate() {
    if (datePicker.value && datePicker.validity.valid) choose("custom");
  }
  datePicker.onchange=pickDate;
  scene.onchange=()=>{
    if (scene.value==="custom") {
      // Cancelling the native picker should leave the previous scene in place.
      scene.value = lastScene;
      datePicker.focus();
      if (datePicker.showPicker && navigator.userActivation?.isActive) {
        try { datePicker.showPicker(); } catch { /* The Date control remains available. */ }
      }
    } else choose(scene.value);
  };
  for (const b of cityButtons) b.onclick=()=>{
    city=b.dataset.city as City;
    for(const other of cityButtons) other.setAttribute("aria-pressed",String(other===b));
    requestYear=undefined; draw(selected.id);
  };
  range.oninput=()=>{stop(); draw(selected.id);};
  get("spin").onclick=()=>{
    if(timer!==undefined) {stop(); return;}
    get("spin").innerHTML=icon("pause");
    get("spin").setAttribute("aria-label","Pause sky time lapse");
    if(range.value===range.max) range.value="0";
    get("skyQuiz").setAttribute("inert","");
    timer=window.setInterval(()=>{
      range.valueAsNumber=Math.min(Number(range.max),range.valueAsNumber+4);
      if(range.value===range.max) stop();
      draw(selected.id);
    },85);
  };

  chart.onclick=e=>{
    const rect = chart.getBoundingClientRect();
    const x=(e.clientX-rect.left)*700/rect.width-350;
    const y=(e.clientY-rect.top)*700/rect.height-350;
    let found:Target|undefined;
    let near=18*700/rect.width;
    for (const p of sky.points) {
      if (p.alt<0) continue;
      const delta = Math.hypot(x-p.x,y-p.y);
      if(delta<near){found=p; near=delta;}
    }
    if(found) {stop(); spotlight=true; focus(found);}
  };
  get("another").onclick=()=>{
    stop();
    spotlight=true;
    const bright = sky.points.filter(p=>p.alt>8 && p.type==="star" && p.mag<2.5 && p.distance);
    focus(bright[(bright.indexOf(selected)+1)%bright.length]);
  };
  get("lightForm").onsubmit = e=>{
    e.preventDefault();
    stop();
    // Match the middle of the requested calendar year. For a departure
    // partway through a year, its label is the year containing that instant.
    const match=lightMatch(sky.points,observedYear(date)-(year.valueAsNumber+0.5));
    if (match) {
      spotlight=true;
      focus(match, year.valueAsNumber);
      const rect = chart.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > innerHeight) {
        year.blur();
        chart.scrollIntoView({block:"center"});
      }
    }
  };
  get("lines").onclick=()=>{showLines=!showLines; get("lines").setAttribute("aria-pressed",String(showLines)); paint();};
  get("names").onclick=()=>{showLabels=!showLabels; get("names").setAttribute("aria-pressed",String(showLabels)); paint();};
  get("red").onclick=()=>{
    const on = document.body.classList.toggle("red-light");
    get("red").setAttribute("aria-pressed",String(on));
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content=on?"#090202":"#f6f1e6";
  };
  get("skyHelp").onclick=()=>{stop(); show("aboutMap");};
  function preview() {
    const canvas = get("proof") as HTMLCanvasElement;
    const stamp = calendar.format(date)+"  ·  "+clock.format(date);
    input("dedication").placeholder=printLine;
    printSky(canvas,sky,selected,city,stamp,input("dedication").value.trim() || printLine,showLines,showLabels);
    const link = get("savePrint") as HTMLAnchorElement;
    link.download="Polarlichter-"+city+"-"+dateKey.format(date)+".png";
    link.onclick=()=>{link.href=canvas.toDataURL("image/png");};
    link.href="#";
  }
  get("makePrint").onclick=()=>{
    stop(); preview(); show("printDialog");
  };
  document.querySelector<HTMLButtonElement>(".print-again")!.onclick=()=>get("makePrint").click();
  input("dedication").oninput=preview;
  document.addEventListener("visibilitychange",()=>{if(document.hidden) stop();});
  new ResizeObserver(()=>{if(active && sky) paint();}).observe(chart);
  document.fonts.ready.then(()=>{ if(active && sky) paint(); });

  // The tools operate on a snapshot. Only an explicit jump changes the atlas.
  function jump(moment:Date, target?:string) {
    document.querySelector<HTMLDialogElement>("dialog[open]")?.close();
    choose("custom",moment,target);
    if (!active) location.hash = "#atlas";
    else chart.scrollIntoView({block:"center"});
  }
  const notes=setupNotebook(entry=>{
    (get("notesDialog") as HTMLDialogElement).close();
    city=entry.city;
    for(const b of cityButtons) b.setAttribute("aria-pressed",String(b.dataset.city===city));
    const key=events.some(e=>e.key===entry.scene)?entry.scene:"custom";
    choose(key,new Date(entry.time),entry.target);
    chart.scrollIntoView({block:"center"});
  });
  get("notesOpen").onclick=()=>{
    stop();notes(date,city,selected,scene.value);show("notesDialog");
  };
  const planner=setupPlanner(get("planner"), moment=>jump(moment));
  const telescope=setupJupiter(get("jupiter"),moment=>jump(moment,"Jupiter"));
  const trails=setupTrails(get("trails"));
  const finder=setupFinder(get("finder"),(moment,id)=>{
    (get("findDialog") as HTMLDialogElement).close();
    range.value=String((+moment-nightStart)/minute);
    spotlight=true;
    requestYear=undefined;
    draw(id);
    chart.scrollIntoView({block:"center"});
  });
  get("planOpen").onclick=get("guidePlan").onclick=()=>{
    stop(); show("planDialog");
    // Opening from the calendar uses today's Eastern date, even before noon.
    const start = active ? new Date(nightStart) : new Date(noon(dateKey.format(new Date())));
    planner(start,city);
  };
  get("joveOpen").onclick=()=>{stop();show("joveDialog");telescope(date,city);};
  get("trailsOpen").onclick=()=>{stop();show("trailsDialog");trails(date,city);};
  for (const id of ["findOpen","trackOpen"]) get(id).onclick=()=>{
    stop();show("findDialog");
    finder(sky,selected,city,nightStart,Number(range.max),range.valueAsNumber,id==="trackOpen");
  };

  return (key:string|null) => {
    stop();
    active=key!==null;
    if (key===null) {
      document.body.classList.remove("red-light");
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content="#f6f1e6";
      get("red").setAttribute("aria-pressed","false");
    } else if (key.startsWith("star/")) {
      choose("tonight",undefined,key.slice(5));
    } else if(key || !sky) choose(key || "tonight");
    else paint();
  };
}
