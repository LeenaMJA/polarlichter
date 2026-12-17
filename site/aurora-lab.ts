import { icon } from "./icons";

// Typical emission heights from the Canadian Space Agency. The curves below
// shape a fictional landscape and are independent of the observation data.
const colours = {
  all: {
    label:"All", title:"Auroral spectrum", height:"O I · N₂ · N₂⁺",
    story:"Precipitating electrons excite the upper atmosphere. The red and green oxygen lines separate in altitude because collisions suppress the longer-lived red emission more efficiently.",
  },
  red: {
    label:"Red", title:"Oxygen", height:"300–400 km",
    story:"The 630.0 nm line comes from neutral oxygen (¹D → ³P). Its upper state has a radiative lifetime of about 110 s. In denser air, collisions usually remove the excitation before emission.",
  },
  green: {
    label:"Green", title:"Oxygen", height:"100–300 km",
    story:"The 557.7 nm transition (¹S → ¹D) leaves oxygen in the upper state of the red line. The ¹S lifetime is only about 0.7 s, so green emission can survive at higher collision rates.",
  },
  pink: {
    label:"Pink", title:"Nitrogen", height:"Around 100 km",
    story:"More energetic electrons penetrate deeper. Prompt red bands from molecular nitrogen (N₂) can overlap blue bands from its ion (N₂⁺), including the 427.8 nm band, to produce a pink fringe.",
  },
};
type Selection=keyof typeof colours;
const keys=Object.keys(colours) as Selection[];
const tau=Math.PI*2;
type Point=[number,number];

function seed(val:number) {
  return ()=> (val=(Math.imul(val,1664525)+1013904223)>>>0)/4294967296;
}

function surface(w:number,h:number) {
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  return canvas.getContext("2d")!;
}

// A smooth path for the lower edge of each curtain. Folds that double back
// send several columns of light along the same line of sight.
function edge(points:Point[],s:number):Point {
  const i=Math.floor(s),t=s-i;
  const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)];
  const at=(k:number)=> b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(-a[k]+3*b[k]-3*c[k]+d[k])));
  return [at(0),at(1)];
}

function curtains(w:number,h:number) {
  const rand=seed(131);
  const red=new Float32Array(w*h),green=new Float32Array(w*h),pink=new Float32Array(w*h);
  // The light along each ray is accumulated before tone mapping. These
  // profiles are artistic, with lower narrow fringes and broad red crowns.
  const profiles=Array.from({length:500},(_,i)=>{
    const z=i/400-.08;
    return [
      Math.exp(-(((z-.64)/.25)**2)),
      z<0 ? 0 : (1-Math.exp(-55*z))*Math.exp(-5*z),
      Math.exp(-(((z-.003)/.023)**2)),
    ];
  });
  function ribbon(path:Point[],strength:number) {
    const samples=Math.round(w*.65);
    let previous=0;
    for(let j=0;j<(path.length-1)*samples;j++) {
      const s=j/samples;
      const [u,v]=edge(path,s);
      const x=u*w, lower=(v+Math.sin(10*s)*.003+Math.sin(24*s)*.0014+Math.sin(58*s)*.0009)*h;
      const length=h*(.89-v)*(.976+.068*Math.sin(4*s)+.041*Math.sin(18*s)+.016*Math.sin(41*s));
      const slope=(.48*w-x)/(lower+1.42*h);
      // Sample by projected spacing to avoid blocky hotspots at tight folds.
      const spacing=Math.min(1.42,.072+Math.abs(slope-previous)*samples*h/w*18);
      previous=slope;
      const fade=Math.min(1,s*1.7,(path.length-1-s)*1.7);
      const power=spacing*strength*fade*(.69+.25*Math.sin(s*3.41)+.08*Math.sin(25*s)+.09*Math.sin(53*s))*
        (.56+rand()**4*1.99)*(.85+.15*Math.sin(91*s));
      const drift=(rand()-.5)*w*.004;
      const rim=.5+.41*Math.sin(s*4.7-5.1);
      for(let y=Math.max(0,Math.floor(lower-1.15*length)); y<lower+.077*length;y++) {
        const dx=x+(lower-y)*slope+drift;
        if(dx<0 || dx>=w-1) continue;
        const m=Math.floor(dx),i=y*w+m, f=dx-m;
        const profile=profiles[Math.min(499,Math.floor((lower-y)*400/length+32))];
        const r=profile[0]*power,g=profile[1]*power,p=profile[2]*rim*power;
        red[i]+=r*(1-f);red[i+1]+=r*f;
        green[i]+=g*(1-f);green[i+1]+=g*f;
        pink[i]+=p*(1-f);pink[i+1]+=p*f;
      }
    }
  }
  ribbon([[-.2,.66],[.23,.58],[.38,.62],[.32,.64],[.48,.68],[.8,.63],[1.1,.59]],.043);
  ribbon([[.42,.64],[.61,.6],[.75,.49],[.73,.46],[.86,.38],[1.1,.16]],.11);
  ribbon([[-.18,.03],[.08,.33],[.25,.41],[.29,.35],[.27,.39],[.38,.48],
    [.49,.51],[.58,.45],[.67,.235],[.61,.39],[.69,.5],[.84,.57],[1.15,.49]],.139);
  const layer=(data:Float32Array,colour:number[])=>{
    const c=surface(w,h),pixels=c.createImageData(w,h);
    for(let i=0;i<data.length;i++) {
      const v=data[i]/(1+data[i]);
      pixels.data[4*i]=v*colour[0];
      pixels.data[4*i+1]=v*colour[1];
      pixels.data[4*i+2]=v*colour[2];
      pixels.data[4*i+3]=255;
    }
    c.putImageData(pixels,0,0);
    return c.canvas;
  };
  return {red:layer(red,[216,32,82]),green:layer(green,[63,310,191]),pink:layer(pink,[314,50,182])};
}

