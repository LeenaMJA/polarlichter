import { icon } from "./icons";

type XY = { x:number; y:number };
type Trail = { head:XY; tail:XY };
type Ctx = CanvasRenderingContext2D;
const tau=Math.PI*2;
const letters=["A","B","C"];
function sequence(seed:number) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}

// The projected paths of parallel grains meet at a vanishing point. Use
// fractions of the frame so resizing preserves each line and its intersection.
function shower(origin:XY, markers:XY[], rand:()=>number) {
  const trails:Trail[]=[];
  const angles:number[]=[];
  for (let i=0;i<900 && trails.length<7;i++) {
    const angle=rand()*tau;
    if (angles.some(a=>Math.cos(a-angle)>.968)) continue;
    const u=Math.cos(angle),v=Math.sin(angle);
    const max=Math.min((u>0?.94-origin.x:.06-origin.x)/u,(v>0?.66-origin.y:.057-origin.y)/v);
    if (max<.206) continue;
    const end=max*(.74+rand()*.25), start=Math.max(.106,end*(.46+rand()*.22));
    if(end-start<.092) continue;
    // Leave space around every tappable marker, including along a traced path.
    if(markers.some(p=>{
      if (p===origin) return false;
      const dx=p.x-origin.x,dy=p.y-origin.y;
      const t=Math.min(end,Math.max(0,u*dx+v*dy));
      return Math.hypot(dx-u*t,dy-v*t)<.101;
    })) continue;
    const at=(r:number)=>({x:origin.x+u*r,y:origin.y+v*r});
    trails.push({head:at(end),tail:at(start)});
    angles.push(angle);
  }
  return trails;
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
        <div class="meteorlab-head">
          <span class="meteorlab-round"></span>
          <strong id="meteorlab-prompt">Where do the trails meet?</strong>
        </div>
        <div class="meteorlab-sky" role="group" aria-labelledby="meteorlab-prompt" aria-describedby="meteorlab-hint">
          <canvas aria-hidden="true"></canvas>
          ${letters.map(l=>`<button type="button" class="meteorlab-point" data-point="${l}">${l}</button>`).join("")}
        </div>
        <div class="meteorlab-tools">
          <button type="button" class="meteorlab-trace" aria-pressed="false">${icon("map")} Trace paths</button>
          <button type="button" class="meteorlab-next">New sky ${icon("arrow")}</button>
        </div>
        <p class="meteorlab-status" role="status" aria-atomic="true"></p>
      </div>
      <figcaption>
        <p id="meteorlab-hint">Tap a marker or use the arrow keys and Enter. Trace paths reveals the answer.</p>
        <details><summary>Text clues</summary><p class="meteorlab-clue"></p></details>
        <p class="meteorlab-note">Illustrative composite of several meteors. The stars, landscape, trail lengths and timing are simulated.</p>
      </figcaption>
    </figure>`;
  const find=(s:string)=>root.querySelector<HTMLElement>(".meteorlab-"+s)!;
  const canvas=root.querySelector("canvas")!;
  const points=Array.from(root.querySelectorAll<HTMLButtonElement>(".meteorlab-point"));
  const status=find("status"), trace=find("trace"), next=find("next");
  let round=0,answer=-1,traced=false,found=false,seed=0;
  let markers:XY[]=[],trails:Trail[]=[];
  const plot=document.createElement("canvas");
  let plotted=0;
  function paint() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(devicePixelRatio,2.5);
    const width=Math.round(w*scale),height=Math.round(h*scale);
    const px=(p:XY)=>({x:p.x*w,y:p.y*h});
    if (plotted!==round || width!==canvas.width || height!==canvas.height) {
      plot.width=canvas.width=width;
      plot.height=canvas.height=height;
      const base=plot.getContext("2d")!;
      base.scale(width/w,height/h);
      landscape(base,w,h,seed);
      trails.forEach(({head,tail},i)=>meteor(base,px(head),px(tail),
        ["#92e9ff","#ffc183","#b5caff"][i%3],Math.min(1.32,.77+w*.00064)));
      plotted=round;
    }
    const c=canvas.getContext("2d")!;
    c.drawImage(plot,0,0);
    if(!traced) return;
    const origin=px(markers[answer]);
    c.save();
    c.scale(width/w,height/h);
    c.setLineDash([4,4]);
    c.lineWidth=1.4;
    c.strokeStyle="#ffe39ee8";
    for(const {head,tail} of trails) {
      const a=px(head),b=px(tail);
      c.beginPath(); c.moveTo(origin.x,origin.y);
      c.lineTo(a.x*.26+b.x*.74,a.y*.26+b.y*.74); c.stroke();
    }
    c.restore();
  }

  function showPaths(on:boolean) {
    traced=on;
    trace.setAttribute("aria-pressed",String(on));
    points[answer].classList.toggle("meteorlab-answer",found || on);
    paint();
  }
  function explain() {
    status.textContent=(found?"You found it. ":"")+"The radiant is "+letters[answer]+
      ". The grains travel on nearly parallel paths. Perspective makes them appear to spread out from one point.";
  }
  function choose(i:number) {
    if (found) return;
    if(i===answer) {
      found=true;
      points.forEach(b=>b.setAttribute("aria-disabled","true"));
      showPaths(true);
      explain();
    } else {
      const d=markers[i].y>markers[answer].y?"higher":"lower";
      const side=markers[i].x>markers[answer].x?"left":"right";
      status.textContent=letters[i]+" misses the intersection. Try "+d+" and to the "+side+".";
      points[i].classList.add("meteorlab-miss");
    }
  }
  function newSky() {
    seed=Math.floor(Math.random()*4294967296);
    const rand=sequence(seed);
    const previous=answer;
    answer=previous<0 ? Math.floor(rand()*3) : (previous+1+Math.floor(rand()*2))%3;
    round++;found=false;
    const rows=[0,1,2];
    const rowNames=["upper","middle","lower"];
    markers=points.map((point,i)=>{
      const row=rows.splice(Math.floor(rand()*rows.length),1)[0];
      const x=.195+.305*i+(rand()-.5)*.052,y=.188+.178*row+(rand()-.5)*.05;
      point.style.left=x*100+"%";
      point.style.top=y*100+"%";
      point.classList.remove("meteorlab-answer","meteorlab-miss");
      point.removeAttribute("aria-disabled");
      point.setAttribute("aria-label",letters[i]+", "+rowNames[row]+" row, "+["left","centre","right"][i]);
      return {x,y};
    });
    const origin=markers[answer];
    trails=shower(origin,markers,rand);
    const row=markers.filter(p=>p.y<origin.y).length;
    find("clue").textContent=points.map(p=>p.getAttribute("aria-label")+".").join(" ")+
      " Tracing the streaks back leads "+["above both other markers","between the upper and lower rows","below both other markers"][row]+".";
    find("round").textContent="Sky "+String(round).padStart(2,"0");
    status.textContent="Follow the "+trails.length+" streaks back from their bright tips along their fading tails. Choose A, B or C.";
    showPaths(false);
  }
  points.forEach((point,i)=>{
    point.onclick=()=>choose(i);
    point.onkeydown=e=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
      e.preventDefault();
      const order=[...points];
      if(e.key==="ArrowUp" || e.key==="ArrowDown")order.sort((a,b)=>a.offsetTop-b.offsetTop);
      const step=e.key==="ArrowUp" || e.key==="ArrowLeft"?-1:1;
      order[(order.indexOf(point)+step+3)%3].focus();
    };
  });
  trace.onclick=()=>{
    showPaths(!traced);
    if(traced || found) explain();
    else status.textContent="Follow each fading tail in a straight line until the paths cross. Choose that point.";
  };
  next.onclick=e=>{
    newSky();
    if(e.detail===0) points[0].focus();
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
