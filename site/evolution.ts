import { icon } from "./icons";

type Point = {temp:number; lum:number};
type Stage = {
  name:string;
  text:string;
  // Additional bends in the guide line since the preceding stage.
  via?:Point[];
  point?:Point;
};
const sun=5772;
const radius=({lum,temp}:Point)=>Math.sqrt(lum)*(sun/temp)**2;
const format=(n:number)=>n.toLocaleString("en-US",{maximumSignificantDigits:3});
const tau=2*Math.PI;

// Rounded teaching examples. The solar giant and core-helium landmarks
// follow Schröder & Smith (2008, Table 1). The final red supergiant follows
// Groh et al. (2013, Table 2, 15 solar masses without rotation).
const solar:Stage[]=[
  {name:"Main sequence",point:{temp:sun,lum:1},
    text:"Core hydrogen fusion supplies the Sun’s luminosity. Helium accumulates, the core contracts slightly and the energy output slowly rises."},
  {name:"Red giant",point:{temp:2600,lum:2730},via:[{temp:5750,lum:1.84},{temp:4650,lum:9},{temp:3950,lum:180}],
    text:"Hydrogen now burns in a shell around an inert helium core. The expanding surface cools, yet its enormous area raises the total luminosity."},
  {name:"Helium ignition",point:{temp:4670,lum:53.7},
    text:"After the helium flash, the core expands and settles into helium fusion. The envelope contracts, so the surface warms as the star dims."},
  {name:"Asymptotic giant",point:{temp:3200,lum:2090},via:[{temp:3940,lum:320}],
    text:"Hydrogen and helium burn in shells around a carbon–oxygen core. Pulsations and winds remove much of the extended envelope."},
  {name:"Exposed core",point:{temp:100000,lum:2000},
    text:"The shrinking core heats up at nearly constant luminosity. Its ultraviolet photons can ionize the expelled gas into a planetary nebula."},
  {name:"White dwarf",point:{temp:10000,lum:.0016},via:[{temp:107000,lum:80},{temp:72000,lum:5}],
    text:"Electron degeneracy pressure supports the remnant. With sustained fusion over, it radiates stored heat and cools at almost constant radius."},
];
const massive:Stage[]=[
  {name:"Main sequence",point:{temp:31000,lum:20000},
    text:"Carbon, nitrogen and oxygen catalyze hydrogen fusion in the CNO cycle. The star has far more fuel than the Sun but consumes it in only millions of years."},
  {name:"Hydrogen exhaustion",point:{temp:24300,lum:50000},
    text:"Central hydrogen runs out. The helium core contracts, hydrogen fusion shifts into a shell and the outer layers begin to expand."},
  {name:"Helium burning",point:{temp:9500,lum:63000},
    text:"The hot core ignites helium without a degeneracy flash. Carbon and oxygen build up while the expanding envelope moves the star to the cool side of the diagram."},
  {name:"Red supergiant",point:{temp:3570,lum:80000},
    text:"Successive burning stages build an iron-rich core surrounded by nuclear burning shells. The surface reveals little of the rapid changes deep inside."},
  {name:"Core collapse",
    text:"Electron capture and the breakup of heavy nuclei hasten collapse. A successful explosion can eject the envelope and leave a neutron star. Fallback can instead produce a black hole."},
];
type Mass=1|15;
const tracks={1:solar,15:massive};
const tint=(temp:number)=>temp<3800?"#ff8859":temp<5100?"#ffb876":temp<6900?"#ffe0a2":temp<13000?"#d1e4ff":"#8db9ff";

