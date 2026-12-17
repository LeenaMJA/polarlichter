import { icon } from "./icons";

type XY = { x:number; y:number };
type Trail = { head:XY; tail:XY };
type Ctx = CanvasRenderingContext2D;
const tau=Math.PI*2;
function sequence(seed:number) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

// Seeded synthetic observations. Displace each line perpendicular to its
// original direction. Fit the same quantized endpoints shown in the table.
function shower(rand:()=>number):Trail[] {
  const origin={x:.28+.44*rand(),y:.25+.2*rand()};
  const phase=rand()*tau;
  return Array.from({length:7},(_,i)=>{
    const angle=phase+tau*(i+.4*(rand()-.5))/7;
    const u=Math.cos(angle),v=Math.sin(angle),offset=(rand()-.5)*.026;
    const x=origin.x-v*offset,y=origin.y+u*offset;
    const limit=Math.min(((u>0?.94:.06)-x)/u,((v>0?.66:.05)-y)/v);
    const end=limit*(.85+rand()*.14);
    const at=(r:number)=>({x:+(x+u*r).toFixed(4),y:+(y+v*r).toFixed(4)});
    return {head:at(end),tail:at(end*(.47+rand()*.14))};
  });
}

// The signed perpendicular distance to a line with unit normal (a,b)
// is ax + by − c. Solve the two normal equations for the minimum of Σd².
export function fitRadiant(trails:Trail[]) {
  let xx=0,xy=0,yy=0,xc=0,yc=0;
  const lines=trails.map(({head,tail})=>{
    const dx=head.x-tail.x,dy=head.y-tail.y;
    const length=Math.hypot(dx,dy);
    if(!length) throw new RangeError("A trail needs two distinct endpoints.");
    const a=-dy/length,b=dx/length,c=a*tail.x+b*tail.y;
    xx+=a*a;xy+=a*b;yy+=b*b;xc+=a*c;yc+=b*c;
    return {a,b,c};
  });
  const det=xx*yy-xy*xy;
  if(det<=1e-12*trails.length**2) throw new RangeError("Parallel trails cannot locate a radiant.");
  const x=(yy*xc-xy*yc)/det,y=(xx*yc-xy*xc)/det;
  const rms=Math.sqrt(lines.reduce((sum,{a,b,c})=>sum+(a*x+b*y-c)**2,0)/lines.length);
  return {x,y,rms};
}

function landscape(c:Ctx,w:number,h:number,seed:number) {
  const rand=sequence(seed);
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [i,colour] of ["#030916","#0c1b36","#204267","#6796a3","#f6ba8e"].entries())
    sky.addColorStop(i*.21,colour);
  c.fillStyle=sky;
  c.fillRect(0,0,w,h);
  function star(x:number,y:number,r:number,color:string) {
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(x:number,y:number,r:number,color:string) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"transparent");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // A mottled band of dust and light behind the long exposure.
  c.save();
  c.globalCompositeOperation="lighter";
  c.globalAlpha=Math.min(.9,w/h*.4);
  const band=(y:number)=>w*(.36+.5*y/h+.045*Math.sin(7*y/h));
  for(let j=0;j<235;j++) {
    const y=(.04+rand()*.8)*h;
    glow(band(y)+w*(rand()-.5)*.24,y,Math.min(y,h*(.04+rand()*.19)),j%4?"#adc6fc09":"#ef9a9e10");
  }
  for(let i=0;i<w*h*.024;i++) {
    const y=rand()*h*.82;
    const x=i%2 ? w*rand():band(y)+(rand()+rand()+rand()-1.5)*w*.137;
    const r=.15+rand()**14*1.09;
    c.globalAlpha=(.28+rand()*.67)*(1-y/h*.9);
    if(r>1.16 && i%7===0) {
      glow(x,y,14,"#b5e6ff8a");
      c.fillStyle="#cce5ffcd";
      c.fillRect(x-.33,y-4,.66,8);
      c.fillRect(x-4,y-.33,8,.66);
    }
    star(x,y,r,i%4?"#d4e4ff":"#ffcd93");
  }
  c.restore();

  // Several receding ridgelines with broken, moonlit rock faces.
  for (let j=0;j<3;j++) {
    const ridge=(x:number)=>h*(.757+j*.037+.024*Math.sin(11*x/w+j)
      -.038*Math.abs(Math.sin(17*x/w+j*4))+.026*Math.cos(7*x/w+j*4));
    const colour=["#465770","#293b54","#15273d"][j];
    let noise=0;
    for(let x=0;x<w;x++) {
      noise=noise*.88+rand()*2-1;
      const y=Math.max(h*.68,ridge(x)+noise);
      c.fillStyle=colour;
      c.fillRect(x,y,1,h-y);
      if(!j && ridge(x-1)<y) {
        c.fillStyle="#d8dbdf75";
        c.fillRect(x,y,1,rand()**2*h*.016);
      }
    }
  }
  // The water is darker than the horizon and catches a few streaks of light.
  const lake=c.createLinearGradient(0,.84*h,0,h);
  lake.addColorStop(0,"#608191");lake.addColorStop(1,"#07172b");
  c.fillStyle=lake;c.fillRect(0,h*.84,w,h*.16);
  for(let i=0;i<w*2;i++) {
    const x=w*rand(),t=rand();
    c.fillStyle=i%5?"#0b233a77":"#f7d4ab55";
    c.fillRect(x,(.84+.16*t)*h,(4+15*t)*rand(),.3+rand()*.7);
  }
  function pine(x:number,y:number,height:number) {
    const top=y-height;
    c.fillRect(x-height*.009,top+height*.08,.018*height,height*.92);
    c.fillRect(x-.38,top,.76,height*.12);
    for(const side of [-1,1]) {
      for(let t=.02;t<.93;t+=.012+rand()*.026) {
        const span=height*(.004+t*.168)*(.48+rand()*.52)*side;
        const base=top+height*t;
        c.beginPath(); c.moveTo(x,base-height*.038);
        for(let k=1;k<=6;k++)
          c.lineTo(x+span*k/6,base+height*(.012*k+rand()*.036-.03));
        c.lineTo(x,base+height*.062);
        c.fill();
      }
    }
  }
  // Leave the middle of the lake open between two forested headlands.
  for (let j=0;j<2;j++) {
    c.fillStyle=j?"#050c16":"#0b1b2e";
    for(let x=0;x<w;x+=1.5) {
      const side=Math.abs(x/w-.52)*2;
      const y=h*((j?1.24:.97)-side*(j?.38:.16)+.011*Math.sin(x*.042+j));
      if(y>h) continue;
      c.fillRect(x,y,2,h-y);
      if(rand()<.32) pine(x,y+3,h*(.016+rand()**3*(j?.17:.088)*side));
    }
  }
  pine(.04*w,h*1.035,h*.492);
  pine(.965*w,h*1.05,h*.405);
}

