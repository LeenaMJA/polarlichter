import { icon } from "./icons";

// Use seconds and light-seconds throughout (c = 1). A transverse light
// clock has x′ = 0 along the whole pulse path, so t = γt′ and x = βγt′.
// One tick is a full round trip. The pulse itself has zero proper time.
const gap=.5;
const period=2*gap;
const gamma=(beta:number)=>1/Math.sqrt(1-beta*beta);
const seconds=(n:number)=>n.toFixed(3)+" s";
const tau=2*Math.PI;

function drawClock(ctx:CanvasRenderingContext2D,w:number,h:number,beta:number,phase:number,front:boolean) {
  const factor=gamma(beta),duration=period*factor;
  const travel=beta*duration;
  const length=.32/factor; // horizontal mirrors contract along the boost
  // Auto-fit the full tick, with the same pixels per light-second on both axes.
  const scale=Math.min((h-104)/gap,(w-30)/(travel+length));
  const run=travel*scale, rise=gap*scale, breadth=Math.max(7,length*scale);
  const mid=w/2,start=mid-run/2,end=mid+run/2;
  const upper=(h-rise)/2,lower=upper+rise;
  const x=start+run*phase,y=upper+rise*Math.abs(2*phase-1);
  const up=phase<=.5;
  const originX=up?start:mid,originY=up?lower:upper;
  const radius=(up?phase:phase-.5)*duration*scale;
  const arc=(ax:number,ay:number,r:number)=>{
    ctx.beginPath();ctx.arc(ax,ay,r,0,tau);
  };
  const line=(ax:number,ay:number,bx:number,by:number)=>{
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  };
  function halo(ax:number,ay:number,r:number,color:string){
    const glow=ctx.createRadialGradient(ax,ay,0,ax,ay,r);
    glow.addColorStop(0,color);glow.addColorStop(1,"#62bbff00");
    ctx.fillStyle=glow;ctx.fillRect(ax-r,ay-r,r*2,r*2);
  }
  ctx.clearRect(0,0,w,h);
  ctx.save();
  halo(mid,h/2,Math.min(w,h)*.65,"#4888c21c");

  // A sparse field of registration points. Change grid resolution as the
  // camera zooms out, keeping the horizontal and vertical intervals equal.
  const grid=scale*.05*2**Math.ceil(Math.log2(16/(scale*.05)));
  ctx.fillStyle="#9fcaff30";
  for(let a=mid-grid*Math.floor(mid/grid);a<w;a+=grid)
    for(let b=h/2-grid*Math.floor(h/(2*grid));b<h;b+=grid)
      ctx.fillRect(a-.65,b-.65,1.3,1.3);

  if(front && radius>0) {
    const rim=ctx.createRadialGradient(originX,originY,0,originX,originY,radius);
    rim.addColorStop(0,"#5092c500");rim.addColorStop(.66,"#5092c50a");
    rim.addColorStop(.98,"#78caff22");rim.addColorStop(1,"#78caff36");
    arc(originX,originY,radius);ctx.fillStyle=rim;ctx.fill();
    ctx.strokeStyle="#76bdeb8c";ctx.lineWidth=1;ctx.stroke();
  }

  // The faint bars mark the positions of the mirrors at each event.
  const bar=(cx:number,cy:number,top:boolean,active:boolean)=>{
    const sign=top?-1:1;
    const l=cx-breadth/2,r=cx+breadth/2;
    if(!active) {
      ctx.lineWidth=1.25;ctx.strokeStyle="#829cba97";line(l,cy,r,cy);
      return;
    }
    const metal=ctx.createLinearGradient(cx,cy,cx,cy+sign*7);
    metal.addColorStop(0,"#eeffff");metal.addColorStop(.35,"#8abbdf");
    metal.addColorStop(.5,"#3e5b7d");metal.addColorStop(1,"#162032");
    ctx.fillStyle=metal;ctx.fillRect(l,cy,breadth,sign*7);
    ctx.strokeStyle="#bfe2ff";ctx.lineWidth=1;line(l,cy,r,cy);
  };
  ctx.lineWidth=1;ctx.strokeStyle="#9fcaff26";ctx.setLineDash([2,5]);
  line(start-breadth/2,upper,end+breadth/2,upper);
  line(start-breadth/2,lower,end+breadth/2,lower);
  ctx.setLineDash([]);
  bar(start,lower,false,false);bar(mid,upper,true,false);bar(end,lower,false,false);

  // Plot the complete path under the brighter completed section. Round-trip
  // legs occupy the same line when the observer travels with the clock.
  ctx.lineCap="round";
  ctx.setLineDash([4,6]);ctx.lineWidth=1.5;ctx.strokeStyle="#9fcaffb0";
  line(start,lower,mid,upper);
  if(run>0)line(mid,upper,end,lower);
  ctx.setLineDash([]);
  ctx.save();
  ctx.shadowColor="#69bcff";ctx.shadowBlur=7;
  ctx.lineWidth=1.8;ctx.strokeStyle="#91cdff";
  if(!up)line(start,lower,mid,upper);
  line(originX,originY,x,y);
  const last=Math.min(radius,Math.max(32,scale*.18));
  if(last>0) {
    const bx=x-last*beta,by=y+(up?1:-1)*last/factor;
    const tail=ctx.createLinearGradient(bx,by,x,y);
    tail.addColorStop(0,"#a0d7ff00");tail.addColorStop(1,"#f2fcff");
    ctx.strokeStyle=tail;ctx.lineWidth=3;line(bx,by,x,y);
  }
  ctx.restore();
  bar(x,upper,true,true);bar(x,lower,false,true);

  // Local coordinate times, read from synchronized clocks at the three
  // events. Combine the labels where departure and return coincide.
  const small=w<380;
  ctx.font=(small?11:12)+"px Plex,monospace";
  const label=(t:string,px:number,py:number)=>{
    const edge=ctx.measureText(t).width/2+4;
    ctx.textAlign="center";ctx.fillStyle="#c3d8ec";
    ctx.fillText(t,Math.max(edge,Math.min(px,w-edge)),py);
  };
  label(seconds(duration/2),mid,upper-20);
  if(run<(small?88:110))label("0 → "+seconds(duration),mid,lower+31);
  else {
    label(seconds(0),start,lower+31);
    label(seconds(duration),end,lower+31);
  }
  ctx.fillStyle="#ceeaff";
  for(const [ax,ay] of [[start,lower],[mid,upper],[end,lower]]) {
    arc(ax,ay,2.5);ctx.fill();
  }
  // A compact luminous packet with soft diffraction spikes.
  halo(x,y,45,"#339eff46");halo(x,y,17,"#80caffaa");
  ctx.strokeStyle="#d3f2ffbf";ctx.lineWidth=.8;
  line(x-13,y,x+13,y);line(x,y-11,x,y+11);
  ctx.fillStyle="#f6ffff";arc(x,y,4.2);ctx.fill();
  ctx.restore();
}

