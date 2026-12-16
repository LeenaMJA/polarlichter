// A Sun-relative orbit. At new Moon the Sun is to the left in the plan view.
// The period is the mean time from one new Moon to the next.
import { icon } from "./icons";
import { Body, Illumination, MoonPhase, NextMoonQuarter, SearchMoonPhase, SearchMoonQuarter } from "astronomy-engine";

const cycle = 2953; // hundredths of a day
const tau = Math.PI * 2;
const phases = [
  ["New Moon", "At conjunction the ecliptic longitudes coincide. A solar eclipse also requires the Moon to be near a node, where its orbit crosses the ecliptic."],
  ["Waxing crescent", "Near conjunction the lit fraction grows as D²/4 for D in radians. Doubling a small angle nearly quadruples the illuminated area."],
  ["First quarter", "At D = 90° the terminator projects onto a diameter. The lit fraction grows fastest here, by about 10.6 percentage points per day."],
  ["Waxing gibbous", "At D = 135° the lit fraction is 0.854. Its growth slows toward opposition because the terminator approaches the limb in projection."],
  ["Full Moon", "At opposition the lit fraction reaches a maximum. Even 10° to either side, k is still 0.992. A nearly full disk constrains the time of opposition poorly."],
  ["Waning gibbous", "At 225° the disk has the same lit fraction as at 135°. The sign of sin D reverses, so the fraction now decreases."],
  ["Last quarter", "D = 270° places the Moon 90° west of the Sun. The projected terminator again bisects the disk, this time with the opposite half illuminated."],
  ["Waning crescent", "A 27.32-day sidereal orbit ends before the next conjunction. Earth’s motion around the Sun adds about 2.21 days to the phase cycle."],
];

function random(seed:number) {
  return () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
}

// Draw a stable, illustrative relief once. The same surface faces the viewer
// throughout the cycle. The terminator is calculated on the sphere for each day.
function lunarDisk() {
  const n = 480, r = n/2;
  const canvas = document.createElement("canvas");
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext("2d")!;
  const image=ctx.createImageData(n,n);
  const albedo=new Float32Array(n*n), depth=new Float32Array(n*n), slope=new Float32Array(n*n);
  const rand=random(174);
  // Overlapping noise at several scales roughens the edges of the dark plains.
  const noise=new Float32Array(n*n);
  for (let step=64;step>=1;step/=2) {
    const side=Math.ceil(n/step)+1;
    const grid=Float32Array.from({length:side*side},()=>rand()-.5);
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      const k=Math.floor(y/step)*side+Math.floor(x/step);
      const u=x%step/step,v=y%step/step;
      noise[y*n+x]+=(grid[k]*(1-u)+grid[k+1]*u)*(1-v)+(grid[k+side]*(1-u)+grid[k+side+1]*u)*v;
    }
  }
  const plains=[
    [-.24,-.51,.315,.25],[-.62,-.22,.19,.34],[-.77,.08,.12,.28],
    [-.4,.25,.19,.14],[-.08,.34,.14,.115],[.2,-.36,.175,.155],
    [.45,-.13,.21,.16],[.69,.10,.136,.16],[.51,.21,.106,.09],[.74,-.29,.1,.13]
  ];
  for (let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i=y*n+x,u=(x+.5-r)/r,v=(y+.5-r)/r;
    if(u*u+v*v>=1) continue;
    depth[i]=Math.sqrt(1-u*u-v*v);
    let plain=0;
    for(const [cx,cy,w,h] of plains) {
      const d=((u-cx)/w)**2+((v-cy)/h)**2;
      plain=Math.max(plain,Math.min(1,2.1-1.86*d+noise[i]*.75));
    }
    albedo[i]=209-73*plain+noise[i]*20+rand()*27;
    slope[i]=.044*noise[i]+(rand()-.5)*.09;
  }
  // Impact bowls with raised rims and a few bright fans of ejecta.
  for(let j=0;j<3400;j++) {
    const [cx,cy,size] = [[-.14,.68,6],[-.33,-.16,6],[-.73,-.45,4]][j]
      ?? [rand()*2-1,rand()*2-1,.65+rand()**6*6.5];
    const a=(1+cx)*r,b=(1+cy)*r;
    if(cx*cx+cy*cy>.99) continue;
    const end=j<3?size*19:size*1.4;
    const rays=Array.from({length:28},()=>rand());
    for(let y=Math.max(0,Math.floor(b-end));y<Math.min(n,b+end);y++) {
      for(let x=Math.max(0,Math.floor(a-end));x<Math.min(n,a+end);x++) {
        const i=y*n+x;
        const dx=(x-a)/size,dy=(y-b)/size,d=Math.sqrt(dx*dx+dy*dy);
        if(d<1.4) {
          slope[i]+=dx*.24*(d<=.9?1:-.7);
          albedo[i]+=d>.8 && d<=1.15 ? 34 : -11;
        }
        if(j<3) {
          const turn=(Math.atan2(dx,dy)/tau+1)*rays.length;
          const spread=Math.abs(turn%1-rays[Math.floor(turn)%rays.length]);
          albedo[i]+=(spread<.065?52:13)*(1-d/19);
        }
      }
    }
  }
  return (angle:number)=>{
    const sx=Math.sin(angle),sz=-Math.cos(angle);
    for(let i=0;i<depth.length;i++) {
      if(!depth[i]) continue;
      const x=(i%n+.5-r)/r;
      const cosine=x*sx+depth[i]*sz;
      const light=Math.max(0,cosine+slope[i]*sx);
      const value=albedo[i]*Math.min(1,light*16)*(.34+.64*Math.sqrt(light));
      const shadow=albedo[i]*.092;
      image.data[4*i]=value+shadow;
      image.data[4*i+1]=value*.953+shadow+5;
      image.data[4*i+2]=value*.847+shadow+15;
      image.data[4*i+3]=255;
    }
    ctx.putImageData(image,0,0);
    return canvas;
  };
}

