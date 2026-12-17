import type { Lesson } from "./curriculum";
import { random } from "./planet-art";

type Pen=CanvasRenderingContext2D;
// Knobs show p and f as percentages. Geometry uses R★ for length and minutes for time.
type Model={p:number,b:number,f:number};
const crossing=120; // minutes per stellar radius
const depth=(m:Model,t=0)=>{
  const p=m.p/100,d=Math.hypot(m.b,t/crossing);
  if(d>=1+p)return 0;
  const scale=100/(1+m.f/100);
  if(d<=1-p)return p*p*scale;
  // Area of the two circular segments cut off by the common chord.
  const a=(1+d*d-p*p)/(2*d),h=Math.sqrt(Math.max(0,1-a*a));
  return scale*(Math.atan2(h,a)+p*p*Math.atan2(h,d-a)-d*h)/Math.PI;
};
const span=({p,b}:Model,inner=false)=>
  2*crossing*Math.sqrt(Math.max(0,(1+(inner?-p:p)/100)**2-b*b));
const percent=(x:number)=>x.toFixed(3)+"%";
const minutes=(x:number)=>x.toFixed(1)+" min";
const micro=(x:number)=>Number(x.toPrecision(5)).toString();

// A repeatable photosphere for the illustration only. Compute once at 2× resolution.
// The photometry above integrates a uniformly bright disk, independent of the artwork.
let sprite:HTMLCanvasElement|undefined;
function star() {
  if(sprite)return sprite;
  const size=640,r=240,rand=random(7315);
  sprite=document.createElement("canvas");
  sprite.width=sprite.height=size;
  const c=sprite.getContext("2d")!,data=c.createImageData(size,size);
  const field=Float32Array.from({length:65536},()=>rand()-.5);
  const smooth=(u:number)=>u*u*(3-2*u);
  const noise=(x:number,y:number)=>{
    const i=Math.floor(x),j=Math.floor(y),k=i+j*257;
    const u=smooth(x-i),v=smooth(y-j);
    return (1-v)*((1-u)*field[k&65535]+u*field[(k+1)&65535])
      +v*((1-u)*field[(k+257)&65535]+u*field[(k+258)&65535]);
  };
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5-size/2)/r,y=(j+.5-size/2)/r,d=Math.sqrt(x*x+y*y);
    const index=(i+j*size)*4;
    const region=noise(x*5,y*5)+.48*noise(x*11,y*11);
    const grain=noise(x*110,y*110)+.4*noise(x*36,y*36)+.4*(rand()-.5);
    if(d<=1) {
      const z=Math.sqrt(1-d*d);
      const value=.25+.75*z+.18*region+.16*grain;
      data.data[index]=239+62*value;
      data.data[index+1]=77+145*value;
      data.data[index+2]=10+119*value*value;
      data.data[index+3]=255;
    } else {
      const flare=Math.max(0,.7+region+grain*.7);
      const edge=d-1;
      data.data[index]=255;
      data.data[index+1]=130+grain*50;
      data.data[index+2]=26;
      data.data[index+3]=255*(Math.exp(-edge*46)*flare+.18*Math.exp(-edge*10))*Math.min(1,4-3*d);
    }
  }
  c.putImageData(data,0,0);
  return sprite;
}
function portrait(c:Pen,x:number,y:number,r:number,m:Model,time:number,trace=true){
  c.save();
  c.translate(x,y);
  const half=r*320/240;
  c.drawImage(star(),-half,-half,half*2,half*2);
  const px=r*time/crossing,py=-m.b*r,rp=m.p*r/100;
  if(trace){
    c.beginPath();c.moveTo(-1.5*r,py);c.lineTo(1.5*r,py);
    c.setLineDash([3,5]);c.lineWidth=1;c.strokeStyle="#bfdbff91";c.stroke();
    c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();
    c.beginPath();c.moveTo(-1.5*r,py);c.lineTo(1.5*r,py);
    c.strokeStyle="#3b1c0ba8";c.stroke();c.restore();c.setLineDash([]);
  }
  const rim=c.createRadialGradient(px,py,0,px,py,rp);
  rim.addColorStop(0,"#05070b");rim.addColorStop(.89,"#080c13");rim.addColorStop(1,"#1a293b");
  c.beginPath();c.arc(px,py,rp,0,Math.PI*2);c.fillStyle=rim;c.fill();
  c.strokeStyle="#c3e4ffaf";c.lineWidth=.8;c.stroke();
  c.restore();
}

