import { Body, HelioState, HelioVector, Illumination, KM_PER_AU, PlanetOrbitalPeriod, RotateVector, Rotation_EQJ_ECL } from "astronomy-engine";
import { icon } from "./icons";
import { portrait, tilt, night, stamp } from "./planet-art";

// Equatorial diameters (km), rounded mean distances (AU) and orbital periods.
// See the NASA facts and size tables linked below each illustration.
const planets = [
  {id:Body.Mercury, km:4880, au:.39, year:"88 days", label:"Impact craters",
    text:"Mercury’s eccentric orbit makes its speed vary sharply. In Orbits, compare the speed near perihelion with the speed at its greatest distance from the Sun."},
  {id:Body.Venus, km:12104, au:.72, year:"225 days", label:"Dense clouds",
    text:"Venus rotates in the opposite direction to its orbital motion. Its slow retrograde spin makes a solar day shorter than one rotation relative to the stars."},
  {id:Body.Earth, km:12756, au:1, year:"365.25 days", label:"Cloud cover",
    text:"Earth sweeps out equal orbital areas in equal times. Its higher speed near perihelion helps explain why the Northern Hemisphere’s winter is shorter than its summer."},
  {id:Body.Mars, km:6792, au:1.52, year:"687 days", label:"Iron-rich dust",
    text:"Mars takes nearly two Earth years to orbit the Sun. Near opposition, Earth overtakes Mars and its apparent motion against the background stars reverses."},
  {id:Body.Jupiter, km:142984, au:5.2, year:"11.9 years", label:"Cloud belts",
    text:"Jupiter’s visible bands trace alternating eastward and westward jets. Tracking a cloud gives a rotation period that depends on latitude."},
  {id:Body.Saturn, km:120536, au:9.5, year:"29.4 years", label:"Cloud bands",
    text:"A circular ring projects to an ellipse. Its axis ratio gives the opening angle. The same ellipse appears from either side of the ring plane."},
  {id:Body.Uranus, km:51118, au:19.2, year:"84 years", label:"Methane haze",
    text:"The rotation axis of Uranus lies nearly in its orbital plane. Near solstice, one pole points roughly toward the Sun while the opposite pole remains in darkness."},
  {id:Body.Neptune, km:49528, au:30.1, year:"165 years", label:"High clouds",
    text:"Neptune’s slow orbital motion reflects the weak solar acceleration at 30 AU. Compare its speed with Earth’s in the orbit view."},
];
const thumb=planets.map((_,i)=>portrait(i,44,i===5?18:0));
// Radius on screen is proportional to projected heliocentric distance^0.4.
const rotation=Rotation_EQJ_ECL();
function position(id:Body,date:Date) {
  const {x,y}=RotateVector(rotation,HelioVector(id,date));
  const scale=Math.hypot(x,y)**(-.6)/31**.4;
  return {x:x*scale,y:-y*scale};
}
function orbitPath(id:Body,date:Date) {
  const period=PlanetOrbitalPeriod(id);
  return Array.from({length:181},(_,k)=>position(id,new Date(+date+(k-90)*period*86400000/180)));
}
const degrees=(value:number)=>value+"°";
const fmt=new Intl.DateTimeFormat("en-CA",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const tau=2*Math.PI;
export function planetLab(root:HTMLElement) {
  let selected=5;
  root.innerHTML=`
    <div class="world-grid">
      <div class="world-chart">
        <div class="world-stage">
          <canvas id="world" role="img"></canvas>
          <div class="world-switch" role="group" aria-label="Planet view">
            <button id="portrait" aria-pressed="true">Planet</button>
            <button id="orbitMap" aria-pressed="false">Orbits</button>
          </div>
          <button id="worldLabels" aria-pressed="false">${icon("eye")} Labels</button>
          <span id="scaleHint"></span>
        </div>
        <div id="planetPick" role="group" aria-label="Pick a planet in order from the Sun"></div>
      </div>
      <section class="world-info" aria-labelledby="planetName">
        <div class="planet-title"><h2 id="planetName" aria-live="polite"></h2>
          <button aria-label="Previous planet" id="planetPrev">${icon("arrow")}</button>
          <button aria-label="Next planet" id="planetNext">${icon("arrow")}</button>
        </div>
        <p id="planetFact"></p>
        <div class="world-tools">
          <div class="world-slider">
            <label id="worldControl" for="planetRange"></label>
            <output for="planetRange" id="planetValue"></output>
          </div>
          <div class="world-slider">
            <button id="worldPlay" aria-label="Play orbits">${icon("play")}</button>
            <input type="range" id="planetRange">
          </div>
          <div class="world-slider">
            <p id="worldHint"></p>
            <button id="useDate">Today</button>
          </div>
        </div>
        <details class="planet-parameters">
          <summary>Parameters &amp; assumptions</summary>
          <dl class="world-stats">
            <div><dt>Equatorial diameter</dt><dd id="diameter"></dd></div>
            <div><dt>Mean distance from Sun</dt><dd id="distanceAU"></dd></div>
            <div><dt>Orbital period</dt><dd id="orbitYear"></dd></div>
          </dl>
          <p class="diagram-note" id="planetNote"></p>
        </details>
      </section>
    </div>`;
  const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const canvas=get("world") as HTMLCanvasElement;
  const ctx=canvas.getContext("2d")!;
  const range=get("planetRange") as HTMLInputElement;
  const labels=get("worldLabels");
  const base=new Date();base.setUTCHours(0,0,0,0);
  const angles:number[]=planets.map((_,i)=>i===5?18:0);
  let orbit=false, show=false, day=0;
  let tracks:ReturnType<typeof orbitPath>[]|undefined;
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
  // Two projected radii on the outer A ring, visible with Labels enabled.
  function ringAxes(x:number,y:number,r:number,angle:number,sine:number) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.font="italic 16px Georgia, serif";ctx.textAlign="center";
    ctx.fillStyle="#fff";ctx.strokeStyle="#080b10";ctx.lineWidth=3;
    for(const [radius,letter] of [[r,"a"],[r*sine,"b"]] as const) {
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-radius,0);
      ctx.moveTo(-radius,-4);ctx.lineTo(-radius,4);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle="#e5f3ff";ctx.lineWidth=1.4;ctx.stroke();
      ctx.restore();
      const lx=-Math.max(radius*.58,14);
      ctx.strokeText(letter,lx,-7);ctx.fillText(letter,lx,-7);
      ctx.rotate(Math.PI/2);
    }
    ctx.restore();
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
      const sine=Math.sin(angles[i]*tau/360);
      ringAxes(x,y,2.268*r,a,sine);
      const k=1.98*r,point=.37,xx=k*Math.cos(point),yy=k*Math.sin(point)*sine;
      tag(angles[i]?"Cassini Division":"Edge-on rings",x+xx*Math.cos(a)-yy*Math.sin(a),y+xx*Math.sin(a)+yy*Math.cos(a),w*.96,h*.742,"right");
    } else {
      tag("Night side",x+.57*r,y+.4*r,w*.96,h*.78,"right");
    }
  }
  function drawOrbit() {
    const date=new Date(+base+day*86400000);
    const x=w/2,y=h*.525;
    const paths=tracks??=planets.map(({id})=>orbitPath(id,base));
    const outer=Math.min(w*.435,h*.404);
    const c=ctx;
    const sun=c.createRadialGradient(x,y,1,x,y,21);
    sun.addColorStop(0,"#fff5b3");sun.addColorStop(.3,"#ffc052");sun.addColorStop(.31,"#ffb84260");sun.addColorStop(1,"#ff9d3300");
    c.fillStyle=sun;c.fillRect(x-21,y-21,42,42);
    planets.forEach(({id},i)=>{
      c.beginPath();
      for(const point of paths[i]) c.lineTo(x+point.x*outer,y+point.y*outer);
      c.lineWidth=i===selected?1.5:.75;
      c.strokeStyle=i===selected?"#edc489":"#92b3ca73";c.stroke();
      const pos=position(id,date);
      const px=x+outer*pos.x,py=y+outer*pos.y;
      stamp(c,thumb[i],i,px,py,(i===selected?11:6)*(w<400?.79:1));
      if(i===selected) {
        c.beginPath();c.arc(px,py,w<400?13:17,0,tau);c.strokeStyle="#ffdc98";c.stroke();
        if(show) {
          const left=px<x;
          tag(id,px,py,left?13:w-13,py<h*.5?Math.min(h*.5,py+37):py-36,left?"left":"right");
        }
        const state=HelioState(id,date);
        const distance=Math.hypot(state.x,state.y,state.z);
        const speed=Math.hypot(state.vx,state.vy,state.vz)*KM_PER_AU/86400;
        get("worldHint").dataset.au=String(distance);
        get("worldHint").textContent=distance.toFixed(3)+" AU · "+speed.toFixed(2)+" km/s";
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
    const percent=100*(range.valueAsNumber-Number(range.min))/(Number(range.max)-Number(range.min));
    range.style.setProperty("--level",percent+"%");
    let hint="";
    if(!orbit && selected===5){
      const ratio=Math.sin(angles[selected]*tau/360);
      hint="b/a = sin |B| = "+ratio.toFixed(3);
    } else if(!orbit) hint="Illustrative rotation";
    if(!orbit)get("worldHint").textContent=hint;
    range.setAttribute("aria-valuetext",value+(hint?", "+hint:""));
    canvas.setAttribute("aria-label",orbit?"Planet longitudes on "+value+" at midnight UTC, with "+planets[selected].id+" highlighted. Spacing compressed.":
      "Illustration of "+planets[selected].id+". "+planets[selected].label+(selected===5?" and the Cassini Division, ring opening "+value:". Rotation "+value));
  }
  function choose(i:number) {
    selected=(i+8)%8;
    const planet=planets[selected];
    buttons.forEach((button,k)=>button.setAttribute("aria-pressed",String(k===selected)));
    get("planetName").textContent=planet.id;
    get("planetFact").textContent=orbit?
      "Heliocentric distance and speed at midnight UTC. The orbit paths use a compressed radial scale. Planet markers are enlarged.":planet.text;
    get("diameter").textContent=planet.km.toLocaleString("en-CA")+" km";
    get("distanceAU").textContent=planet.au+" AU";
    get("orbitYear").textContent=planet.year;
    get("worldControl").textContent=orbit?"Date · UTC":selected===5?"Ring opening |B|":"Globe rotation";
    get("worldPlay").hidden=!orbit;
    get("useDate").hidden=!orbit && selected!==5;
    get("useDate").setAttribute("aria-label",orbit?"Reset to today at 00:00 UTC":"Use today’s ring opening from Earth at 00:00 UTC");
    range.min=orbit?"-365":"0";range.max=orbit?"365":selected===5?"28":"360";
    range.step=(!orbit && selected===5)?"0.1":"1";
    range.value=String(orbit?day:angles[selected]);
    get("scaleHint").textContent=orbit?"Compressed scale":"Illustration";
    get("planetNote").innerHTML=(orbit?"Astronomy Engine positions projected onto the J2000 ecliptic. Display radius scales as projected distance to the power 0.4. Tracks sample one orbital period centred on today. Speeds are three-dimensional. ":
      (selected===5?"Labels show the semimajor axis a and semiminor axis b. For a thin ring, the projected area fraction is b/a. This geometric model omits optical depth and occultation in that ratio. Today uses the absolute geocentric tilt at 00:00 UTC, rounded to 0.1°. ":"")+
      "Orientation, surface features and lighting are illustrative. ")+
      '<a target="_blank" rel="noopener" href="https://science.nasa.gov/'+planet.id.toLowerCase()+'/facts/">NASA · '+planet.id+' ↗</a>';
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
  get("useDate").onclick=()=>{
    stop();
    const today=new Date();today.setUTCHours(0,0,0,0);
    if(+base!==+today){base.setTime(+today);tracks=undefined;}
    range.value=orbit?"0":Math.abs(Illumination(Body.Saturn,base).ring_tilt!).toFixed(1);
    adjust();
  };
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