const css=`
.moonlab-figure{margin:0;container-type:inline-size;position:relative}
.moonlab-figure canvas{width:100%;background:#0c1928}
.moonlab-drag{position:absolute;touch-action:none;border-radius:50%}
.red-light .moonlab-figure canvas{filter:url(#redFilter)}
.moonlab-controls{display:flex;align-items:center;gap:15px;padding:13px 0 10px}
.moonlab-controls .moonlab-play{width:38px;height:38px;flex:none;background:var(--ink);color:var(--paper);border-radius:50%}
.moonlab-controls .moonlab-play:hover{background:var(--rust);color:var(--paper)}
.moonlab-now{min-height:38px;min-width:40px;color:var(--rust);font-size:14px;text-decoration:underline;text-underline-offset:4px}
.moonlab-controls output,.moonlab-controls span,.moonlab-light{font:13px var(--mono)}
.moonlab-controls output{min-width:9ch}
.moonlab-controls span{color:var(--soft)}
.moonlab-controls .moonlab-range{flex:1;min-width:0;width:100%;height:32px;accent-color:var(--rust);margin:0;background:transparent}
.moonlab-stops{display:grid;grid-template-columns:repeat(8,1fr);border-top:1px solid var(--thin);border-bottom:1px solid var(--thin)}
.moonlab-stops button{flex-direction:column;justify-content:flex-start;padding:12px 3px;gap:8px;white-space:normal;font:500 14px/1.22 "DM Sans",sans-serif;color:var(--ink)}
.moonlab-stops button[aria-pressed=true]{color:var(--rust);box-shadow:inset 0 3px currentColor;font-weight:680}
.moonlab-stops svg{flex:none;width:24px;height:24px}
.moonlab-readout{display:grid;grid-template-columns:minmax(215px,30%) 1fr;gap:18px;padding:20px 0 10px}
.moonlab-phase{display:block;font:500 23px/1.18 var(--serif);letter-spacing:-.025em}
.moonlab-light{color:var(--rust)}
.moonlab-geometry{font:13px/1.65 var(--mono);color:var(--rust)}
.moonlab-readout p{font-size:15px;max-width:62ch;line-height:1.5;margin:4px 0 0}
.moonlab-ephemeris:not(:empty){margin-bottom:10px;font-size:14px;line-height:1.55;color:var(--ink)}
.moonlab-figure figcaption{font-size:13px;color:var(--soft);line-height:1.55}
.phase-calendar summary{font-weight:500;font-size:14px;color:var(--rust);padding:6px 0}
@container(max-width:730px){
  .moonlab-stops{grid-template-columns:repeat(4,1fr)}
  .moonlab-stops button{justify-content:center;flex-direction:row;padding:10px 3px;font-size:13px}
  .moonlab-readout{display:block;padding-top:14px}
  .moonlab-phase{display:inline-block;margin-right:14px}
  .moonlab-geometry{margin-top:6px}
}
@container(max-width:520px){
  .moonlab-controls{gap:9px}
  .moonlab-controls span{display:none}
  .moonlab-stops button{flex-direction:column;justify-content:flex-start;gap:5px;font-size:12px;padding:8px 2px}
  .moonlab-stops svg{width:20px;height:20px}
  .moonlab-phase{font-size:19px}
}`;