function landscape(c:CanvasRenderingContext2D,w:number,h:number,horizon:number) {
  const rand=seed(219);
  function ridge(points:Point[],roughness:number,colour:string,tree:number) {
    let y=0;
    c.fillStyle=colour;
    for(let x=0;x<w;x++){
      const [u,v]=edge(points,x/w*(points.length-1));
      y=y*.9+(rand()-.5)*roughness;
      const height=h*(v+.003*Math.sin(u*84)+.0016*Math.cos(u*170))+y;
      c.fillRect(x,height,1,horizon-height+1);
      if(tree) c.fillRect(x,height-tree*rand(),1,tree+1);
    }
  }
  ridge([[0,.64],[.18,.56],[.32,.67],[.54,.6],[.72,.66],[.90,.62],[1,.58]],1,"#364760",0);
  ridge([[0,.67],[.18,.65],[.32,.70],[.54,.66],[.72,.70],[.90,.65],[1,.61]],1.5,"#1c3148",h*.006);
  ridge([[0,.69],[.18,.70],[.32,.728],[.54,.7],[.72,.71],[.90,.68],[1,.675]],1.3,"#101f30",h*.014);
  // Reflect the sky and the far shore, breaking them into fine ripples.
  const sky=surface(w,horizon);
  sky.drawImage(c.canvas,0,0);
  c.fillStyle="#0b182f";c.fillRect(0,horizon,w,h-horizon);
  for(let y=horizon;y<h;y++) {
    const d=(y-horizon)/(h-horizon),band=2+rand()*11+d*23;
    c.globalAlpha=.51+rand()*.23-d*.18;
    const sample=horizon-1-d*h*.64+(rand()-.5)*d*26;
    for(let x=0;x<w;x+=band) {
      const at=Math.max(0,Math.min(horizon-1,sample+(rand()-.5)*(2+40*d)));
      c.drawImage(sky.canvas,x,at,band,1,x,y,band+.8,1);
    }
  }
  c.globalAlpha=1;
  for(let j=0;j<w*1.6;j++) {
    const y=rand()*(h-horizon);
    c.fillStyle=j%4?"#040a212f":"#aadff516";
    c.fillRect(rand()*w,horizon+y,rand()*(4+y*.25),rand()+.35);
  }
  const pine=(x:number,y:number,height:number)=>{
    const top=y-height,lean=(rand()-.5)*height*.09;
    c.fillRect(x-height*.009,y-height*.82,height*.018,height*.85);
    c.beginPath();c.moveTo(x+lean,top);
    // Asymmetric branch lengths keep the silhouette irregular at the water.
    for(const side of [1,-1]){
      for(let branch=0;branch<40;branch++) {
        const j=(side===1?branch:39-branch)/40;
        const base=x+lean*(1-j),at=top+j*height*.9;
        const reach=(.01+j*.18)*height*side*(.4+rand()*.69);
        c.lineTo(base+reach*.32,at);
        c.lineTo(base+reach,at+Math.abs(reach)*.46);
        c.lineTo(base+reach*.76,at+Math.abs(reach)*.5);
      }
      if(side===1)c.lineTo(x,y-height*.08);
    }
    c.fill();
  };
  for(const side of [1,-1]) {
    const x0=side===1?0:w;
    const extent=w*(side===1?.28:.21);
    c.fillStyle="#070f1c";
    for(let i=0;i<140;i++) {
      const j=rand(),x=x0+j*extent*side;
      const y=horizon+h*(.05+.043*(1-j));
      const height=h*(.022+rand()**2*.21*(1-j));
      pine(x,y,height);
      c.fillRect(x-2,y-6,5,12);
    }
    c.beginPath();c.moveTo(x0,horizon);
    for(let i=0;i<=90;i++) {
      const j=i/90;
      c.lineTo(x0+j*extent*side,horizon+h*(.045+.044*(1-j))-rand()*6);
    }
    c.lineTo(x0+extent*side,horizon+h*.059);
    c.lineTo(x0,horizon+h*.117);c.fill();
  }
  c.fillStyle="#030913";
  for(let i=0;i<28;i++) {
    const u=rand()*.092;
    pine(u*w,h,h*(.1+.55*rand())*(1-u*5));
    pine((1-u)*w,h,h*(.17+.45*rand())*(1-u*5));
  }
}