export function relativityLab(root:HTMLElement):()=>void {
  root.innerHTML=`
    <div class="relab">
      <div class="relab-shell">
        <div class="relab-clock">
          <div class="relab-tools">
            <div role="group" aria-label="Reference frame">
              <button type="button" data-frame="lab" aria-pressed="true">Laboratory</button>
              <button type="button" data-frame="clock" aria-pressed="false">On board</button>
            </div>
            <button type="button" class="relab-front" aria-pressed="true">Wavefront</button>
          </div>
          <canvas class="relab-plot" role="img"></canvas>
          <div class="relab-transport">
            <button type="button" class="relab-play" aria-label="Play light clock">${icon("play")}</button>
            <input class="relab-phase" type="range" min="0" max="1000" value="370" step="1" aria-label="Position in one tick">
            <span class="relab-time" aria-hidden="true"></span>
          </div>
        </div>
        <section class="relab-info" aria-labelledby="relab-title">
          <h3 id="relab-title">Light clock</h3>
          <p class="relab-copy"></p>
          <div class="relab-label"><label for="relab-speed">Relative speed</label><span class="relab-velocity"></span></div>
          <input id="relab-speed" class="relab-speed" type="range" min="0" max="0.99" step="0.01" value="0.8" aria-label="Relative speed as a fraction of light speed">
          <dl class="relab-table">
            <div><dt>Lorentz factor γ</dt><dd class="relab-gamma"></dd></div>
            <div><dt>One tick on board</dt><dd>1.000 s</dd></div>
            <div><dt>One tick in lab time</dt><dd class="relab-labtime"></dd></div>
            <div><dt>Clock travel in lab</dt><dd class="relab-travel"></dd></div>
          </dl>
          <p class="relab-units">Mirror gap 0.5 light-seconds (ls)</p>
          <p class="relab-status sr" role="status"></p>
        </section>
      </div>
      <details class="relab-method">
        <summary>Time dilation and reference frames</summary>
        <p>A pulse crosses the vacuum gap L, reflects and returns. Both events at the lower mirror occur at one place in the clock frame, so its tick measures proper time Δτ = 2L/c. The gap lies perpendicular to the motion and stays the same in both frames.</p>
        <p>In the laboratory each leg forms a right triangle. The clock moves vΔt/2 horizontally as the pulse travels cΔt/2 diagonally. Thus (cΔt/2)² = L² + (vΔt/2)². Solving gives Δt = γΔτ, with γ = 1/√(1 − v²/c²). The lower mirror travels vΔt per tick in the lab.</p>
        <p>Switching frames preserves the selected event on the pulse path. Times at the mirrors use clocks synchronized in the selected frame. The moving bars show the mirrors now, the faint marks show the three events and the circle traces the distance light could travel from the last bounce or launch in free space.</p>
        <p>This is an idealized coordinate diagram. The view fits one tick to the screen using equal distance scales on both axes. Mirror lengths contract by 1/γ in the lab, with a minimum drawn width for visibility. Playback slows time equally in either frame. Changing speed selects another constant-velocity experiment. Gravity, acceleration and visual signal delays are omitted.</p>
      </details>
    </div>`;
  const get=(name:string)=>root.querySelector<HTMLElement>(".relab-"+name)!;
  const canvas=get("plot") as HTMLCanvasElement;
  const ctx=canvas.getContext("2d")!;
  const speed=get("speed") as HTMLInputElement;
  const slider=get("phase") as HTMLInputElement;
  const frames=root.querySelectorAll<HTMLButtonElement>("[data-frame]");
  const play=get("play"),front=get("front"),time=get("time");
  let lab=true,showFront=true,phase=slider.valueAsNumber/1000;
  let width=0,height=0,frame=0,previous=0;
  const beta=()=>lab?speed.valueAsNumber:0;
  function draw() {
    if(width && height)drawClock(ctx,width,height,beta(),phase,showFront);
    const elapsed=seconds(phase*period*gamma(beta()));
    time.textContent=elapsed;
    slider.value=String(Math.round(1000*phase));
    slider.style.setProperty("--level",phase*100+"%");
    slider.setAttribute("aria-valuetext",elapsed+(lab?" in the laboratory":" on board")+
      (phase<.5?", outbound":phase===.5?", reflection":phase<1?", returning":", tick complete"));
  }
  function refresh() {
    const v=speed.valueAsNumber,factor=gamma(v);
    const velocity=v.toFixed(2)+" c";
    get("velocity").textContent=velocity;
    speed.style.setProperty("--level",100*v/Number(speed.max)+"%");
    speed.setAttribute("aria-valuetext",v.toFixed(2)+" times the speed of light");
    get("gamma").textContent=factor.toFixed(3);
    get("labtime").textContent=seconds(period*factor);
    get("travel").textContent=(v*period*factor).toFixed(3)+" ls";
    get("copy").textContent=!v?
      "Both frames coincide. Light travels vertically between the mirrors and returns in one second.":
      lab?"The mirrors move to the right. Light follows a longer path at the same speed c, so a tick takes longer in the lab.":
      "The mirrors are at rest on board. Light retraces its path at speed c. The clock measures one second between launch and return.";
    canvas.setAttribute("aria-label",(lab?"Laboratory":"Clock")+" frame. A light pulse travels "+
      (beta()?"diagonally":"vertically")+" up to the upper mirror in "+seconds(period*gamma(beta())/2)+
      " and back to the lower mirror at "+seconds(period*gamma(beta()))+".");
    get("status").textContent=(lab?"Laboratory":"On board")+". One tick lasts "+
      seconds(period)+" on board and "+seconds(period*factor)+" in the lab.";
    draw();
  }
  function stop() {
    cancelAnimationFrame(frame);frame=0;previous=0;
    play.innerHTML=icon("play");
    play.setAttribute("aria-label",phase===1?"Replay light clock":"Play light clock");
  }
  function tick(now:number) {
    if(previous)phase=Math.min(1,phase+(now-previous)/(3000*period*gamma(beta())));
    previous=now;draw();
    if(phase<1)frame=requestAnimationFrame(tick);
    else stop();
  }
  play.onclick=()=>{
    if(frame){stop();return;}
    if(phase===1)phase=0;
    play.innerHTML=icon("pause");
    play.setAttribute("aria-label","Pause light clock");
    frame=requestAnimationFrame(tick);
  };
  for(const button of frames)button.onclick=()=>{
    lab=button.dataset.frame==="lab";
    for(const choice of frames)choice.setAttribute("aria-pressed",String(choice===button));
    refresh();
  };
  front.onclick=()=>{
    showFront=!showFront;
    front.setAttribute("aria-pressed",String(showFront));draw();
  };
  slider.oninput=()=>{phase=slider.valueAsNumber/1000;stop();draw();};
  speed.oninput=()=>{stop();refresh();};
  const observer=new ResizeObserver(()=>{
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width || !height)return;
    const ratio=Math.min(2.5,window.devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);draw();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange",stop);
  refresh();
  return ()=>{
    stop();
    observer.disconnect();
    document.removeEventListener("visibilitychange",stop);
  };
}
