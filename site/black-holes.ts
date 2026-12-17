import { icon } from "./icons";
import { critical, traceRay } from "./schwarzschild";
import { diskImage, projectDisk } from "./disk";

type Plot=CanvasRenderingContext2D;
const tau=2*Math.PI;

function pathImage(width:number,height:number,ray:ReturnType<typeof traceRay>) {
  const base=document.createElement("canvas");
  base.width=width;base.height=height;
  const c=base.getContext("2d")!;
  const px=Math.min(width/24,height/21),line=width/760;
  const x=(v:number)=>width/2+px*v,y=(v:number)=>height/2+px*v;
  const ring=(radius:number)=>{
    c.beginPath();c.arc(x(0),y(0),radius*px,0,tau);
  };
  // One geodesic plane in Schwarzschild coordinates. All rays enter from
  // the left with parallel asymptotes. The faint rays give a fixed reference.
  const background=c.createRadialGradient(x(0),y(0),px*1.8,x(0),y(0),px*10);
  background.addColorStop(0,"#754526");background.addColorStop(.2,"#1c1717");background.addColorStop(1,"#080b10");
  c.fillStyle=background;c.fillRect(0,0,width,height);
  const stroke=(points:typeof ray.path)=>{
    c.beginPath();
    for(const p of points)c.lineTo(x(p.x),y(p.y));
    c.stroke();
  };
  c.lineWidth=line*1.2;c.strokeStyle="#89bdef44";
  for(const distance of [3.6,5,5.6,6.5,7.8,9.2]){
    const path=traceRay(distance).path;
    stroke(path);
    c.save();c.translate(0,height);c.scale(1,-1);stroke(path);c.restore();
  }
  c.setLineDash([3*line,5*line]);c.strokeStyle="#d3e3faad";
  ring(3);c.stroke();c.setLineDash([]);
  ring(2);c.fillStyle="#000";c.fill();c.lineWidth=1.5*line;c.strokeStyle="#ecac6c";c.stroke();
  c.strokeStyle="#ffca80";c.lineWidth=2.2*line;
  c.shadowBlur=8*line;c.shadowColor="#ff962b";stroke(ray.path);
  c.shadowBlur=0;
  // Measure along the projected curve only for the illustrative moving marker.
  const path=ray.path.filter(p=>Math.abs(p.x)*px<=width/2+5&&Math.abs(p.y)*px<=height/2+5);
  const distances=[0];
  for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y));
  return (ctx:Plot,t:number)=>{
    ctx.drawImage(base,0,0);
    const s=distances[distances.length-1]*(t%1);
    let k=1;
    while(k<distances.length-1&&distances[k]<s)k++;
    const d=(s-distances[k-1])/(distances[k]-distances[k-1]);
    const X=x(path[k-1].x*(1-d)+path[k].x*d),Y=y(path[k-1].y*(1-d)+path[k].y*d);
    ctx.save();ctx.shadowBlur=11*line;ctx.shadowColor="#ffd39d";
    ctx.beginPath();ctx.arc(X,Y,Math.max(2,4.2*line),0,tau);ctx.fillStyle="#fffce2";ctx.fill();
    ctx.restore();
  };
}