export function planetCover(c:Pen){
  portrait(c,218,130,105,{p:23,b:.22,f:0},44,false);
}

function paint(c:Pen,w:number,h:number,m:Model,target:Model,t:number) {
  const plotH=Math.max(80,h*.23),base=h-25,top=base-plotH;
  const left=50,right=w-16,mid=(left+right)/2;
  const r=Math.min((top-22)/2.8,(right-left)/3.6);
  const timeX=(time:number)=>mid+time/180*(right-left)/2;
  const y=(loss:number)=>top+loss*plotH/6;
  c.clearRect(0,0,w,h);
  portrait(c,mid,top-1.25*r-7,r,m,t);
  c.font="11px Plex,monospace";c.lineWidth=1;
  for(const loss of [0,3,6]) {
    c.beginPath();c.moveTo(left,y(loss));c.lineTo(right,y(loss));
    c.strokeStyle="#344251";c.stroke();
    c.fillStyle="#a5b2c2";c.textAlign="right";c.fillText((100-loss)+"%",left-8,y(loss)+4);
  }
  c.textAlign="center";
  for(const minute of [-180,-90,0,90,180]){
    c.fillText(minute===0?"0":(minute>0?"+":"−")+Math.abs(minute/60)+"h",timeX(minute),h-5);
  }
  const curve=(model:Model,color:string,dashed:boolean)=>{
    c.beginPath();
    for(let minute=-180;minute<=180;minute++)c.lineTo(timeX(minute),y(depth(model,minute)));
    c.lineWidth=dashed?2:2.2;
    c.setLineDash(dashed?[5,4]:[]);
    c.strokeStyle=color;c.stroke();c.setLineDash([]);
  };
  curve(m,"#9fcaff",false);
  curve(target,"#ffcb84",true);
  c.lineWidth=1;c.strokeStyle="#e0eaff69";
  c.beginPath();c.moveTo(timeX(t),top-5);c.lineTo(timeX(t),base);c.stroke();
  c.beginPath();c.arc(timeX(t),y(depth(m,t)),4.5,0,Math.PI*2);
  c.fillStyle="#f6fbff";c.fill();c.strokeStyle="#384c68";c.stroke();
}