// Clip the bright part of each phase icon with a semicircle and a half ellipse.
function glyph(i:number) {
  const dark='<circle cx="12" cy="12" r="11" fill="var(--paper)" stroke="currentColor"/>';
  const lit = i===0 ? "" : i===4 ? '<circle cx="12" cy="12" r="9.7"/>'
    : `<path d="M12 2.3 A9.7 9.7 0 0 ${i<4?1:0} 12 21.7 A${i%2?6.86:0} 9.7 0 0 ${i===3||i===7?1:0} 12 2.3"/>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${dark}${lit}</svg>`;
}

const eastern = new Intl.DateTimeFormat("en-US",{timeZone:"America/Toronto",
  hour:"numeric",minute:"2-digit",timeZoneName:"short"});
const civilDate = new Intl.DateTimeFormat("en-US",{timeZone:"America/Toronto",
  month:"short",day:"numeric",year:"numeric"});
let dates:{step:number;time:Date;name:string}[]=[];
export function upcomingPhases(now:Date) {
  if (!dates.length || dates[0].time<=now || +dates[0].time-+now>9*86400000) {
    let q=SearchMoonQuarter(now);
    dates=Array.from({length:4},()=>{
      const step=q.quarter*2;
      const item={step,time:q.time.date,name:phases[step][0]};
      q=NextMoonQuarter(q);
      return item;
    });
  }
  return dates;
}

// The dates are computed from the actual lunar orbit. The lessons they open
// show the corresponding phase in a simplified, uniformly moving model.
export function phaseDates(element:HTMLElement) {
  const upcoming=upcomingPhases(new Date());
  const first=upcoming[0].time.toISOString();
  if (element.dataset.first===first) return;
  element.dataset.first=first;
  element.innerHTML=upcoming.map(({step,time,name})=>{
    const rounded=new Date(Math.round(+time/60000)*60000);
    return `<a href="#learn/moon/${step}" class="phase-date">
      ${glyph(step)}<span><b>${name}</b>
      <time datetime="${time.toISOString()}">${civilDate.format(rounded)}<br>${eastern.format(rounded)}</time></span>
    </a>`;
  }).join("");
}