// Seeded, multiscale texture in projected surface coordinates. The portrait
// exaggerates convection and limb darkening, with compressed size and colour.
function texture() {
  let seed=1210;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const samples=Float32Array.from({length:65536},()=>rand()-.5);
  function noise(x:number,y:number) {
    const a=Math.floor(x),b=Math.floor(y),i=(a+b*257)&65535;
    let u=x-a,v=y-b;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (1-v)*((1-u)*samples[i]+u*samples[(i+1)&65535])
      +v*((1-u)*samples[(i+257)&65535]+u*samples[(i+258)&65535]);
  }
  return (stage:Stage)=>{
    const p=stage.point, size=480, r=150;
    const image=document.createElement("canvas");
    image.width=image.height=size;
    const c=image.getContext("2d")!;
    const frame=c.createImageData(size,size),px=frame.data;
    const temp=p?.temp??30000;
    const hot=temp>=8000;
    const tinting=hot?[.55,.75,1]:temp<3800?[1,.32,.11]:temp<5100?[1,.54,.22]:[1,.74,.33];
    const cell=p && radius(p)>100 ? 4 : 14;
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i+.5-size/2)/r,y=(j+.5-size/2)/r;
      const d=Math.hypot(x,y);
      if(d>1.54)continue;
      const idx=4*(i+j*size);
      let value=1,alpha=1,red=0;
      if(!p){
        // One possible aftermath, a shell of hot ejecta. No H–R coordinates.
        const a=Math.atan2(y,x);
        const u=noise(x*6,y*6)+.5*noise(x*18,y*18)+.2*noise(x*62,y*62);
        const ring=d+.24*u+.05*Math.sin(7*a)+.1*Math.sin(5*a);
        const filaments=Math.abs(Math.sin(ring*30+u*11));
        value=(.9+u*.9)*(1.4-filaments*.65);
        alpha=(Math.exp(-12*Math.abs(ring-.9))+.55*Math.exp(-10*Math.abs(ring-.62))
          +.2*Math.exp(-d*d*1.7)+Math.exp(-d*27)*3)*Math.min(1,(1.54-d)*5);
        red=Math.min(1,Math.max(0,.7+1.5*u-Math.abs(ring-.76)));
      }else if(d<1){
        const z=Math.sqrt(1-d*d),u=x*cell/(1+.6*z),v=y*cell/(1+.6*z);
        const warp=noise(u,v);
        const field=noise(u*3+warp,v*3+warp)+.7*noise(u*9,v*9)+.45*noise(u*22,v*22);
        const contrast=hot?.19:.49;
        value=(.63+.44*z)*(1+contrast*(warp*.84+field*.75+(rand()-.5)*.42));
      }else{
        const u=noise(x*14,y*14)+.53*noise(x*37,y*37);
        const edge=(d-1)*Math.max(.12,1+1.4*u);
        alpha=(.45*Math.exp(-edge*34)+.28*Math.exp(-edge*10))*Math.min(1,Math.max(0,(1.29-d)*7));
      }
      px[idx]=255*value*(tinting[0]+red*.82);
      px[idx+1]=255*value*(tinting[1]-red*.26);
      px[idx+2]=255*value*(tinting[2]-red*.84);
      px[idx+3]=255*alpha;
    }
    c.putImageData(frame,0,0);
    c.translate(size/2,size/2);
    if(p){
      // Filament bundles along the limb.
      c.globalCompositeOperation="lighter";
      c.strokeStyle=tint(temp);
      for(let k=0;k<28;k++){
        c.rotate(rand()*tau);
        const h=3+rand()**4*27;
        for(let m=0;m<28;m++){
          c.globalAlpha=.025+rand()*.06;
          c.lineWidth=rand()*1.2;
          c.beginPath();c.moveTo(r-1,-h*.65+rand()*6);
          c.bezierCurveTo(r+h*rand(),-h,r+h*(.5+rand()*.65),h*.55,r-2,h*.5+rand()*5);
          c.stroke();
        }
      }
    }else{
      c.fillStyle="#fff";c.beginPath();c.arc(0,0,2,0,tau);c.fill();
    }
    return image;
  };
}

// The same polyline parametrization drives the track, glow and moving marker.
// Illustrative pair for the course index. The lab gives the physical radii.
export function starCover(c:CanvasRenderingContext2D) {
  const sprite=texture();
  c.drawImage(sprite(solar[1]),-5,-31,320,320);
  c.drawImage(sprite(massive[0]),256,68,166,166);
}