function instrument(root:HTMLElement,start:Model,target:Model) {
  const slider=(name:string,label:string,min:number,max:number,step:number,value:number)=>`
    <label for="exo-${name}">${label}<span class="exo-${name}-value" aria-hidden="true"></span></label>
    <input class="exo-${name}" id="exo-${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
  root.innerHTML=`<div class="exo">
    <div class="exo-grid">
      <div class="exo-scene">
        <div class="exo-legend"><span>Your model</span><span>Simulated data</span></div>
        <canvas class="exo-plot" role="img"></canvas>
        ${slider("time","Time from mid-transit",-180,180,1,0)}
      </div>
      <div class="exo-controls">
        <h3>Transit fit</h3>
        <p>Match the solid curve to the dashed one. Scrub through time to see how the planet blocks starlight.</p>
        ${slider("radius","Radius ratio p",4,24,1,start.p)}
        ${slider("impact","Impact parameter b",0,1.25,.05,start.b)}
        ${slider("blend","Companion flux f",0,100,5,start.f)}
        <table aria-label="Transit measurements">
          <thead><tr><th scope="col">Measure</th><th scope="col">Model</th><th scope="col">Data</th></tr></thead>
          <tbody>
            <tr><th scope="row">Depth</th><td class="exo-depth"></td><td>${percent(depth(target))}</td></tr>
            <tr><th scope="row">Duration</th><td class="exo-span"></td><td>${minutes(span(target))}</td></tr>
            <tr><th scope="row">Full phase</th><td class="exo-full"></td><td>${minutes(span(target,true))}</td></tr>
          </tbody>
        </table>
        <p class="exo-status sr" role="status"></p>
      </div>
    </div>
    <details><summary>Light curve &amp; assumptions</summary>
      <p>The vertical axis shows combined flux relative to the unobscured system. Depth is the maximum percentage lost. Duration runs from first to last contact. Full phase counts only the time when the entire silhouette lies on the disk.</p>
      <p>The dark planet moves along a straight line, covering one stellar radius in 120 minutes. Divide the planet’s radius by the stellar radius for p. The closest centre separation in stellar radii is b. An unresolved companion adds a fraction f of the host’s light throughout.</p>
      <p>Both curves use exact disk overlap with a uniformly bright star. A full transit gives fractional depth p²/(1 + f) when p and f are decimals. The coloured surface and glow are illustrative. Real observations can include limb darkening, noise and orbital curvature.</p>
    </details>
  </div>`;
  const get=(key:string)=>root.querySelector<HTMLElement>(".exo-"+key)!;
  const canvas=get("plot") as HTMLCanvasElement,c=canvas.getContext("2d")!;
  const input=(name:string)=>get(name) as HTMLInputElement;
  const update=(name:string,reading:string)=>{
    const knob=input(name);
    get(name+"-value").textContent=reading;
    knob.setAttribute("aria-valuetext",reading);
    knob.style.setProperty("--level",100*(knob.valueAsNumber-Number(knob.min))/(Number(knob.max)-Number(knob.min))+"%");
  };
  function refresh() {
    const m=read(root),t=input("time").valueAsNumber;
    const flux=percent(100-depth(m,t));
    update("time",t+" min · "+flux);
    update("radius",m.p+"%");
    update("impact",m.b.toFixed(2));
    update("blend",m.f+"%");
    get("depth").textContent=percent(depth(m));
    get("span").textContent=minutes(span(m));
    get("full").textContent=minutes(span(m,true));
    get("status").textContent="Model depth "+percent(depth(m))+", duration "+minutes(span(m))+", full phase "+minutes(span(m,true))+".";
    canvas.setAttribute("aria-label","Planet at "+t+" minutes from mid-transit. Combined flux "+flux+". Solid model curve and dashed simulated data. The measurement table compares them.");
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    paint(c,w,h,m,target,t);
  }
  for(const control of root.querySelectorAll("input"))control.oninput=refresh;
  const observer=new ResizeObserver(refresh);
  observer.observe(canvas);
  refresh();
  return ()=>observer.disconnect();
}
const read=(root:HTMLElement):Model=>{
  const value=(name:string)=>root.querySelector<HTMLInputElement>(".exo-"+name)!.valueAsNumber;
  return {p:value("radius"),b:value("impact"),f:value("blend")};
};

// Generate reachable targets. All calculations use unrounded geometry.
export function exoplanets(level:number,seed:number):Lesson[] {
  const rand=random(seed+Math.imul(level,1973));
  const draw=(lo:number,hi:number)=>lo+Math.floor(rand()*(hi-lo+1));
  const hard=level>1,deep=level>2;
  const p=draw(13,21),b=draw(8,14)/20,f=draw(6,17)*5;
  const sources:[string,string][]=[
    ["Mandel & Agol · Transit light curves","https://arxiv.org/abs/astro-ph/0210099"],
    ["Seager & Mallén-Ornelas · Inverting a transit","https://arxiv.org/abs/astro-ph/0206228"],
    ["Kipping & Tinetti · Flux dilution","https://arxiv.org/abs/0912.1133"],
  ];
  const fit=(start:Model,target:Model,problem:string,solution:string)=>({
    topic:"planets" as const,
    hint:`Set p to ${target.p}%, b to ${target.b.toFixed(2)} and f to ${target.f}%. Use arrow keys to fine-tune each slider.`,
    measured:(lab:HTMLElement)=>{
      const m=read(lab);
      return m.p===target.p && m.b===target.b && m.f===target.f;
    },
    instrument:{mount:(root:HTMLElement)=>instrument(root,start,target),problem,solution,sources},
  });
  const first={p,b:0,f:hard?f:0};
  const second={p,b,f:deep?f:0};
  const third={p,b,f};
  const last={p:draw(14,21),b:draw(19,21)/20,f:hard?draw(2,9)*5:0};
  const host=draw(50,85),relative=1+f/100;
  const radius=host*p/100,mass=draw(70,160);
  const ratio=deep?mass/radius**3:radius;
  const time=span(second),full=span(second,true);
  const pace=draw(15,22)*10;
  const projected=time*pace/crossing;
  const error=100*(1-1/Math.sqrt(relative));
  const grazeTime=span(last),separation=1+last.p/100;
  return [
    {
      ...fit({...first,p:9},first,"How does a 20% larger planet radius change transit depth?",
        "With a full silhouette and a constant background, depth scales as p². The factor is 1.2² = 1.44, an increase of 44%."),
      title:hard?"Recovering a radius from blended light":"A planet in a dip",
      concept:"A dark planet passes in front of a star. Even if the telescope cannot resolve either disk, the dip in their combined light records the area the planet covers.",
      predict:["For a full transit with the same background light, what happens to the depth if the planet’s radius doubles?",["It doubles","It quadruples","It halves"],1],
      task:`Find the radius ratio p that gives a ${percent(depth(first))} dip. Keep the path central and companion flux at ${first.f}%.`,
      finding:`You matched p = ${p}%. A fully projected planet blocks a fraction p² of the host’s light. Dividing by 1 + f gives ${percent(depth(first))}. Use decimal fractions for both ratios.`,
      apply:deep?
        [`The host radius is ${host} Earth radii. At ${mass} Earth masses, what is this planet’s mean density in Earth units?`,
          [micro(mass/radius),micro(ratio),micro(mass/radius**2)],1]:
        [`The host radius is ${host} Earth radii. What is the planet radius in Earth radii?`,
          [micro(host*(p/100)**2),micro(radius),micro(host/p)],1],
      numeric:hard?{value:ratio,unit:deep?"Earth densities":"Earth radii"}:undefined,
      clue:deep?"Volume scales as radius cubed. First convert the fitted radius into Earth radii.":"The fit gives a percentage of the stellar radius. Convert that percentage to a decimal.",
      reasoning:`The radius is ${p/100} × ${host} = ${micro(radius)} Earth radii.`+(deep?` The density ratio is ${mass}/${micro(radius)}³ ≈ ${micro(ratio)}.`:""),
    },
    {
      ...fit({...second,p:hard?8:p,b:0},second,"Can contact times determine p without using depth?",
        "At fixed speed the full and total lengths are chords of circles with radii 1 − p and 1 + p. Subtract their squared half-lengths and b² cancels, leaving 4p. This requires a non-grazing path."),
      title:hard?"Inverting the contact times":"Timing a chord",
      concept:"The impact parameter b is the distance between centres at closest approach, in stellar radii. At first and last contact the centres are 1 + p apart. Pythagoras gives the half-chord √((1 + p)² − b²).",
      predict:["Move a full transit farther from the centre of a uniform disk without making it graze. What changes?",["Shorter, same depth","Deeper, same time","Shorter and shallower"],0],
      task:`Fit the ${minutes(time)} duration and ${percent(depth(second))} depth. Adjust ${hard?"radius and offset":"the path offset b"} and keep f at ${second.f}%.`,
      finding:`At b = ${b.toFixed(2)}, the centre crosses ${micro(time/crossing)} stellar radii. The planet is fully inside the disk for ${minutes(full)}. Scrub the curve to see the sloping edges between contacts.`,
      apply:hard?
        [`A planet of the same size takes ${minutes(projected)} to transit along this chord. How many minutes does it take to travel one stellar radius?`,
         [micro(projected/2),micro(projected),String(pace)],2]:
        [`At twice the projected speed, how long would this ${minutes(time)} transit last?`,
         [minutes(time*2),minutes(time),minutes(time/2)],2],
      numeric:hard?{value:pace,unit:"min"}:undefined,
      clue:hard?"Divide the new duration by the length of the chord in stellar radii.":"The chord length stays fixed. Time equals distance divided by speed.",
      reasoning:hard?`The chord is ${micro(time/crossing)} radii long. Dividing ${minutes(projected)} by this distance gives about ${pace} minutes per stellar radius.`:
        `Doubling speed halves the duration to ${minutes(time/2)}. The area covered at mid-transit stays the same.`,
    },
    {
      ...fit({...third,b:hard?0:b,f:0},third,"What if the companion contributes 25% of the total light?",
        "The host then supplies 75% of the total. Dividing 25 by 75 gives a companion-to-host ratio f = 1/3, so a 2% intrinsic dip appears as 1.5%."),
      title:hard?"Solving for the unseen companion":"A hidden source of light",
      concept:"An unresolved neighbour adds a steady flux f relative to the host star. Its light stays visible while the planet crosses the host. It changes the baseline used to measure the depth.",
      predict:["If the neighbour is as bright as the host, how does the measured depth change?",["It doubles","It stays fixed","It halves"],2],
      task:`Independent observations give p = ${p}%. Fit the ${percent(depth(third))} signal by changing ${hard?"b and f":"companion flux f"}. Match the contact times too.`,
      finding:`The companion adds ${f}% of the host flux. A dip of ${percent(100*(p/100)**2)} in the host alone now appears as ${percent(depth(third))}. Timing still traces the same chord.`,
      apply:hard?
        ["If a fit ignores this companion, by what percentage of the true radius does it underestimate the planet radius?",
          [micro(error),micro(f),micro(100*(1-1/relative))],0]:
        ["A second star contributes 50% of the host flux. How deep would a 3% intrinsic dip appear?",
          ["2%","1.5%","4.5%"],0],
      numeric:hard?{value:error,unit:"%"}:undefined,
      clue:hard?"The inferred radius ratio is the square root of the diluted fractional depth. Compare it with the true p.":"Measure the missing light as a fraction of 1.5 times the host’s flux.",
      reasoning:hard?`Ignoring dilution gives p/√${micro(relative)}. The fractional underestimate is 1 − 1/√${micro(relative)}, or ${micro(error)}%.`:
        "The planet removes 0.03 units out of 1.5. The observed fractional depth is 0.03/1.5 = 0.02.",
    },
    {
      ...fit({p:10,b:.7,f:last.f},last,"Where does a flat-bottomed transit turn into a grazing transit?",
        "At b = 1 − p, the planet fits entirely on the stellar disk for just one instant. For 1 − p < b < 1 + p only a lens-shaped overlap remains. At b ≥ 1 + p no light is blocked."),
      title:hard?"A grazing transit in reverse":"Skimming the stellar limb",
      concept:"A planet can cross the stellar edge without ever fitting completely inside the disk. The light curve then has no flat bottom. Using the square root of the depth as a radius estimate becomes misleading.",
      predict:["For a grazing transit of a uniform star, what does the square-root estimate give after correcting for extra light?",["Too large a radius","Too small a radius","The exact radius"],1],
      task:`Fit p and b to the rounded dip. The depth is ${percent(depth(last))} and the duration is ${minutes(grazeTime)}. Keep f at ${last.f}%. Try b near 1 before varying p.`,
      finding:`The closest separation b = ${last.b.toFixed(2)} exceeds 1 − p = ${micro(1-last.p/100)}. A portion of the planet stays outside the disk throughout the event. The missing area is smaller than πp².`,
      apply:hard?
        [`For the same b and p, what is the total duration in minutes if it takes ${pace} minutes to move one stellar radius?`,
          [micro(grazeTime*crossing/pace),micro(grazeTime*pace/crossing),micro(grazeTime)],1]:
        [`At p = ${last.p}%, what centre separation marks first contact, in stellar radii?`,
          [micro(1-last.p/100),micro(separation),"1.00"],1],
      numeric:hard?{value:grazeTime*pace/crossing,unit:"min"}:undefined,
      clue:hard?"First and last contact still occur at separation 1 + p. Use the chord even when the full phase vanishes.":"At first contact, the two disks touch externally. Add their radii.",
      reasoning:hard?`The chord is 2√(${micro(separation)}² − ${last.b.toFixed(2)}²) ≈ ${micro(grazeTime/crossing)} stellar radii. Multiplying by ${pace} gives ${minutes(grazeTime*pace/crossing)}.`:
        `First contact occurs at 1 + ${last.p/100} = ${micro(separation)} stellar radii.`,
    },
  ];
}