export function lunarLab(root:HTMLElement, phaseIndex?:number):()=>void {
  root.innerHTML=`<style>${css}</style>
    <figure class="moonlab-figure">
      <canvas role="img"></canvas>
      <span class="moonlab-drag" aria-hidden="true"></span>
      <div class="moonlab-controls">
        <button type="button" class="moonlab-play" aria-label="Play lunar cycle">${icon("play")}</button>
        <output aria-live="off"></output>
        <input class="moonlab-range" type="range" min="0" max="${cycle}" value="${3*cycle/8}" step="0.125" aria-label="Days since new Moon">
        <span>29.53 days</span>
        <button type="button" class="moonlab-now" aria-label="Now, compare with the lunar ephemeris">Now</button>
      </div>
      <div class="moonlab-stops" role="group" aria-label="Jump to a Moon phase">
        ${phases.map(([name],i)=>`<button aria-pressed="false">${glyph(i)}${name}</button>`).join("")}
      </div>
      <div class="moonlab-readout">
        <div><strong class="moonlab-phase" role="status"></strong><span class="moonlab-light"></span></div>
        <div>
          <div class="moonlab-geometry">Model · <span class="moonlab-angle"></span> · <span class="moonlab-fraction"></span></div>
          <p></p>
        </div>
      </div>
      <div class="moonlab-ephemeris" role="status"></div>
      <figcaption>D measures ecliptic longitude eastward from the Sun to the Moon as seen from Earth.
        The illuminated fraction k = (1 − cos D)/2 assumes coplanar orbits and parallel sunlight.
        Uniform 29.53-day model without eclipses. Scale and terrain are illustrative.</figcaption>
    </figure>
    <details class="phase-calendar">
      <summary>Next four Moon phases</summary>
      <p>Approximate geocentric phase times in Eastern time. Select a date to see the idealized geometry. The Moon may be below your horizon.</p>
      <div class="phase-list"></div>
    </details>`;
  phaseDates(root.querySelector<HTMLElement>(".phase-list")!);
  const canvas=root.querySelector("canvas")!;
  const handle=root.querySelector<HTMLElement>(".moonlab-drag")!;
  const c=canvas.getContext("2d")!;
  const range=root.querySelector("input")!;
  const output=root.querySelector("output")!;
  const play=root.querySelector<HTMLButtonElement>(".moonlab-play")!;
  const phase=root.querySelector<HTMLElement>(".moonlab-phase")!;
  const light=root.querySelector<HTMLElement>(".moonlab-light")!;
  const angleLabel=root.querySelector<HTMLElement>(".moonlab-angle")!;
  const fractionLabel=root.querySelector<HTMLElement>(".moonlab-fraction")!;
  const ephemeris=root.querySelector<HTMLElement>(".moonlab-ephemeris")!;
  const nowButton=root.querySelector<HTMLButtonElement>(".moonlab-now")!;
  const story=root.querySelector<HTMLElement>(".moonlab-readout p")!;
  const stops=root.querySelectorAll<HTMLButtonElement>(".moonlab-stops button");
  const disk=lunarDisk();
  let step=-1, playing=0, frame=0, closed=false;
  let cx=0,cy=0,r=0;
  function draw() {
    const w=canvas.clientWidth;
    if (closed || !w) return;
    const stacked=w<580, width=stacked?w:w/2;
    const height=Math.round(Math.min(400,width*.75+40));
    const h=stacked?height*2:height;
    const scale=Math.min(2,window.devicePixelRatio);
    if(canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
    }
    canvas.style.height=h+"px";
    c.setTransform(scale,0,0,scale,0,0);
    const angle=tau*range.valueAsNumber/cycle;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const rand=random(912);
    const paper="#f3e6c9", gold="#ffc170";
    function circle(x:number,y:number,radius:number,fill:string|CanvasGradient,stroke="",size=1) {
      c.beginPath();c.arc(x,y,radius,0,tau);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=size;c.stroke();}
    }
    function line(x:number,y:number,a:number,b:number,color:string,size=1) {
      c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=size;c.strokeStyle=color;c.stroke();
    }
    function text(value:string,x:number,y:number,color=paper) {
      c.fillStyle=color;c.textAlign="center";c.font=(width<380?11:12)+"px Plex, monospace";c.fillText(value,x,y);
    }
    function halo(x:number,y:number,size:number,color:string) {
      const g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,color);g.addColorStop(1,"transparent");
      circle(x,y,size,g);
    }
    function arrow(x:number,y:number,angle:number,color:string) {
      for(const s of [-1,1]) line(x,y,x-6*Math.cos(angle+s*.54),y-6*Math.sin(angle+s*.54),color,1.3);
    }
    cx=width*.574;cy=height*.51;r=Math.min(height*.318,width*.295);
    const edge=r+Math.max(22,r*.24);
    handle.style.cssText=`left:${(cx-edge)*100/w}%;top:${cy-edge}px;width:${edge*200/w}%;height:${edge*2}px`;
    const x=cx-r*dx,y=cy+r*dy, earth=r*.242,moon=r*.128;
    const mx=stacked?width*.5:w*.75,my=stacked?cy+height:cy,R=Math.min(width*.34,height*.345);
    c.fillStyle="#0c1928";c.fillRect(0,0,w,h);
    halo(mx,my,R*1.65,"#61789360");
    halo(0,cy,height*.54,"#8b522265");
    for(let i=0;i<w*h/510;i++) {
      const x=rand()*w,y=rand()*h,s=.24+rand()**4*1.05;
      circle(x,y,s,rand()<.5?"#e7dbb481":"#daefff78");
      if(i%57===0) {
        line(x-3,y,x+3,y,"#f7dbb6b0");line(x,y-3,x,y+3,"#f7dbb6b0");
      }
    }
    if(stacked) line(14,height,w-14,height,"#8091a256");
    else line(width,16,width,h-16,"#8091a256");
    text("ORBIT FROM ABOVE",width*.5,25);
    text("VIEW FROM EARTH",mx,stacked?height+25:25);
    c.save();
    c.beginPath();c.rect(0,0,width,height);c.clip();
    // Parallel rays enter from the Sun at left.
    const sunRadius=height*.39;
    const sun=c.createRadialGradient(-sunRadius*.91,cy,sunRadius*.81,-sunRadius*.91,cy,sunRadius);
    sun.addColorStop(0,"#f18b31");sun.addColorStop(1,"#ffdf85");
    c.shadowColor="#ff9839";c.shadowBlur=22;
    circle(-sunRadius*.91,cy,sunRadius,sun);
    c.shadowBlur=0;
    const end=cx-r*1.26;
    for(const i of [-2,-1,0,1,2]) {
      const at=cy+r*i*.365;
      line(0,at,end,at,"#ffc47394");
      arrow(end,at,0,gold);
    }
    text("Sunlight",end*.56,cy-r*.94,gold);
    circle(cx,cy,r,"","#b9c2c589");
    for(let i=0;i<8;i++) {
      const theta=tau*i/8;
      circle(cx-r*Math.cos(theta),cy+r*Math.sin(theta),2.2,"#e6dbbd");
    }
    const a=angle+.58;
    arrow(cx-r*Math.cos(a),cy+r*Math.sin(a),Math.PI/2-a,paper);
    c.setLineDash([3,4]);line(cx,cy,x,y,"#ffe7b4ae");c.setLineDash([]);
    halo(cx,cy,earth*1.65,"#4eafcd8a");
    circle(cx,cy,earth,"#4599b0","#adf3ff9a");
    c.save();c.clip();
    // The polar oceans stay blue under the thin cloud strokes.
    for(let i=0;i<36;i++) {
      const u=rand()*2-1,v=rand()*2-1;
      if(u*u+v*v<.35) continue;
      circle(cx+u*earth,cy+v*earth,earth*(.08+.21*rand()),"#aebc86a6");
    }
    for(let i=0;i<32;i++) {
      const a=rand()*tau;
      c.beginPath();c.arc(cx,cy,earth*rand(),a,a+.78);c.strokeStyle="#edf9fc81";c.lineWidth=rand()*2.8;c.stroke();
    }
    const shade=c.createLinearGradient(cx-earth,cy,cx+earth,cy);
    shade.addColorStop(0,"#f9f8de38");shade.addColorStop(.44,"#13263539");
    shade.addColorStop(.52,"#0c1832dc");shade.addColorStop(1,"#050e1fed");
    circle(cx,cy,earth,shade);
    c.restore();
    text("Earth",cx,cy+(dy>.3?-earth-9:earth+17));
    circle(x,y,moon+5,"",gold);
    circle(x,y,moon,"#2c3541","#fce8bba8");
    c.beginPath();c.arc(x,y,moon,Math.PI/2,Math.PI*1.5);c.fillStyle=paper;c.fill();
    text("Drag the Moon around Earth",width*.5,height-15,"#c8d1d7");
    c.restore();
    c.drawImage(disk(angle),mx-R,my-R,R*2,R*2);
    circle(mx,my,R,"","#eee4d54a",.85);
    text("NORTH UP",mx,h-15,"#c8d1d7");
  }
  function longitude(degrees:number) {
    return "D = "+((Math.round(degrees*10)%3600)/10).toFixed(1)+"°";
  }
  function refresh() {
    const day=range.valueAsNumber;
    const fraction=(1-Math.cos(tau*day/cycle))/2;
    // The four principal phases are instants. Rounding the displayed percentage
    // would misclassify almost two days around new and full Moon.
    const quarters=4*(day%cycle)/cycle;
    const next=Math.floor(quarters)+Math.ceil(quarters);
    if(next!==step) {
      step=next;
      phase.textContent=phases[step][0];
      story.textContent=phases[step][1];
      canvas.setAttribute("aria-label", "Sunlight enters from the left. The Moon circles Earth counterclockwise. The Moon as seen from Earth is shown at "+phase.textContent+".");
      stops.forEach((stop,i)=>stop.setAttribute("aria-pressed",String(i===step)));
    }
    output.textContent="Day "+(day/100).toFixed(2);
    light.textContent=Math.round(100*fraction)+"% illuminated";
    angleLabel.textContent=longitude(360*day/cycle);
    fractionLabel.textContent="k = "+fraction.toFixed(3);
    range.setAttribute("aria-valuetext",[output,phase,light,angleLabel,fractionLabel].map(el=>el.textContent).join(", "));
    if(!frame) frame=requestAnimationFrame(()=>{frame=0;draw();});
  }
  function pause() {
    if(!playing) return;
    cancelAnimationFrame(playing);
    playing=0;
    play.innerHTML=icon("play");
    play.setAttribute("aria-label","Play lunar cycle");
  }
  function jump(day:number) {
    pause();
    ephemeris.textContent="";
    range.valueAsNumber=day;
    refresh();
  }
  nowButton.onclick=()=>{
    // Synchronize both clocks at conjunction. Setting D to MoonPhase directly
    // would hide the drift caused by the assumption of uniform orbital motion.
    const now=new Date(), conjunction=SearchMoonPhase(0,now,-32);
    if(!conjunction) {
      pause();
      ephemeris.textContent="No recent new Moon found. Check the device date.";
      return;
    }
    const age=(now.getTime()-conjunction.date.getTime())/86400000;
    jump((age*100)%cycle);
    const k=Illumination(Body.Moon,now).phase_fraction;
    const wrap=age*100>=cycle?" The model has begun another cycle.":"";
    ephemeris.textContent=`Ephemeris · ${civilDate.format(now)}, ${eastern.format(now)} · ${longitude(MoonPhase(now))} · k = ${k.toFixed(3)}. `+
      `${age.toFixed(2)} days since new Moon.${wrap} The Moon’s orbital speed and ecliptic latitude vary.`;
  };
  play.onclick=()=>{
    if(playing) {pause();return;}
    ephemeris.textContent="";
    play.innerHTML=icon("pause");
    play.setAttribute("aria-label","Pause lunar cycle");
    const start=performance.now(),initial=range.valueAsNumber;
    function tick(now:number) {
      range.valueAsNumber=Math.round(initial+Math.max(0,now-start)*.15)%cycle;
      refresh();
      playing=requestAnimationFrame(tick);
    }
    playing=requestAnimationFrame(tick);
  };
  range.oninput=()=>{pause();ephemeris.textContent="";refresh();};
  range.onkeydown=e=>{
    if(["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)) {
      e.preventDefault();
      jump(range.valueAsNumber+(e.key==="ArrowRight"||e.key==="ArrowUp"?10:-10));
    }
  };
  stops.forEach((btn,i)=>btn.onclick=()=>jump(cycle*i/8));
  function drag(ev:PointerEvent) {
    const box=canvas.getBoundingClientRect();
    const u=ev.clientX-box.left-cx,v=ev.clientY-box.top-cy;
    const dist=Math.hypot(u,v);
    const near=Math.abs(dist-r)<Math.max(22,r*.24);
    handle.style.cursor=near?"grab":"default";
    if(ev.type==="pointerdown" && near) handle.setPointerCapture(ev.pointerId);
    if(handle.hasPointerCapture(ev.pointerId) && dist>r*.2) {
      handle.style.cursor="grabbing";
      jump(cycle*(Math.atan2(v,-u)/tau+1)%cycle);
    }
  }
  handle.onpointerdown=handle.onpointermove=drag;
  const resize=new ResizeObserver(refresh);
  resize.observe(canvas);
  document.addEventListener("visibilitychange",pause);
  document.fonts.ready.then(()=>{if(!closed) refresh();});
  if(phaseIndex!==undefined && [0,2,4,6].includes(phaseIndex)) jump(cycle*phaseIndex/8);
  else refresh();
  return ()=>{
    closed=true;
    pause();
    cancelAnimationFrame(frame);
    resize.disconnect();
    document.removeEventListener("visibilitychange",pause);
    root.replaceChildren();
  };
}