export function blackHoleLab(root:HTMLElement) {
  root.innerHTML=`
    <div class="bh-layout">
      <figure class="bh-figure">
        <div class="bh-toolbar">
          <div role="group" aria-label="Black hole view">
            <button class="bh-disk" aria-pressed="true">Accretion disk</button>
            <button class="bh-rays" aria-pressed="false">Photon paths</button>
          </div>
          <button class="bh-play" aria-label="Play disk animation">${icon("play")}</button>
        </div>
        <div class="bh-frame">
          <canvas role="img" class="bh-scene"></canvas>
          <button class="bh-probe" aria-label="Inspect light from the disk. Select a point or move with arrows. Escape clears the selection." aria-describedby="bh-reading">
            <span class="bh-point" hidden></span>
          </button>
        </div>
        <figcaption class="bh-caption" id="bh-reading" role="status"></figcaption>
      </figure>
      <section class="bh-settings" aria-label="Black hole model">
        <h2>Black holes</h2>
        <p class="bh-text"></p>
        <div class="bh-row">
          <label for="bh-range" class="bh-label"></label>
          <output for="bh-range" class="bh-value"></output>
        </div>
        <div class="bh-tuning">
          <button class="bh-minus" aria-label="Decrease impact parameter one step">−1</button>
          <input class="bh-range" id="bh-range" type="range">
          <button class="bh-plus" aria-label="Increase impact parameter one step">+1</button>
        </div>
        <div class="bh-row bh-options">
          <label class="bh-bending"><input type="checkbox" checked> Light bending</label>
          <span class="bh-result" role="status" hidden></span>
          <button class="bh-reset"></button>
        </div>
        <details class="bh-method">
          <summary>Geometry &amp; assumptions</summary>
          <p>All distances use the gravitational radius r<sub>g</sub> = GM/c². The horizon of a nonrotating black hole lies at 2 r<sub>g</sub>. The unstable circular light orbit lies at 3 r<sub>g</sub>.</p>
          <p class="bh-model"></p>
        </details>
      </section>
    </div>`;
  const el=(name:string)=>root.querySelector<HTMLElement>(".bh-"+name)!;
  const canvas=el("scene") as HTMLCanvasElement;
  const range=el("range") as HTMLInputElement;
  const light=el("bending").querySelector("input")!;
  const ctx=canvas.getContext("2d")!;
  let rays=false,angle=80,offset=34;
  let diskTime=0,rayPhase=.21,last=0,frame=0,pending=0,settle=0,disposed=false;
  let render:((ctx:Plot,t:number)=>void)|undefined;
  let ray:ReturnType<typeof traceRay>;
  const impact=()=>critical+offset*Math.abs(offset)*.0004;

  const probe=el("probe"),point=el("point");
  let sample:{x:number;y:number}|undefined;
  function inspect() {
    const caption=el("caption");
    point.hidden=!sample;
    if(rays){
      caption.textContent="Horizon (solid) · Photon sphere (dashed) · Schematic motion";
      return;
    }
    if(!sample){
      caption.textContent="Simulated disk · Select a point or use arrow keys";
      return;
    }
    const {x,y}=sample;
    point.style.left=x*100+"%";point.style.top=y*100+"%";
    const {width,height}=canvas;
    const hit=projectDisk(width,height,angle,light.checked)(x*width,y*height);
    const b=Math.hypot(hit.X,hit.Y);
    if(hit.crossing){
      const name=light.checked?["","Direct image","Second crossing","Third crossing"][hit.crossing]:"Straight rays";
      caption.innerHTML=name+" · r ≈ "+hit.r.toFixed(2)+" r<sub>g</sub> · ν<sub>obs</sub>/ν<sub>emit</sub> ≈ "+hit.g.toFixed(3);
    }else{
      caption.innerHTML=(light.checked && b<critical?"Captured ray":"No emitting disk here")+" · b ≈ "+b.toFixed(2)+" r<sub>g</sub>";
    }
  }
  probe.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    sample=e.detail===0?(sample?undefined:{x:.5,y:.2}):
      {x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height};
    inspect();
  };
  probe.onkeydown=e=>{
    if(e.key==="Escape"){sample=undefined;inspect();return;}
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();
    const step=e.shiftKey?.002:.02;
    const clamp=(v:number)=>Math.min(.99,Math.max(.01,v));
    sample??={x:.5,y:.2};
    sample.x=clamp(sample.x+step*(Number(e.key==="ArrowRight")-Number(e.key==="ArrowLeft")));
    sample.y=clamp(sample.y+step*(Number(e.key==="ArrowDown")-Number(e.key==="ArrowUp")));
    inspect();
  };

  function rebuild(quick=false) {
    if(disposed||!canvas.clientWidth||!canvas.clientHeight)return;
    const factor=Math.min(2,devicePixelRatio||1,(rays?1500:quick?470:frame?780:1350)/canvas.clientWidth);
    const w=Math.round(canvas.clientWidth*factor),h=Math.round(canvas.clientHeight*factor);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    render=rays?pathImage(w,h,ray):diskImage(w,h,angle,light.checked);
    render(ctx,rays?rayPhase:diskTime);
    inspect();
  }
  function describe(){
    const val=range.valueAsNumber;
    range.style.setProperty("--amount",100*(val-Number(range.min))/(Number(range.max)-Number(range.min))+"%");
    if(rays){
      offset=val;ray=traceRay(impact());
      const criticalRay=offset===0;
      el("value").innerHTML=(criticalRay?"3√3":impact().toFixed(5))+" r<sub>g</sub>";
      range.setAttribute("aria-valuetext",impact().toFixed(5)+" gravitational radii, "+ray.fate);
      el("text").textContent=criticalRay?
        "At the critical impact parameter the photon approaches an unstable circular orbit. One arrow-key step in either direction changes its fate.":
        offset<0?"This ray crosses the horizon. The gap between its incoming asymptote and the centre is smaller than the critical impact parameter.":
        "The ray escapes. Move the impact parameter closer to 3√3 gravitational radii to make the light wind farther around the hole.";
      el("result").textContent=offset>0?"Deflection "+ray.deflection.toFixed(1)+"°":criticalRay?"Critical orbit":"Captured";
      canvas.setAttribute("aria-label","Incoming light in the orbital plane. "+range.getAttribute("aria-valuetext")+". "+el("result").textContent);
    }else{
      angle=val;
      el("value").textContent=angle+"°";
      range.setAttribute("aria-valuetext",angle+" degrees from the disk axis");
      el("text").textContent=!light.checked?
        "Straight rays show the projected disk. Turn light bending back on to see which parts of the far side reappear above and below the hole.":
        angle<12?"Viewed nearly along its axis, the disk looks circular. The fine inner rings come from light that crosses the disk plane more than once.":
        "Gravity bends light from the far side of the disk over the black hole. Gas on the left moves toward us, boosting its apparent brightness.";
      canvas.setAttribute("aria-label",(light.checked?"Ray-traced":"Unbent")+" thin disk viewed "+angle+" degrees from its axis. "+el("text").textContent);
    }
  }
  function update(){
    describe();
    cancelAnimationFrame(pending);clearTimeout(settle);
    pending=requestAnimationFrame(()=>rebuild(!rays));
    if(!rays)settle=window.setTimeout(()=>rebuild(),145);
  }
  function playButton(){
    el("play").setAttribute("aria-label",(frame?"Pause ":"Play ")+(rays?"photon path":"disk animation"));
    el("play").innerHTML=icon(frame?"pause":"play");
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;playButton();
  }
  function animate(now:number) {
    frame=requestAnimationFrame(animate);
    if(now-last<32)return;
    const dt=Math.min(100,now-last)/1000;last=now;
    if(rays)rayPhase=(rayPhase+dt/5)%1;
    else diskTime+=dt*1.9;
    render?.(ctx,rays?rayPhase:diskTime);
  }
  function view(paths:boolean){
    rays=paths;stop();
    canvas.classList.toggle("bh-plane",paths);
    el("disk").setAttribute("aria-pressed",String(!rays));
    el("rays").setAttribute("aria-pressed",String(rays));
    el("bending").hidden=rays;el("result").hidden=!rays;
    el("label").textContent=rays?"Impact parameter b":"Disk inclination";
    el("minus").hidden=el("plus").hidden=!rays;
    el("reset").textContent=rays?"Set critical":"Reset";
    probe.hidden=rays;
    el("model").textContent=rays?
      "The diagram plots Schwarzschild r and φ in the ray’s plane. The impact parameter b is the incoming offset at infinity. Equal slider steps give finer resolution near the capture threshold. Deflection includes full turns. The marker follows plotted distance, independent of travel time.":
      "The observer is distant. Inclination is measured from the disk axis. The probe reports the radius of emission and the frequency ratio at the selected point. A ratio above one indicates a blueshift. Hold Shift with the arrows for fine steps. The model traces rays back to the first emitting intersection in an opaque disk spanning 6–26 gravitational radii. It checks up to three crossings and weights the emission by the fourth power of the frequency shift. The straight-ray comparison retains the same shading rule. Colour, texture, stars and glow are illustrative. The animation omits travel-time delays.";
    range.min=rays?"-100":"0";range.max=rays?"100":"88";
    range.value=String(rays?offset:angle);
    update();
  }
  el("rays").onclick=()=>view(true);
  el("disk").onclick=()=>view(false);
  el("reset").onclick=()=>{
    stop();rayPhase=.21;diskTime=0;sample=undefined;
    range.value=rays?"0":"80";
    if(!rays)light.checked=true;
    update();
  };
  el("play").onclick=()=>{
    if(frame){stop();rebuild();return;}
    last=performance.now();frame=requestAnimationFrame(animate);playButton();
    rebuild();
  };
  light.onchange=update;
  el("minus").onclick=()=>{range.stepDown();update();};
  el("plus").onclick=()=>{range.stepUp();update();};
  range.oninput=update;
  const observer=new ResizeObserver(()=>rebuild());
  view(false);
  observer.observe(canvas);
  document.addEventListener("visibilitychange",stop);
  return ()=>{
    disposed=true;stop();clearTimeout(settle);cancelAnimationFrame(pending);
    document.removeEventListener("visibilitychange",stop);
    observer.disconnect();render=undefined;
  };
}