function meteor(c:Ctx,head:XY,tail:XY,colour:string,scale:number) {
  c.save();
  c.translate(head.x,head.y);
  c.rotate(Math.atan2(tail.y-head.y,tail.x-head.x));
  const length=Math.hypot(tail.y-head.y,tail.x-head.x);
  c.globalCompositeOperation="lighter";
  c.lineCap="round";
  for(const width of [9,4,1.55]) {
    const g=c.createLinearGradient(0,0,length,0);
    g.addColorStop(0,width<2?"#fff6dc":colour);
    g.addColorStop(.38,colour);
    g.addColorStop(1,"transparent");
    c.globalAlpha=width>5?.09:width>2?.27:1;
    c.strokeStyle=g;c.lineWidth=width*scale;
    c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke();
  }
  const halo=c.createRadialGradient(0,0,0,0,0,14*scale);
  halo.addColorStop(0,"white");halo.addColorStop(.18,colour+"79");halo.addColorStop(1,"transparent");
  c.fillStyle=halo;c.fillRect(-20*scale,-20*scale,40*scale,40*scale);
  c.restore();
}

export function meteorLab(root:HTMLElement):()=>void {
  root.innerHTML=`
    <figure class="meteorlab">
      <div class="meteorlab-shell">
        <button type="button" class="meteorlab-sky" aria-label="Estimate the meteor radiant" aria-describedby="meteorlab-hint">
          <canvas aria-hidden="true"></canvas>
        </button>
        <div class="meteorlab-tools">
          <button type="button" class="meteorlab-fit" aria-pressed="false">Fit radiant</button>
          <button type="button" class="meteorlab-next">New sky ${icon("arrow")}</button>
        </div>
        <p class="meteorlab-status" role="status" aria-atomic="true"></p>
      </div>
      <figcaption>
        <p id="meteorlab-hint">Trace seven simulated trails back from their bright tips. Click to place the crosshair or use arrow keys. Hold Shift for finer steps. Enter toggles the fit.</p>
        <details class="meteorlab-model">
          <summary>Trail coordinates and method</summary>
          <p>The radiant is the apparent origin of nearly parallel meteor paths. Each simulated line has a small random sideways shift, so the lines need not meet at one point.</p>
          <p>Both axes run from 0 to 1, right and down from the top left. The fit minimizes the sum of squared perpendicular distances to the extended lines in this unit square, independent of screen size.</p>
          <p>The RMS residual is the square root of the mean squared distance. Your offset measures the distance from the crosshair to the fit. Neither quantity gives an angular uncertainty. A real image needs a calibrated sky projection.</p>
          <table>
            <caption>Simulated endpoints in normalized coordinates</caption>
            <thead><tr><th scope="col">Trail</th><th scope="col">Tail x</th><th scope="col">Tail y</th><th scope="col">Tip x</th><th scope="col">Tip y</th></tr></thead>
            <tbody class="meteorlab-data"></tbody>
          </table>
        </details>
      </figcaption>
    </figure>`;
  const find=(s:string)=>root.querySelector<HTMLElement>(".meteorlab-"+s)!;
  const canvas=root.querySelector("canvas")!;
  const sky=find("sky"),status=find("status"),fit=find("fit"),next=find("next");
  let seed=23971,traced=false,estimate:XY;
  let trails:Trail[],radiant:ReturnType<typeof fitRadiant>;
  const plot=document.createElement("canvas");
  let plotted=0;
  function paint() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(devicePixelRatio,2.5);
    const width=Math.round(w*scale),height=Math.round(h*scale);
    const px=(p:XY)=>({x:p.x*w,y:p.y*h});
    if (plotted!==seed || width!==canvas.width || height!==canvas.height) {
      plot.width=canvas.width=width;
      plot.height=canvas.height=height;
      const base=plot.getContext("2d")!;
      base.scale(width/w,height/h);
      landscape(base,w,h,seed);
      trails.forEach(({head,tail},i)=>meteor(base,px(head),px(tail),
        ["#92e9ff","#ffc183","#b5caff"][i%3],Math.min(1.32,.77+w*.00064)));
      plotted=seed;
    }
    const c=canvas.getContext("2d")!;
    c.drawImage(plot,0,0);
    c.save();
    c.scale(width/w,height/h);
    if(traced) {
      c.setLineDash([4,4]);
      c.lineWidth=1.2;
      c.strokeStyle="#dfebffd9";
      for(const {head,tail} of trails) {
        // Continue the actual measured line just past the fit. Drawing
        // directly to the fitted centre would hide the scatter.
        const dx=head.x-tail.x,dy=head.y-tail.y;
        const length=Math.hypot(dx,dy);
        const back=((tail.x-radiant.x)*dx+(tail.y-radiant.y)*dy)/length+.04;
        c.beginPath();
        c.moveTo((tail.x+.24*dx)*w,(tail.y+.24*dy)*h);
        c.lineTo((tail.x-back*dx/length)*w,(tail.y-back*dy/length)*h);
        c.stroke();
      }
      c.setLineDash([]);
      const r=px(radiant);
      c.beginPath();c.arc(r.x,r.y,8,0,tau);
      c.lineWidth=4;c.strokeStyle="#060b19";c.stroke();
      c.lineWidth=2;c.strokeStyle="#9fcaff";c.stroke();
    }
    const p=px(estimate);
    c.beginPath();
    c.moveTo(p.x-12,p.y);c.lineTo(p.x+12,p.y);
    c.moveTo(p.x,p.y-12);c.lineTo(p.x,p.y+12);
    c.lineWidth=4;c.strokeStyle="#060b19";c.stroke();
    c.lineWidth=1.8;c.strokeStyle="#fff";c.stroke();
    c.restore();
  }

  function update() {
    const coords=(p:XY)=>"("+p.x.toFixed(3)+", "+p.y.toFixed(3)+")";
    const offset=Math.hypot(estimate.x-radiant.x,estimate.y-radiant.y);
    status.dataset.offset=offset.toFixed(4);
    status.textContent="Estimate "+coords(estimate)+(traced?
      " · Fitted radiant "+coords(radiant)+" · RMS residual "+radiant.rms.toFixed(4)+" · Your offset "+offset.toFixed(4):"");
    fit.setAttribute("aria-pressed",String(traced));
    paint();
  }
  function newSky() {
    seed+=23971;
    trails=shower(sequence(seed));
    radiant=fitRadiant(trails);
    traced=false;
    estimate={x:.5,y:.35};
    find("data").innerHTML=trails.map(({tail,head},i)=>
      `<tr><th scope="row">${i+1}</th>${[tail.x,tail.y,head.x,head.y].map(n=>`<td>${n.toFixed(4)}</td>`).join("")}</tr>`
    ).join("");
    update();
  }
  function move(x:number,y:number) {
    const clamp=(v:number)=>Math.max(0,Math.min(1,Math.round(v*1000)/1000));
    estimate={x:clamp(x),y:clamp(y)};
    update();
  }
  function toggleFit() {
    traced=!traced;
    update();
  }
  sky.onclick=e=>{
    if(e.detail===0) return toggleFit();
    const rect=sky.getBoundingClientRect();
    move((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
  };
  sky.onkeydown=e=>{
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    const step=e.shiftKey?.001:.01;
    const dx=e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0;
    const dy=e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0;
    if(!dx&&!dy) return;
    e.preventDefault();
    move(estimate.x+dx,estimate.y+dy);
  };
  fit.onclick=toggleFit;
  next.onclick=e=>{
    newSky();
    if(e.detail===0) sky.focus();
  };
  const observer=new ResizeObserver(paint);
  newSky();
  observer.observe(canvas);
  return ()=>{
    observer.disconnect();
    plot.width=plot.height=0;
    root.replaceChildren();
  };
}