function track(stages:Stage[]){
  const points=stages.flatMap(({via=[],point},i)=>point?[...via,point].map((p,k)=>({
    ...p,step:i-1+(k+1)/(via.length+1)
  })):[]);
  // Shape-preserving cubic guides in log space. Set the tangent to zero
  // at each turning point to avoid drawing a hotter or brighter extremum.
  const smooth=(key:keyof Point)=>{
    const values=points.map(p=>Math.log10(p[key]));
    const slope=values.map((v,i)=>values[i+1]-v);
    const tangent=values.map((_,i)=>{
      if(!i)return slope[0];
      if(i===values.length-1)return slope[i-1];
      const a=slope[i-1],b=slope[i];
      return a*b>0 ? 2*a*b/(a+b) : 0;
    });
    return (i:number,f:number)=>10**(values[i]+f*f*(3-2*f)*slope[i]
      +f*(1-f)*((1-f)*tangent[i]-f*tangent[i+1]));
  };
  const temperature=smooth("temp"),luminosity=smooth("lum");
  return points.flatMap((p,i)=>i===points.length-1?[p]:Array.from({length:24},(_,k)=>{
    const f=k/24;
    return {temp:temperature(i,f),lum:luminosity(i,f),step:p.step+f*(points[i+1].step-p.step)};
  }));
}
const curves={1:track(solar),15:track(massive)};

