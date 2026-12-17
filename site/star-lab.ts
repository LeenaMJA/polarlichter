import { stars } from "./sky";
import rows from "./stars.json";

// The catalogue supplies the same names, IDs and colour palette. Read B−V from
// the original row so a missing colour never becomes a measured value.
const standardDistance = 10 * 3.26156; // 10 parsecs, in light-years
const sample = stars.flatMap(({id,name,mag,distance,color},i) => {
  const bv = rows[i][4];
  if (!distance || typeof bv !== "number") return [];
  const absolute = mag - 5 * Math.log10(distance / standardDistance);
  return [{id,name,mag,distance,color,bv,absolute}];
});
type Star = typeof sample[number];
const examples = ["32349","24436","27989","69673"].map(id=>sample.find(s=>s.id===id)!);
const total = sample.length.toLocaleString("en-CA");
const multiple = (value:number) => value.toLocaleString("en-CA",{maximumSignificantDigits:3})+"×";
const signed = (value:number, digits=2) => value.toFixed(digits).replace("-","−");

// Reuse a small sprite for each colour, even when all the stars are moving.
function point(color:string) {
  const image=document.createElement("canvas");
  image.width=image.height=44;
  const c=image.getContext("2d")!;
  const glow=c.createRadialGradient(22,22,0,22,22,22);
  glow.addColorStop(0,color);
  glow.addColorStop(.18,color+"ed");
  glow.addColorStop(.26,color+"50");
  glow.addColorStop(.55,color+"18");
  glow.addColorStop(1,color+"00");
  c.fillStyle=glow;
  c.fillRect(0,0,44,44);
  return image;
}