export function renderScene(width:number,height:number) {
  const w=Math.min(1660,Math.round(width*2)),h=Math.round(height*w/width),horizon=Math.round(h*.745);
  const layers=curtains(w,h);
  const backdrop=surface(w,h),stars=seed(39);
  const dusk=backdrop.createLinearGradient(0,0,0,horizon);
  dusk.addColorStop(0,"#060c1f");dusk.addColorStop(.52,"#112341");
  dusk.addColorStop(.82,"#475075");dusk.addColorStop(1,"#d6847a");
  backdrop.fillStyle=dusk;backdrop.fillRect(0,0,w,h);
  for(let j=0;j<w*h/220;j++) {
    const x=stars()*w,y=stars()*horizon;
    const r=stars()**12*1.2+.24;
    backdrop.fillStyle=stars()<.68?"#ffefdc":"#c2d6ff";
    backdrop.globalAlpha=(.16+stars()*.75)*(1-y/h);
    backdrop.beginPath();backdrop.arc(x,y,r,0,tau);backdrop.fill();
    if(r>1.15) {
      backdrop.globalAlpha=.19;
      backdrop.fillRect(x-3,y-.5,6,1);backdrop.fillRect(x-.5,y-4,1,8);
    }
  }
  return (active:Selection)=>{
    const c=surface(w,h);
    c.drawImage(backdrop.canvas,0,0);
    c.save();
    c.globalCompositeOperation="screen";
    for (const k of ["red","green","pink"] as const) {
      if(active!=="all"&&k!==active) continue;
      c.globalAlpha=k==="red"?.69:k==="pink"&&active==="all"?.65:1;
      c.filter=k==="red"?"blur(2.5px)":"none";
      c.drawImage(layers[k],0,0);
      c.filter="blur("+Math.round(h*.027)+"px)";
      c.globalAlpha=k==="red"?.64:.84;
      c.drawImage(layers[k],0,0);
    }
    c.restore();
    landscape(c,w,h,horizon);
    return c.canvas;
  };
}

// Independent constant rates for radiation (1/τ) and quenching (q).
// The common q isolates the lifetime effect. Real rates vary with state,
// temperature and the local densities of the collision partners.
function emissionModel(root:HTMLElement) {
  const rate=root.querySelector<HTMLInputElement>(".auroralab-rate")!;
  const reading=root.querySelector<HTMLElement>(".auroralab-rate-value")!;
  const result=root.querySelector<HTMLElement>(".auroralab-result")!;
  function update() {
    const q=10**rate.valueAsNumber;
    const value=String(Number(q.toPrecision(3)));
    reading.textContent=value+" s⁻¹";
    rate.setAttribute("aria-valuetext",value+" per second");
    const fraction=(lifetime:number)=>100/(1+q*lifetime);
    const red=fraction(110),green=fraction(.7);
    for(const [state,p] of [["red",red],["green",green]] as const) {
      const output=root.querySelector<HTMLElement>(".auroralab-"+state+"-fraction")!;
      output.textContent=p.toFixed(1)+"%";
      output.style.setProperty("--yield",p+"%");
    }
    result.textContent="Radiative fraction for the red upper state "+red.toFixed(1)+
      " percent, green upper state "+green.toFixed(1)+" percent.";
  }
  rate.oninput=update;
  update();
}

