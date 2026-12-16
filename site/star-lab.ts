import { icon } from "./icons";
import { stars } from "./sky";
import rows from "./stars.json";

// The atlas supplies the same names, IDs and colour palette. Read B−V from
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
            <button type="button" data-view="absolute">Equal distance</button>
            <button type="button" data-view="apparent">From Earth</button>
          </div>
          <div class="starlab-plot"><canvas role="img"></canvas></div>
          <div class="starlab-picks" role="group" aria-label="Example stars">
            ${examples.map(s=>`<button type="button" data-hip="${s.id}">${s.name}</button>`).join("")}
          </div>
        </div>
        <div class="starlab-info">
          <label class="starlab-picker">
            <span class="starlab-label">Browse ${total} stars</span>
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
          <p class="starlab-story"></p>
          <p role="status" aria-atomic="true" class="sr"></p>
          <a class="starlab-atlas">Find in star atlas ${icon("arrow")}</a>
        </div>
      </div>
      <p class="starlab-caption">Pick a dot or browse by name. Higher dots are brighter and have smaller magnitudes. Bluer stars generally have hotter surfaces. Equal distance puts every star about 32.6 light-years away.</p>
      <details class="starlab-method">
        <summary>Why do the dots form two bands?</summary>
        <p>Choose <strong>Equal distance</strong> to reveal the patterns. Stars fusing hydrogen in their cores form the sloping main sequence. Many red giants sit above it. Their huge surfaces let them shine brightly even at lower temperatures.</p>
        <p>The horizontal axis compares brightness through blue (B) and visual (V) filters. A smaller B−V value means a bluer star. Try comparing Rigel with Betelgeuse.</p>
      </details>
      <details class="starlab-method">
        <summary>Which stars are missing?</summary>
        <p>The atlas includes stars down to apparent magnitude 5.4, so nearby stars and luminous stars are overrepresented. The diagram skips ${stars.length-sample.length} entries missing colour or distance. Colours are illustrative. Distances and equal-distance magnitudes are approximate, with no correction for interstellar dust.</p>
      </details>
    </div>`;
  const get = (name:string) => root.querySelector<HTMLElement>(".starlab-"+name)!;
  const canvas = root.querySelector<HTMLCanvasElement>(".starlab-plot canvas")!;
  const ctx=canvas.getContext("2d")!;
  const select=get("select") as HTMLSelectElement;
  const modes=get("mode").querySelectorAll("button");
  const picks=get("picks").querySelectorAll("button");
  const sprites=new Map(Array.from(new Set(sample.map(s=>s.color)),color=>[color,point(color)]));
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  let current=examples[0], equal=true, blend=1, frame=0;
  const options=document.createDocumentFragment();
  for (const s of sample) options.append(new Option(s.name,s.id));
  select.append(options);

  // The plot has fixed bounds in both views. Use the same transforms to
  // draw and hit-test the chart, including while switching distance scales.
  function scales() {
    const {width:w,height:h}=canvas.getBoundingClientRect();
    const left=w<400 ? 29 : 38, top=34, right=w-13, bottom=h-53;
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
    c.fillStyle="#f4edd9";
    label("↑ Brighter",left,12);
    label((equal?"Absolute":"Apparent")+" magnitude",right,12,"right");
    c.font=`${small?11:12}px Plex,monospace`;
    c.fillStyle="#d4dcde";
    c.lineWidth=1;
    c.strokeStyle="#bdd5e526";
    for(let m=-8;m<=8;m+=2) {
      label(signed(m,0),left-7,y(m),"right");
      line(left,y(m),right,y(m));
    }
    for(let i=0;i<=3;i+=small?1:.5) {
      label(signed(i,i%1?1:0),x(i),bottom+15,"center");
      line(x(i),top,x(i),bottom);
    }
    // A continuous strip is a key for the discrete colours of the atlas.
    const strip=c.createLinearGradient(left,0,right,0);
    for(const [v,col] of [[0,"#95c8ff"],[.22,"#f0fcff"],[.42,"#fff1ce"],[.65,"#ffad79"],[1,"#ec8057"]] as const)
      strip.addColorStop(v,col);
    c.fillStyle=strip;
    c.fillRect(left,bottom+1,right-left,2);
    c.font=`500 ${small?12:13}px "DM Sans",sans-serif`;
    label("Bluer",left,h-12);
    label("B−V colour",(left+right)/2,h-12,"center");
    label("Redder",right,h-12,"right");

    c.save();
    c.globalCompositeOperation="lighter";
    c.globalAlpha=small ? .67 : .75;
    const size=Math.min(15,Math.max(8,w/42));
    for (const s of sample) c.drawImage(sprites.get(s.color)!,x(s.bv)-size/2,row(s)-size/2,size,size);
    c.restore();
    // Keep the region labels in empty space to the right of the data.
    c.save();
    c.strokeStyle="#d0dde399";
    c.fillStyle="#e3e9e9";
    c.font=`italic ${small?14:17}px Newsreader,serif`;
    c.setLineDash([3,4]);
    if (blend===1) {
      c.strokeStyle="#eed6bbaa";
      label("Giants",right-5,y(1.6),"right");
      line(x(1.56),y(-.65),right-(small?46:56),y(1.6));
      label("Main sequence",right-5,y(5.8),"right");
      line(x(.56),y(3.55),right-(small?98:119),y(5.8));
    } else if (blend===0) {
      line(left,y(5.4),right,y(5.4));
      label("Catalogue limit",right-5,y(6.6),"right");
    }
    c.restore();

    // A reticle follows the selected star. Its radius has no physical meaning.
    const px=x(current.bv), py=row(current);
    c.save();
    c.strokeStyle="#ffda87";
    c.lineWidth=1.5;
    c.beginPath(); c.arc(px,py,10,0,2*Math.PI); c.stroke();
    c.drawImage(sprites.get(current.color)!,px-16,py-16,32,32);
    c.font=`650 ${small?13:15}px "DM Sans",sans-serif`;
    const tw=c.measureText(current.name).width;
    const tx=Math.min(right-tw,Math.max(left,px+tw+16>right?px-tw-16:px+16));
    const ty=py+(py<top+29?21:-20);
    c.textAlign="left";
    c.lineWidth=5;
    c.lineJoin="round";
    c.strokeStyle="#08132a";
    c.strokeText(current.name,tx,ty);
    c.fillStyle="#ffda87";
    c.fillText(current.name,tx,ty);
    c.restore();
  }

  function readout() {
    const s=current;
    select.value=s.id;
    for(const btn of modes) btn.setAttribute("aria-pressed",String((btn.dataset.view==="absolute")===equal));
    for(const btn of picks) btn.setAttribute("aria-pressed",String(btn.dataset.hip===s.id));
    get("name").textContent=s.name;
    get("distance").textContent="About "+s.distance.toLocaleString("en-CA")+" light-years away";
    get("app").textContent=signed(s.mag);
    get("abs").textContent=signed(s.absolute);
    get("bv").textContent=signed(s.bv,3);
    get("app").parentElement!.classList.toggle("is-plotted",!equal);
    get("abs").parentElement!.classList.toggle("is-plotted",equal);
    const value=(p:Star)=>equal?p.absolute:p.mag;
    const rank=1+sample.filter(p=>value(p)<value(s)).length;
    const view=equal?"at equal distance":"from Earth";
    get("rank").textContent="Rank "+rank.toLocaleString("en-CA")+" of "+total+" "+view;
    const factor=(s.distance/standardDistance)**2;
    const change=factor>1.05?factor.toLocaleString("en-CA",{maximumSignificantDigits:2})+" times as bright":
      factor<.95?(factor*100).toLocaleString("en-CA",{maximumSignificantDigits:2})+"% as bright":"as bright";
    get("story").textContent="At 32.6 light-years, "+s.name+" would look roughly "+change+" as it does from Earth.";
    get("atlas").setAttribute("href","#atlas/star/"+s.id);
    const position=s.name+", magnitude "+signed(value(s))+" "+view+", B−V "+signed(s.bv,3)+".";
    root.querySelector('[role="status"]')!.textContent=position+" "+get("rank").textContent+". "+get("story").textContent;
    canvas.setAttribute("aria-label","Colour–magnitude diagram of "+total+" stars. Bluer stars on the left, brighter stars at the top. "+
      (equal?"The main sequence slopes down and right. Giants sit above it. ":"Most stars cluster near the faint limit of 5.4. ")+position);
    draw();
  }

  function choose(star:Star) {
    current=star;
    readout();
  }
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
