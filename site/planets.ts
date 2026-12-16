import { Body, Ecliptic, HelioVector } from "astronomy-engine";
import { icon } from "./icons";
import { portrait, tilt, night, stamp } from "./planet-art";

// Equatorial diameters (km), rounded mean distances (AU) and orbital periods.
// See the NASA facts and size tables linked below each illustration.
const planets = [
  {id:Body.Mercury, km:4880, au:.39, year:"88 days", label:"Impact craters",
    text:"A year lasts just 88 Earth days here. Mercury follows the smallest orbit and moves faster around the Sun than any other planet. Try watching it lap Earth in the orbit view."},
  {id:Body.Venus, km:12104, au:.72, year:"225 days", label:"Dense clouds",
    text:"Mercury is closer to the Sun, yet Venus has the hottest surface. A thick blanket of carbon dioxide traps enough heat to melt lead."},
  {id:Body.Earth, km:12756, au:1, year:"365.25 days", label:"Cloud cover",
    text:"The tilt of Earth’s axis gives us seasons. When our hemisphere leans toward the Sun, we get longer days and sunlight hits the ground more directly."},
  {id:Body.Mars, km:6792, au:1.52, year:"687 days", label:"Iron-rich dust",
    text:"Iron in Martian rocks reacts with oxygen and forms rust. Winds lift the reddish dust high into the thin atmosphere and sometimes cover the whole planet with it."},
  {id:Body.Jupiter, km:142984, au:5.2, year:"11.9 years", label:"Cloud belts",
    text:"The widest planet also spins the fastest. A day lasts just under ten hours. Strong winds flow in opposite directions in neighbouring bands, stirring up enormous storms."},
  {id:Body.Saturn, km:120536, au:9.5, year:"29.4 years", label:"Cloud bands",
    text:"Saturn’s rings are made of countless pieces of ice and rock. A dark gap about 4,700 km wide separates the two brightest rings. It’s called the Cassini Division."},
  {id:Body.Uranus, km:51118, au:19.2, year:"84 years", label:"Methane haze",
    text:"Uranus spins almost on its side. Each pole can spend about 21 Earth years in darkness. The methane in its atmosphere absorbs red light, leaving a pale blue-green glow."},
  {id:Body.Neptune, km:49528, au:30.1, year:"165 years", label:"High clouds",
    text:"Neptune takes about 165 Earth years to circle the Sun. One orbit after its discovery in 1846, the year on Earth was already 2011."},
];
const thumb=planets.map((_,i)=>portrait(i,44,i===5?18:0));
const degrees=(value:number)=>value+"°";
const fmt=new Intl.DateTimeFormat("en-CA",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const tau=2*Math.PI;
let selected=5;
export function planetLab(root:HTMLElement) {
  root.innerHTML=`
    <div class="world-grid">
      <div class="world-chart">
        <div class="world-stage">
          <canvas id="world" role="img"></canvas>
          <div class="world-switch" role="group" aria-label="Planet view">
            <button id="portrait" aria-pressed="true">Planet</button>
            <button id="orbitMap" aria-pressed="false">Orbits</button>
          </div>
          <button id="worldLabels" aria-pressed="true">${icon("eye")} Labels</button>
          <span id="scaleHint"></span>
        </div>
        <div id="planetPick" role="group" aria-label="Pick a planet in order from the Sun"></div>
      </div>
      <section class="world-info" aria-labelledby="planetName">
        <div class="overline" id="planetType"></div>
        <div class="planet-title"><h2 id="planetName" aria-live="polite"></h2>
          <button aria-label="Previous planet" id="planetPrev">${icon("arrow")}</button>
          <button aria-label="Next planet" id="planetNext">${icon("arrow")}</button>
        </div>
        <p id="planetFact"></p>
        <dl class="world-stats">
          <div><dt>Equatorial width</dt><dd id="diameter"></dd></div>
          <div><dt>Mean distance from Sun</dt><dd id="distanceAU"></dd></div>
          <div><dt>One orbit</dt><dd id="orbitYear"></dd></div>
        </dl>
        <div class="world-tools">
          <div class="world-slider">
            <label id="worldControl" for="planetRange"></label>
            <output for="planetRange" id="planetValue"></output>
          </div>
          <div class="world-slider">
            <button id="worldPlay" aria-label="Play orbits">${icon("play")}</button>
            <input type="range" id="planetRange">
          </div>
          <p id="worldHint"></p>
        </div>
        <a class="lesson-action" href="#quizzes/planets">Take the planet quiz ${icon("arrow")}</a>
      </section>
    </div>
    <p class="diagram-note" id="planetNote"></p>`;
  const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const canvas=get("world") as HTMLCanvasElement;
  const ctx=canvas.getContext("2d")!;
  const range=get("planetRange") as HTMLInputElement;
  const labels=get("worldLabels");
  const base=new Date();base.setUTCHours(0,0,0,0);
  const angles:number[]=planets.map((_,i)=>i===5?18:0);
  let orbit=false, show=true, day=0;
  let clock:number|undefined, idle:number|undefined, frame=0;
  let texture:HTMLCanvasElement|undefined;
  let background:HTMLCanvasElement;
  let w=0,h=0;
  const buttons=planets.map(({id},i)=>{
    const button=document.createElement("button");
    const mini=document.createElement("canvas");
    mini.width=140;mini.height=90;mini.setAttribute("aria-hidden","true");
    stamp(mini.getContext("2d")!,thumb[i],i,70,45,[21,29,30,24,41,28,34,33][i]);
    button.append(mini,id);button.onclick=()=>choose(i);
    get("planetPick").append(button);
    return button;
  });
  function tag(label:string,x:number,y:number,tx:number,ty:number,side:"left"|"right") {
    const c=ctx;
    c.textAlign=side;c.font=(w<500?"11":"13")+"px Plex, monospace";
    const dir=side==="left"?1:-1;
    const end=tx+dir*(c.measureText(label).width+6);
    c.strokeStyle="#fcedcda6";c.fillStyle="#fff1cd";c.lineWidth=.9;
    c.beginPath();c.moveTo(x,y);
    if ((x-end)*dir<8) {
      // Connect above/below the label when the feature is directly over it.
      const level=ty+(y<ty?-1:1)*11;
      c.lineTo((tx+end)/2,level);c.lineTo(tx,level);
    } else {
      c.lineTo((end+x)/2,ty);c.lineTo(end,ty);
    }
    c.stroke();
    c.beginPath();c.arc(x,y,3,0,tau);c.fill();c.strokeStyle="#132234";c.stroke();
    c.fillText(label,tx,ty+4);
  }
  function drawPortrait(quick:boolean) {
    const i=selected,saturn=i===5;
    const r=saturn?Math.min(w*.207,h*.385):Math.min(w*.28,h*.368);
    const x=w*.5,y=h*.517;
    if(!texture || quick) texture=portrait(i,quick?104:Math.min(480,r*(devicePixelRatio||1)*1.5),angles[i]);
    stamp(ctx,texture,i,x,y,r);
    const a=tilt(i);
    if(saturn && angles[i]===0) {
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      ctx.fillStyle="#eed9af";ctx.fillRect(-2.26*r,0,4.52*r,1);
      ctx.restore();
    }
    if(!show) return;
    if(w>525 || !saturn) {
      tag(planets[i].label,x-.21*r,y-.53*r,w*.04,h*.265,"left");
    }
    if(saturn) {
      const k=1.98*r,point=.37,xx=k*Math.cos(point),yy=k*Math.sin(point)*Math.sin(angles[i]*tau/360);
      tag(angles[i]?"Cassini Division":"Edge-on rings",x+xx*Math.cos(a)-yy*Math.sin(a),y+xx*Math.sin(a)+yy*Math.cos(a),w*.96,h*.742,"right");
    } else {
      tag("Night side",x+.57*r,y+.4*r,w*.96,h*.78,"right");
    }
  }
  function drawOrbit() {
    const date=new Date(+base+day*86400000);
    const x=w/2,y=h*.527;
    const outer=Math.min(w*.435,h*.404);
    const c=ctx;
    const sun=c.createRadialGradient(x,y,1,x,y,21);
    sun.addColorStop(0,"#fff5b3");sun.addColorStop(.3,"#ffc052");sun.addColorStop(.31,"#ffb84260");sun.addColorStop(1,"#ff9d3300");
    c.fillStyle=sun;c.fillRect(x-21,y-21,42,42);
    planets.forEach(({id},i)=>{
      const r=outer*(i+1.4)/8.4;
      c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=i===selected?1.5:.75;
      c.strokeStyle=i===selected?"#edc489":"#92b3ca73";c.stroke();
      const pos=HelioVector(id,date);
      const a=Ecliptic(pos).elon*tau/360;
      const px=x+Math.cos(a)*r,py=y-Math.sin(a)*r;
      stamp(c,thumb[i],i,px,py,(i===selected?11:6)*(w<400?.79:1));
      if(i===selected) {
        c.beginPath();c.arc(px,py,w<400?13:17,0,tau);c.strokeStyle="#ffdc98";c.stroke();
        if(show) {
          const left=px<x;
          tag(id,px,py,left?13:w-13,py<h*.5?Math.min(h*.5,py+37):py-36,left?"left":"right");
        }
        get("worldHint").textContent=id+" is "+pos.Length().toFixed(2)+" AU from the Sun. One AU is Earth’s mean distance from the Sun.";
      }
    });
  }
  function draw(quick=false) {
    if(!background)return;
    ctx.drawImage(background,0,0,w,h);
    if (orbit) drawOrbit(); else drawPortrait(quick);
  }
  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.scale(ratio,ratio);
    background=document.createElement("canvas");
    background.width=canvas.width;background.height=canvas.height;
    const bg=background.getContext("2d")!;bg.scale(ratio,ratio);
    night(bg,w,h);
    texture=undefined;draw();
  }
  function readout() {
    const value=orbit?fmt.format(+base+day*86400000):degrees(angles[selected]);
    get("planetValue").textContent=value;
    range.setAttribute("aria-valuetext",value);
    canvas.setAttribute("aria-label",orbit?"Planet longitudes on "+value+" at midnight UTC, with "+planets[selected].id+" highlighted. Spacing compressed.":
      "Illustration of "+planets[selected].id+". "+planets[selected].label+(selected===5?" and the Cassini Division, ring opening "+value:". Rotation "+value));
  }
  function choose(i:number) {
    selected=(i+8)%8;
    const planet=planets[selected];
    buttons.forEach((button,k)=>button.setAttribute("aria-pressed",String(k===selected)));
    get("planetType").textContent="0"+(selected+1)+" / 08   ·   "+(selected<4?"Rocky planet":selected<6?"Gas giant":"Ice giant");
    get("planetName").textContent=planet.id;
    get("planetFact").textContent=planet.text;
    get("diameter").textContent=planet.km.toLocaleString("en-CA")+" km";
    get("distanceAU").textContent=planet.au+" AU";
    get("orbitYear").textContent=planet.year;
    get("worldControl").textContent=orbit?"Date · UTC":selected===5?"Ring opening":"Rotate the globe";
    get("worldHint").textContent=selected===5?"Slide toward 0° to see the rings edge-on.":"One AU is the average distance from Earth to the Sun.";
    get("worldPlay").hidden=!orbit;
    range.min=orbit?"-365":"0";range.max=orbit?"365":selected===5?"40":"360";
    range.value=String(orbit?day:angles[selected]);
    get("scaleHint").textContent=orbit?"Compressed orbits":"Illustration";
    get("planetNote").innerHTML=(orbit?"Longitudes from Astronomy Engine at 00:00 UTC, viewed from the north. Orbit spacing and planet sizes are illustrative. ":
      "Illustrated surfaces and colours. Sizes vary for clarity. Distances are in astronomical units (AU). ")+
      '<a target="_blank" rel="noopener" href="https://science.nasa.gov/'+planet.id.toLowerCase()+'/facts/">NASA · '+planet.id+' facts '+icon("arrowUpRight")+'</a>';
    texture=undefined;readout();draw();
  }
  function stop() {
    clearInterval(clock);clock=undefined;
    get("worldPlay").setAttribute("aria-label","Play orbits");
    get("worldPlay").innerHTML=icon("play");
  }
  function setView(on:boolean) {
    stop();orbit=on;
    get("portrait").setAttribute("aria-pressed",String(!on));
    get("orbitMap").setAttribute("aria-pressed",String(on));
    choose(selected);
  }
  function adjust() {
    if(orbit) day=range.valueAsNumber;
    else angles[selected]=range.valueAsNumber;
    readout();cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>draw(true));
    clearTimeout(idle);
    if(!orbit) idle=window.setTimeout(()=>{texture=undefined;draw();},145);
  }
  get("portrait").onclick=()=>setView(false);
  get("orbitMap").onclick=()=>setView(true);
  get("planetPrev").onclick=()=>choose(selected-1);
  get("planetNext").onclick=()=>choose(selected+1);
  labels.onclick=()=>{show=!show;labels.setAttribute("aria-pressed",String(show));draw();};
  range.oninput=()=>{stop();adjust();};
  get("worldPlay").onclick=()=>{
    if(clock!==undefined) {stop();return;}
    get("worldPlay").innerHTML=icon("pause");
    get("worldPlay").setAttribute("aria-label","Pause orbits");
    if(day===365)day=-366;
    clock=window.setInterval(()=>{
      range.value=String(++day);adjust();
      if(day>=365)stop();
    },70);
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  document.addEventListener("visibilitychange",stop);
  choose(selected);
  return ()=>{stop();clearTimeout(idle);cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener("visibilitychange",stop);};
}