export function auroraLab(root:HTMLElement):()=>void {
  root.innerHTML=`<figure class="auroralab-figure">
    <div class="auroralab-scene">
      <canvas role="img"></canvas>
      <div class="auroralab-guide" aria-hidden="true">
      ${keys.slice(1).map(key=>`<div class="auroralab-${key}"><b>${colours[key].label} · ${colours[key].title}</b><span>${colours[key].height}</span></div>`).join("")}
      </div>
    </div>
    <div class="auroralab-options">
      <div class="auroralab-switch" role="group" aria-label="Isolate an aurora colour">
        ${keys.map(key=>`<button data-aurora="${key}" aria-pressed="false">${colours[key].label}</button>`).join("")}
      </div>
      <button class="auroralab-labels" aria-pressed="true">${icon("eye")} Labels</button>
    </div>
    <div class="auroralab-readout">
      <div><strong class="auroralab-title"></strong><span class="auroralab-height"></span></div>
      <p class="auroralab-story" role="status"></p>
    </div>
    <figcaption>Simulated colours and approximate emission heights. The illustration is independent of reported sightings.</figcaption>
  </figure>
  <details class="auroralab-model">
    <summary>Emission model</summary>
    <div class="auroralab-calculation">
      <div>
        <p>What fraction of excited oxygen atoms emit a photon before a collision removes their energy?</p>
        <p class="auroralab-equation"><span aria-hidden="true">P = 1 / (1 + qτ)</span><span class="sr">Radiative probability equals one divided by the sum of one and the product of the quenching rate and radiative lifetime.</span></p>
        <p>Radiation and quenching compete at constant rates 1/τ and q. When q equals 1/τ, either outcome is equally likely.</p>
      </div>
      <div>
        <label for="auroralab-rate">Quenching rate, q <span class="auroralab-rate-value" aria-hidden="true"></span></label>
        <input type="range" class="auroralab-rate" id="auroralab-rate" min="-3" max="1" step="0.1" value="-1" aria-describedby="auroralab-scale">
        <div id="auroralab-scale">Logarithmic scale · 0.001 to 10 s⁻¹</div>
        <dl aria-label="Radiative probabilities">
          <div><dt>Red · ¹D · 110 s</dt><dd class="auroralab-red-fraction"></dd></div>
          <div><dt>Green · ¹S · 0.7 s</dt><dd class="auroralab-green-fraction"></dd></div>
        </dl>
        <span class="sr auroralab-result" role="status" aria-atomic="true"></span>
      </div>
    </div>
    <p class="auroralab-assumptions">Both states use the same q to isolate the effect of lifetime. The probabilities include all radiative branches. Predicting line brightness also requires excitation rates, branching fractions and state-specific quenching.</p>
  </details>`;
  emissionModel(root);
  const canvas=root.querySelector("canvas")!;
  const guide=root.querySelector<HTMLElement>(".auroralab-guide")!;
  const labels=root.querySelector<HTMLButtonElement>(".auroralab-labels")!;
  const controls=root.querySelectorAll<HTMLButtonElement>("[data-aurora]");
  const title=root.querySelector<HTMLElement>(".auroralab-title")!;
  const height=root.querySelector<HTMLElement>(".auroralab-height")!;
  const story=root.querySelector<HTMLElement>(".auroralab-story")!;
  let active:Selection="all", render:ReturnType<typeof renderScene>|undefined;
  let size="",frame=0;
  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const dimensions=w+"x"+h;
    if(!render || size!==dimensions) {
      render=renderScene(w,h);
      size=dimensions;
    }
    const source=render(active);
    canvas.width=source.width;canvas.height=source.height;
    canvas.getContext("2d")!.drawImage(source,0,0);
  }
  function select(key:Selection) {
    active=key;
    const item=colours[active];
    title.textContent=item.title;
    height.textContent=item.height;
    story.textContent=item.story;
    controls.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.aurora===key)));
    for(const colour of keys.slice(1)) {
      guide.querySelector<HTMLElement>(".auroralab-"+colour)!.hidden=key!=="all"&&key!==colour;
    }
    const caption=keys.slice(1).filter(k=>key==="all"||k===key).map(k=>{
      const part=colours[k];return part.label+" from "+part.title.toLowerCase()+" at "+part.height.toLowerCase();
    });
    canvas.setAttribute("aria-label","Illustrated aurora over a forest lake. "+caption.join(". ")+".");
    cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
  }
  labels.onclick=()=>{
    guide.hidden=!guide.hidden;
    labels.setAttribute("aria-pressed",String(!guide.hidden));
  };
  controls.forEach(b=>b.onclick=()=>select(b.dataset.aurora as Selection));
  const resize=new ResizeObserver(()=>{
    cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
  });
  resize.observe(canvas);
  select("all");
  return ()=>{
    cancelAnimationFrame(frame);resize.disconnect();
    root.replaceChildren();
  };
}