export function evolutionLab(root:HTMLElement):()=>void {
  root.innerHTML=`
    <div class="evo">
      <div class="evo-layout">
        <div class="evo-data">
          <div class="evo-mass" role="group" aria-label="Initial stellar mass">
            <span>Initial mass</span>
            <button type="button" data-mass="1" aria-label="1 solar mass">1 M☉</button>
            <button type="button" data-mass="15" aria-label="15 solar masses">15 M☉</button>
          </div>
          <div class="evo-chart"><canvas role="img"></canvas></div>
          <div class="evo-timeline">
            <button type="button" class="evo-play"></button>
            <input type="range" class="evo-range" min="0" step="1" aria-label="Evolutionary stage">
            <span class="evo-count"></span>
          </div>
        </div>
        <div class="evo-state">
          <canvas class="evo-portrait" aria-hidden="true" width="560" height="320"></canvas>
          <div class="evo-summary">
            <h3 class="evo-name" aria-live="polite"></h3>
            <p class="evo-story"></p>
          </div>
          <dl class="evo-readings">
            <div><dt>Effective temperature</dt><dd class="evo-temp"></dd></div>
            <div><dt>Luminosity</dt><dd class="evo-lum"></dd></div>
            <div><dt>Radius</dt><dd class="evo-radius"></dd></div>
          </dl>
          <p class="evo-collapse">Illustrative supernova ejecta. The track ends at the last stellar photosphere before collapse.</p>
        </div>
      </div>
      <p class="evo-note">Schematic track · Stages have unequal durations. Portrait sizes are compressed.</p>
      <details class="evo-method">
        <summary>Reading the H–R diagram</summary>
        <p>The Hertzsprung–Russell diagram uses two logarithmic axes. Hotter stars lie to the left. Luminosity includes all wavelengths. Follow the coloured track with the slider, or select a marked point. The dotted diagonals show constant radius.</p>
        <p>The Stefan–Boltzmann law gives R/R☉ = √(L/L☉) × (5,772 K / T)². The symbols M☉, L☉ and R☉ refer to the Sun’s mass, luminosity and radius. A white dwarf can be hotter than the Sun yet far dimmer because of its small surface area.</p>
        <p>These are representative snapshots for two single stars near solar composition. Lines connect rounded examples and omit rapid excursions. A star’s fuel supply roughly scales with its mass. Its luminosity sets the rate of energy loss. The main sequence lasts about 10 billion years for the solar example and roughly 10 million years for the massive one. Rotation, composition, companions and mass loss can change the paths and final remnants. Colours and surface structure are illustrative.</p>
      </details>
    </div>`;
  const get=(name:string)=>root.querySelector<HTMLElement>(".evo-"+name)!;
  const plot=get("chart").querySelector("canvas")!, c=plot.getContext("2d")!;
  const portrait=get("portrait") as HTMLCanvasElement, image=portrait.getContext("2d")!;
  const range=get("range") as HTMLInputElement;
  const masses=get("mass").querySelectorAll("button");
  const play=get("play"),motion=matchMedia("(prefers-reduced-motion: reduce)");
  const sprites=new Map<Stage,HTMLCanvasElement>(),generate=texture();
  let mass:Mass=1,index=0,cursor=0,frame=0,timer:number|undefined;

  function scales(){
    const w=plot.clientWidth,h=plot.clientHeight;
    const left=w<400?33:45,right=w-14,top=36,bottom=h-50;
    const x=(t:number)=>left+(right-left)*Math.log10(150000/t)/Math.log10(150000/2000);
    const y=(l:number)=>top+(bottom-top)*(6-Math.log10(l))/10;
    return {w,h,left,top,right,bottom,x,y};
  }
  function draw(){
    const {w,h,left,top,right,bottom,x,y}=scales();
    if(!w||!h)return;
    const ratio=Math.min(2.5,devicePixelRatio||1);
    if(plot.width!==Math.round(w*ratio)||plot.height!==Math.round(h*ratio)){
      plot.width=Math.round(w*ratio);plot.height=Math.round(h*ratio);
    }
    c.setTransform(plot.width/w,0,0,plot.height/h,0,0);
    c.clearRect(0,0,w,h);
    const small=w<410;
    const line=(a:number,b:number,u:number,v:number)=>{
      c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke();
    };
    c.fillStyle="#b1bcc9";c.textBaseline="middle";
    c.font='500 13px "DM Sans",sans-serif';
    c.textAlign="left";c.fillText("Luminosity (L☉)",left,11);
    c.textAlign="center";c.fillText("Effective temperature (K)",(left+right)/2,h-10);
    c.font=(small?10:11)+"px Plex,monospace";
    c.fillStyle="#9da7b4";c.strokeStyle="#222b35";c.lineWidth=1;
    for(const t of (small?[100000,20000,5000]:[100000,30000,10000,5000,2500])){
      line(x(t),top,x(t),bottom);
      c.fillText(t.toLocaleString("en-US"),x(t),bottom+16);
    }
    c.textAlign="right";
    ["10⁶","10⁴","10²","1","10⁻²","10⁻⁴"].forEach((label,k)=>{
      const py=y(10**(6-2*k));
      line(left,py,right,py);
      c.fillText(label,left-6,py);
    });
    c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
    c.strokeStyle="#455163";c.setLineDash([2,5]);
    for(const r of [.01,1,100]){
      const py=(t:number)=>y(r*r*(t/sun)**4);
      line(x(150000),py(150000),x(2000),py(2000));
      const t=r===100?(mass===1?15700:2600):r===1?18600:60000;
      c.save();c.translate(x(t),py(t));c.rotate(Math.atan2(py(2000)-py(150000),right-left));
      c.textAlign=r===100 && mass===15?"right":"left";
      c.fillText(r+" R☉",0,9);c.restore();
    }
    c.restore();
    const stages=tracks[mass],curve=curves[mass];
    let mx=x(curve[0].temp),my=y(curve[0].lum);
    const gradient=c.createLinearGradient(left,0,right,0);
    for(const t of [150000,13000,8000,5772,4300,2000])gradient.addColorStop((x(t)-left)/(right-left),tint(t));
    c.strokeStyle=gradient;c.lineWidth=2;c.lineJoin="round";
    c.beginPath();c.moveTo(mx,my);
    for(let i=1;i<curve.length;i++){
      const a=curve[i-1],b=curve[i],bx=x(b.temp),by=y(b.lum);
      c.lineTo(bx,by);
      if(cursor>=a.step){
        const f=Math.min(1,(cursor-a.step)/(b.step-a.step));
        mx=x(a.temp)*(1-f)+bx*f;my=y(a.lum)*(1-f)+by*f;
      }
    }
    c.save();c.shadowColor="#789fc17a";c.shadowBlur=5;c.stroke();c.restore();
    for(const {point:p} of stages)if(p){
      c.fillStyle=tint(p.temp);c.strokeStyle="#080b10";c.lineWidth=1.5;
      c.beginPath();c.arc(x(p.temp),y(p.lum),5,0,tau);c.fill();c.stroke();
    }
    const active=stages[index].point;
    if(!active)return;
    const hue=tint(active.temp);
    const light=c.createRadialGradient(mx,my,0,mx,my,27);
    light.addColorStop(0,hue);light.addColorStop(.24,hue+"80");light.addColorStop(1,hue+"00");
    c.fillStyle=light;c.fillRect(mx-27,my-27,54,54);
    c.strokeStyle="#fff";c.lineWidth=1.2;
    c.beginPath();c.arc(mx,my,10,0,tau);c.stroke();
  }
  function select(next:number,animate=true){
    cancelAnimationFrame(frame);
    const stages=tracks[mass],previous=stages[animate?index:next],start=cursor;
    index=next;
    const stage=stages[index],p=stage.point;
    range.max=String(stages.length-1);range.value=String(next);
    range.style.setProperty("--level",100*next/(stages.length-1)+"%");
    const count="Stage "+(next+1)+" of "+stages.length;
    get("count").textContent=count;
    const readings=p?[p.temp.toLocaleString("en-US")+" K",format(p.lum)+" L☉",format(radius(p))+" R☉"]:[];
    get("name").textContent=stage.name;
    get("story").textContent=stage.text;
    get("readings").hidden=!p;get("collapse").hidden=!!p;
    for(const [k,key] of ["temp","lum","radius"].entries())get(key).textContent=readings[k]??"";
    range.setAttribute("aria-valuetext",[count,stage.name,...readings].join(", "));
    plot.setAttribute("aria-label",`Hertzsprung–Russell track, ${mass} initial solar mass${mass===1?"":"es"}. Hotter to the left, brighter at the top. ${stage.name}. `+
      (p?"Temperature, luminosity and radius are "+readings.join(", "):"Collapse lies beyond this diagram."));
    for(const b of masses)b.setAttribute("aria-pressed",String(Number(b.dataset.mass)===mass));
    if(!sprites.has(stage))sprites.set(stage,generate(stage));
    const size=(s:Stage)=>s.point?Math.round(265+51*Math.log10(radius(s.point))):324;
    const tween=animate && !motion.matches && !!p && !!previous.point;
    const began=performance.now();
    image.globalCompositeOperation="lighter";
    const render=(time:number)=>{
      const f=tween?Math.min(1,Math.max(0,(time-began)/650)):1;
      const u=f*f*(3-2*f);
      cursor=start+(next-start)*u;
      const d=tween?size(previous)*(1-u)+size(stage)*u:size(stage);
      image.clearRect(0,0,560,320);
      const stamp=(s:Stage,alpha:number)=>{
        image.globalAlpha=alpha;
        image.drawImage(sprites.get(s)!,(560-d)/2,(320-d)/2,d,d);
      };
      if(u<1)stamp(previous,1-u);
      stamp(stage,u);
      draw();
      if(u<1)frame=requestAnimationFrame(render);
    };
    render(began);
  }
  function pause(){
    clearInterval(timer);timer=undefined;
    play.innerHTML=icon("play");
    play.setAttribute("aria-label","Play stellar evolution");
  }
  play.onclick=()=>{
    if(timer!==undefined)return pause();
    if(index===tracks[mass].length-1)select(0,false);
    play.innerHTML=icon("pause");
    play.setAttribute("aria-label","Pause stellar evolution");
    timer=window.setInterval(()=>{
      select(index+1);
      if(index===tracks[mass].length-1)pause();
    },2600);
  };
  range.oninput=()=>{pause();select(range.valueAsNumber);};
  masses.forEach(b=>b.onclick=()=>{
    pause();mass=Number(b.dataset.mass) as Mass;select(0,false);
  });
  plot.onclick=e=>{
    const {x,y}=scales();
    const {left,top}=plot.getBoundingClientRect();
    let best=24,next=index;
    tracks[mass].forEach(({point:p},i)=>{
      if(!p)return;
      const d=Math.hypot(e.clientX-left-x(p.temp),e.clientY-top-y(p.lum));
      if(d<best){best=d;next=i;}
    });
    if(next!==index){pause();select(next);}
  };
  const observer=new ResizeObserver(draw);
  observer.observe(plot);
  document.addEventListener("visibilitychange",pause);
  pause();select(0,false);
  return ()=>{
    pause();cancelAnimationFrame(frame);observer.disconnect();sprites.clear();
    document.removeEventListener("visibilitychange",pause);
  };
}