export function starLab(root:HTMLElement):()=>void {
  root.innerHTML=`
    <div class="starlab">
      <div class="starlab-shell">
        <div class="starlab-graph">
          <div class="starlab-mode" role="group" aria-label="Compare star brightness">
            <button type="button" data-view="absolute">Equal distance · 10 pc</button>
            <button type="button" data-view="apparent">From Earth</button>
          </div>
          <div class="starlab-plot"><canvas role="img"></canvas></div>
          <div class="starlab-picks" role="group" aria-label="Example stars">
            ${examples.map(s=>`<button type="button" data-hip="${s.id}">${s.name}</button>`).join("")}
          </div>
        </div>
        <div class="starlab-info">
          <label class="starlab-picker">
            <span class="starlab-label">Select from ${total} stars</span>
            <span class="starlab-name" aria-hidden="true"></span>
            <select class="starlab-select"></select>
          </label>
          <div class="starlab-distance"></div>
          <dl class="starlab-table">
            <div><dt>Apparent magnitude</dt><dd class="starlab-app"></dd></div>
            <div><dt>Absolute magnitude</dt><dd class="starlab-abs"></dd></div>
            <div><dt>Colour index (B−V)</dt><dd class="starlab-bv"></dd></div>
          </dl>
          <div class="starlab-rank"></div>
          <label class="starlab-picker starlab-relative">
            <span>Relative to</span>
            <span class="starlab-refname" aria-hidden="true"></span>
            <select class="starlab-reference" aria-label="Reference star"></select>
          </label>
          <dl class="starlab-table">
            <div><dt>V-band flux</dt><dd class="starlab-flux"></dd></div>
            <div><dt>V-band luminosity</dt><dd class="starlab-luminosity"></dd></div>
          </dl>
          <p role="status" aria-atomic="true" class="sr"></p>
          <div class="starlab-links">
            <button type="button" class="starlab-swap">Swap stars</button>
          </div>
        </div>
      </div>
      <details class="starlab-method">
        <summary>Photometry, assumptions and sample limits</summary>
        <p>Select a point or a catalogue name. A circle marks the target and a diamond marks the reference. Lower magnitudes are brighter. The horizontal axis is the difference between blue and visual magnitudes, B−V. Smaller values generally indicate hotter surfaces.</p>
        <p>At a common distance of 10 parsecs, the main sequence slopes down toward cooler stars. Red giants lie above it because their large emitting areas can more than offset their lower surface temperatures.</p>
        <p>For distance <var>d</var> in parsecs, the estimated absolute magnitude is <var>M</var> = <var>m</var> − 5 log₁₀(<var>d</var>/10). Subtract the reference magnitude from the target magnitude. The flux ratio is 10<sup>−0.4 Δm</sup> and the luminosity ratio is 10<sup>−0.4 ΔM</sup>. Both describe the visual band alone. Ratios use the unrounded magnitude differences.</p>
        <p>This filtered adaptation of <a href="https://www.astronexus.com/projects/hyg" target="_blank" rel="noopener">HYG 4.2</a> by David Nash / Astronomy Nexus (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>) ends at apparent magnitude 5.4 and favours nearby or luminous stars. ${stars.length-sample.length} entries lack a usable distance or colour. The model uses approximate distances and ignores interstellar extinction, which can make remote stars appear fainter and redder. Plot colours are illustrative.</p>
      </details>
    </div>`;
  const get = (name:string) => root.querySelector<HTMLElement>(".starlab-"+name)!;
  const canvas = root.querySelector<HTMLCanvasElement>(".starlab-plot canvas")!;
  const ctx=canvas.getContext("2d")!;
  const select=get("select") as HTMLSelectElement;
  const reference=get("reference") as HTMLSelectElement;
  const modes=get("mode").querySelectorAll("button");
  const picks=get("picks").querySelectorAll("button");
  const sprites=new Map(Array.from(new Set(sample.map(s=>s.color)),color=>[color,point(color)]));
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let current=examples[0], comparison=examples[1], equal=true, blend=1, frame=0;
  const options=document.createDocumentFragment();
  for (const s of sample) options.append(new Option(s.name,s.id));
  reference.append(options.cloneNode(true));
  select.append(options);

  // The plot has fixed bounds in both views. Use the same transforms to
  // draw and hit-test the chart, including while switching distance scales.
  function scales() {
    const {width:w,height:h}=canvas.getBoundingClientRect();
    const left=w<400 ? 27 : 35, top=37, right=w-13, bottom=h-52;
    const x=(bv:number)=>left+(right-left)*(bv+.4)/3.4;
    const y=(mag:number)=>top+(bottom-top)*(mag+8)/16;
    const row=(s:Star)=>y(s.mag+(s.absolute-s.mag)*blend);
    return {w,h,left,top,right,bottom,x,y,row};
  }

  function draw() {
    const {w,h,left,top,right,bottom,x,y,row}=scales();
    if (!w || !h) return;
    const ratio=Math.min(2.5,window.devicePixelRatio || 1);
    const pw=Math.round(w*ratio), ph=Math.round(h*ratio);
    if (canvas.width!==pw || canvas.height!==ph) {
      canvas.width=pw;
      canvas.height=ph;
    }
    const c=ctx, small=w<400;
    c.setTransform(pw/w,0,0,ph/h,0,0);
    c.clearRect(0,0,w,h);
    const line=(ax:number,ay:number,bx:number,by:number)=>{
      c.beginPath(); c.moveTo(ax,ay); c.lineTo(bx,by); c.stroke();
    };
    const label=(str:string,ax:number,ay:number,align:CanvasTextAlign="left")=>{
      c.textAlign=align;
      c.fillText(str,ax,ay);
    };
    c.font=`500 ${small?12:13}px "DM Sans",sans-serif`;
    c.textBaseline="middle";
    c.fillStyle="#b1bcc9";
    label((equal?"Absolute":"Apparent")+" V magnitude",left,12);
    c.font=`${small?10:11}px Plex,monospace`;
    c.fillStyle="#98a5b5";
    c.lineWidth=1;
    c.strokeStyle="#242c36";
    for(let m=-8;m<=8;m+=2) {
      label(signed(m,0),left-7,y(m),"right");
      line(left,y(m),right,y(m));
    }
    for(let i=0;i<=3;i+=small?1:.5) {
      label(signed(i,i%1?1:0),x(i),bottom+15,"center");
      line(x(i),top,x(i),bottom);
    }
    c.font=`500 ${small?11:12}px "DM Sans",sans-serif`;
    label("B−V colour index",(left+right)/2,h-9,"center");

    // Source-over preserves the colour of dense clusters without saturating
    // the main sequence to white. Only the two selected stars get a halo.
    c.save();
    c.globalAlpha=small ? .51 : .63;
    const radius=Math.min(1.55,Math.max(.9,w/440));
    for (const s of sample) {
      c.fillStyle=s.color;
      c.beginPath();
      c.arc(x(s.bv),row(s),radius,0,2*Math.PI);
      c.fill();
    }
    c.restore();
    const px=x(current.bv), py=row(current), rx=x(comparison.bv), ry=row(comparison);
    // Use separate label positions when two stars lie close in the diagram.
    const annotations:{left:number;right:number;top:number;bottom:number}[]=[];
    function caption(name:string,cx:number,cy:number,color:string,primary:boolean) {
      c.save();
      c.font=`${primary?550:450} ${small?12:14}px "DM Sans",sans-serif`;
      const tw=c.measureText(name).width;
      const tx=Math.min(right-tw,Math.max(left,cx+tw+13>right?cx-tw-13:cx+13));
      const offset=cy<top+25?18:-18;
      const ty=[offset,-offset,offset*2,-offset*2].map(d=>cy+d).find(t=>
        t>=top+4 && t<=bottom-4 &&
        !annotations.some(a=>tx<a.right && tx+tw>a.left && t>=a.top && t<=a.bottom));
      if (ty!==undefined) {
        c.textAlign="left";
        c.lineWidth=4;
        c.lineJoin="round";
        c.strokeStyle="#080b10";
        c.strokeText(name,tx,ty);
        c.fillStyle=color;
        c.fillText(name,tx,ty);
        annotations.push({left:tx-5,right:tx+tw+5,top:ty-17,bottom:ty+17});
      }
      c.restore();
    }
    caption(current.name,px,py,"#a9cfff",true);
    if(comparison!==current) caption(comparison.name,rx,ry,"#e1e7ed",false);
    c.save();
    c.strokeStyle="#525e6b";
    c.fillStyle="#8c98a5";
    c.font=`${small?10:12}px "DM Sans",sans-serif`;
    c.setLineDash([2,4]);
    const region=(name:string,tx:number,ty:number,ax:number,ay:number)=>{
      const start=tx-c.measureText(name).width;
      if(start<=ax+8 || annotations.some(a=>a.right>=start && ty>=a.top && ty<=a.bottom))return;
      label(name,tx,ty,"right");
      line(ax,ay,start-6,ty);
    };
    if (blend===1) {
      region("Giants",right-3,y(1.6),x(1.56),y(-.65));
      region("Main sequence",right-3,y(5.8),x(.56),y(3.55));
    } else if (blend===0) {
      line(left,y(5.4),right,y(5.4));
      label("V = 5.4",right-4,y(6.6),"right");
    }
    c.restore();

    // Keep both outlines legible where the stellar sequence is dense.
    c.save();
    function outline(color:string, width:number) {
      c.strokeStyle="#080b10";
      c.lineWidth=width+3;
      c.stroke();
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke();
    }
    if(comparison!==current) {
      c.beginPath(); c.moveTo(rx,ry-8); c.lineTo(rx+8,ry); c.lineTo(rx,ry+8);
      c.lineTo(rx-8,ry);c.closePath();
      outline("#e1e7ed",1.25);
      c.drawImage(sprites.get(comparison.color)!,rx-11,ry-11,22,22);
    }
    c.beginPath(); c.arc(px,py,9,0,2*Math.PI);
    outline("#9fcaff",1.5);
    c.drawImage(sprites.get(current.color)!,px-13,py-13,26,26);
    c.restore();
  }

  function readout() {
    const s=current;
    select.value=s.id;
    reference.value=comparison.id;
    get("refname").textContent=comparison.name;
    for(const btn of modes) btn.setAttribute("aria-pressed",String((btn.dataset.view==="absolute")===equal));
    for(const btn of picks) btn.setAttribute("aria-pressed",String(btn.dataset.hip===s.id));
    get("name").textContent=s.name;
    get("distance").textContent="≈ "+(s.distance/3.26156).toLocaleString("en-CA",{maximumSignificantDigits:3})+" pc · "+s.distance.toLocaleString("en-CA")+" ly";
    get("app").textContent=signed(s.mag);
    get("abs").textContent=signed(s.absolute);
    get("bv").textContent=signed(s.bv,3);
    get("app").parentElement!.classList.toggle("is-plotted",!equal);
    get("abs").parentElement!.classList.toggle("is-plotted",equal);
    const value=(p:Star)=>equal?p.absolute:p.mag;
    const rank=1+sample.filter(p=>value(p)<value(s)).length;
    const view=equal?"at equal distance":"from Earth";
    get("rank").textContent="Rank "+rank.toLocaleString("en-CA")+" of "+total+" "+view;
    const flux=multiple(10**(-.4*(s.mag-comparison.mag)));
    const luminosity=multiple(10**(-.4*(s.absolute-comparison.absolute)));
    get("flux").textContent=flux;
    get("luminosity").textContent=luminosity;
    get("swap").toggleAttribute("disabled",s===comparison);
    const position=s.name+", magnitude "+signed(value(s))+" "+view+", B−V "+signed(s.bv,3)+".";
    root.querySelector('[role="status"]')!.textContent=position+" "+get("rank").textContent+
      ". Relative to "+comparison.name+", V-band flux "+flux+", V-band luminosity "+luminosity+".";
    canvas.setAttribute("aria-label","Colour–magnitude diagram of "+total+" stars. Bluer stars on the left, brighter stars at the top. "+
      (equal?"The main sequence slopes down and right. Giants sit above it. ":"Most stars cluster near the faint limit of 5.4. ")+position);
    draw();
  }

  function choose(star:Star) {
    current=star;
    readout();
  }
  reference.onchange=()=>{
    comparison=sample[reference.selectedIndex];
    readout();
  };
  get("swap").onclick=()=>{
    [current,comparison]=[comparison,current];
    readout();
  };
  select.onchange=()=>choose(sample[select.selectedIndex]);
  picks.forEach((b,i)=>b.onclick=()=>choose(examples[i]));
  canvas.onclick=event=>{
    const {x,row}=scales();
    let nearest=current,best=Infinity;
    for(const s of sample) {
      const d=(x(s.bv)-event.offsetX)**2+(row(s)-event.offsetY)**2;
      if (d<best) { best=d; nearest=s; }
    }
    choose(nearest);
  };
  modes.forEach(btn=>btn.onclick=()=>{
    const target=btn.dataset.view==="absolute";
    if(target===equal) return;
    cancelAnimationFrame(frame);
    equal=target;
    const from=blend, start=performance.now();
    function move(now:number) {
      const t=motion.matches?1:Math.min(1,Math.max(0,(now-start)/600));
      blend=t===1?Number(equal):from+(Number(equal)-from)*(.5-.5*Math.cos(Math.PI*t));
      draw();
      if (t<1) frame=requestAnimationFrame(move);
    }
    readout();
    move(start);
  });
  const resize=new ResizeObserver(draw);
  resize.observe(canvas);
  readout();
  document.fonts.addEventListener("loadingdone",draw);
  return ()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    document.fonts.removeEventListener("loadingdone",draw);
    root.replaceChildren();
  };
}
