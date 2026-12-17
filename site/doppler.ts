import type { Lesson } from "./curriculum";

// Rounded Balmer wavelengths in nm. For this teaching model, treat the
// tabulated air values as nominal vacuum wavelengths for the Doppler law.
const lines=[656.3,486.1,434.0,410.2];
const names=["Hα","Hβ","Hγ","Hδ"];
const ratio=(percent:number)=>Math.sqrt((100+percent)/(100-percent));
const nm=(value:number)=>value.toFixed(1)+" nm";
const pct=(p:number)=>(p<0?"−":p>0?"+":"")+Math.abs(p)+"%";
const blue="#9fcaff",white="#f1f3f5",dim="#a8b6c5",gold="#ffd49f";
type Pen=CanvasRenderingContext2D;

// Approximate visible colours on a linear wavelength scale. The two ends
// fade into the near UV and infrared. Absorption is exaggerated for clarity.
function band(c:Pen,x:number,y:number,w:number,h:number,r:number) {
  const gradient=c.createLinearGradient(x,0,x+w,0);
  const stops:[number,string][]=[[340,"#261b49"],[390,"#7343e4"],[450,"#4680ff"],
    [490,"#44dbff"],[535,"#5ae7a0"],[576,"#fbea68"],[606,"#ff953e"],
    [650,"#fa4b36"],[710,"#912139"],[810,"#281627"]];
  for (const [n,tint] of stops) gradient.addColorStop((n-340)/470,tint);
  c.fillStyle=gradient;c.fillRect(x,y,w,h);
  const shade=c.createLinearGradient(0,y,0,y+h);
  shade.addColorStop(0,"#080b1077");shade.addColorStop(.5,"#080b1000");shade.addColorStop(1,"#080b1077");
  c.fillStyle=shade;c.fillRect(x,y,w,h);
  for (const line of lines) {
    const centre=x+(line*r-340)*w/470;
    const radius=Math.max(3,w*.013);
    const trough=c.createLinearGradient(centre-radius,0,centre+radius,0);
    trough.addColorStop(0,"#01041300");trough.addColorStop(.32,"#01041355");
    trough.addColorStop(.44,"#010413fc");trough.addColorStop(.56,"#010413fc");
    trough.addColorStop(.68,"#01041355");trough.addColorStop(1,"#01041300");
    c.fillStyle=trough;c.fillRect(centre-radius,y,2*radius,h);
  }
}

export function spectrumCover(c:Pen) {
  c.save();
  c.translate(220,125);c.rotate(-.21);
  for(const [y,r] of [[-63,1],[8,1.085]]) {
    c.save();c.filter="blur(25px)";c.globalAlpha=.65;
    band(c,-205,y,410,54,r);
    c.restore();
    band(c,-205,y,410,54,r);
  }
  c.restore();
}

function mount(root:HTMLElement,target?:number) {
  root.innerHTML=`<div class="dpl">
    <div class="dpl-layout">
      <div class="dpl-figure">
        <div class="dpl-lines" role="group" aria-label="Balmer line">
          ${names.map((name,i)=>`<button type="button" data-line="${i}">${name}</button>`).join("")}
        </div>
        <canvas class="dpl-band" role="img"></canvas>
        <p class="dpl-note">Simulated hydrogen absorption · Wavelength in nanometres</p>
      </div>
      <div class="dpl-controls">
        <h3>Radial velocity</h3>
        <p>${target?`Fit the observed Hγ line at ${nm(target)}. Match the white dip to the dashed gold trace.`:
          "Compare the rest spectrum above with the moving source below. Negative velocities mean approach, positive velocities mean recession."}</p>
        <div class="dpl-row"><label for="dpl-speed">Velocity as a share of c</label><span class="dpl-value"></span></div>
        <input class="dpl-speed" id="dpl-speed" type="range" min="-18" max="18" value="0" step="1">
        <div class="dpl-row dpl-limits"><span>−18%</span>
          <button type="button" class="dpl-rest">At rest</button><span>+18%</span></div>
        <dl aria-live="polite" aria-atomic="true">
          <div class="dpl-row"><dt class="dpl-selected"></dt><dd class="dpl-reference"></dd></div>
          <div class="dpl-row"><dt>Shifted wavelength</dt><dd class="dpl-observed"></dd></div>
          <div class="dpl-row"><dt>Redshift z</dt><dd class="dpl-z"></dd></div>
          <div class="dpl-row dpl-error" hidden><dt>Linear estimate</dt><dd class="dpl-estimate"></dd></div>
        </dl>
        <label class="dpl-linear-label"><input type="checkbox" class="dpl-linear">Compare linear estimate</label>
      </div>
    </div>
    <details><summary>Wavelengths and assumptions</summary>
      <p>For purely radial motion, divide the observed wavelength by the rest wavelength to get D = √((1 + β)/(1 − β)), where β = v/c. Redshift z = D − 1. At small speeds, the linear estimate uses D ≈ 1 + β. The detail plot zooms in on the selected line. The solid white trace follows the moving source, and dashed traces mark the comparison wavelengths.</p>
      <p>The model uses rounded air wavelengths as nominal vacuum values, treats each hydrogen line as a single feature and ignores gravitational and cosmological shifts. The line widths, depths and colours are illustrative. The faint ends of the scale extend beyond the visible band. Large velocities exaggerate the shifts.</p>
    </details>
  </div>`;
  const get=(name:string)=>root.querySelector<HTMLElement>(".dpl-"+name)!;
  const canvas=get("band") as HTMLCanvasElement;
  const speed=get("speed") as HTMLInputElement;
  const linear=get("linear") as HTMLInputElement;
  const buttons=root.querySelectorAll<HTMLButtonElement>("[data-line]");
  let selected=0;

  function draw() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const dpi=Math.min(2,devicePixelRatio || 1);
    canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
    const c=canvas.getContext("2d")!;
    c.scale(dpi,dpi);
    const v=speed.valueAsNumber,d=ratio(v),rest=lines[selected],trial=rest*d;
    const estimate=rest*(1+v/100),match=selected===2?target:undefined;
    const x=(n:number)=>2+(n-340)*(w-4)/470;
    const label=(t:string,x:number,y:number,align:CanvasTextAlign="left",color=dim)=>{
      c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y);
    };
    const rule=(x0:number,y0:number,x1:number,y1:number,color:string)=>{
      c.strokeStyle=color;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    };
    c.font=(w<400?"11":"12")+"px Plex, monospace";
    const thick=h*.118,y=26,trialY=y+thick+24;
    band(c,2,y,w-4,thick,1);
    band(c,2,trialY,w-4,thick,d);
    label(names[selected]+" · Rest "+nm(rest),2,y-9);
    label("Shifted "+nm(trial),w-2,y-9,"right",white);
    // The moving connector identifies the selected feature without relying on colour.
    const p=x(rest),q=x(trial);
    c.lineWidth=1.5;
    rule(p,y+thick,p,y+thick+5,white);
    rule(p,y+thick+5,q,trialY-5,white);
    rule(q,trialY-5,q,trialY,white);
    for(const [cx,cy] of [[p,y+thick],[q,trialY]]) {
      c.fillStyle=white;c.beginPath();c.arc(cx,cy,3.5,0,Math.PI*2);c.fill();
    }
    c.lineWidth=1;
    const base=trialY+thick;
    for (let tick=350;tick<810;tick+=50) {
      rule(x(tick),base+3,x(tick),base+8,"#617287");
      if (w>490||tick%100===50) label(String(tick),Math.max(13,Math.min(w-13,x(tick))),base+24,"center");
    }

    // Include every visible comparison in the wavelength window.
    const values=[trial];
    if (match) values.push(match);
    if (linear.checked) values.push(estimate);
    if (values.length===1) values.push(rest);
    const min=Math.min(...values)-5,max=Math.max(...values)+5;
    const top=base+82,bottom=h-26;
    const fluxTop=top+3;
    const axis=top-19;
    label(names[selected]+" · Relative flux",2,axis);
    if (match) label("Target",w-2,axis,"right",gold);
    if (linear.checked) label("Linear",match?w-58:w-2,axis,"right",blue);
    if (!match && !linear.checked) label("Rest",w-2,axis,"right");
    for(const f of [0,.5,1]) rule(2,fluxTop+(bottom-fluxTop)*f,w-2,fluxTop+(bottom-fluxTop)*f,"#28303a");
    function profile(centre:number,colour:string,dash:number[]) {
      c.strokeStyle=colour;c.setLineDash(dash);c.lineWidth=2;c.beginPath();
      // Both profiles share a Gaussian width, with a minimum width for visibility.
      const sigma=Math.max(1,(max-min)*.018);
      for (let i=0;i<w-3;i++){
        const n=min+i/(w-4)*(max-min);
        const depression=.87*Math.exp(-.5*((n-centre)/sigma)**2);
        c.lineTo(i+2,fluxTop+(bottom-fluxTop)*depression);
      }
      c.stroke();c.setLineDash([]);
    }
    profile(trial,white,[]);
    if (!match && !linear.checked) profile(rest,dim,[4,4]);
    if (linear.checked) profile(estimate,blue,[5,3]);
    if (match) profile(match,gold,[4,4]);
    label(nm(min),2,h-5);label(nm(max),w-2,h-5,"right");
  }

  function update() {
    const v=speed.valueAsNumber,d=ratio(v),line=lines[selected],estimate=line*(1+v/100);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selected)));
    get("value").textContent=pct(v);
    speed.setAttribute("aria-valuetext",pct(v)+" of light speed"+(v<0?", approaching":v>0?", receding":", at rest"));
    get("selected").textContent=names[selected]+" at rest";
    get("reference").textContent=nm(line);
    get("observed").textContent=nm(line*d);
    get("z").textContent=(d-1).toFixed(5);
    get("error").hidden=!linear.checked;
    get("estimate").textContent=nm(estimate);
    canvas.setAttribute("aria-label",`Hydrogen spectrum. ${names[selected]} shifts from ${nm(line)} to ${nm(line*d)}.${linear.checked?" Linear estimate "+nm(estimate)+".":""}${target?" Target at "+nm(target)+".":""}`);
    draw();
  }
  buttons.forEach((button,i)=>button.onclick=()=>{selected=i;update();});
  speed.oninput=linear.onchange=update;
  get("rest").onclick=()=>{speed.value="0";update();};
  const observer=new ResizeObserver(draw);
  observer.observe(canvas);
  update();
  return ()=>observer.disconnect();
}

const sources:[string,string][]=[
  ["NIST · Hydrogen wavelengths","https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm"],
  ["OpenStax · Relativistic Doppler effect","https://openstax.org/books/university-physics-volume-3/pages/5-7-doppler-effect-for-light"],
];

export function doppler(level:number,seed:number):Lesson[] {
  const k=Math.abs(Math.trunc(seed))+17*(level-1);
  const a=6+k%10,b=-(4+(3*k+1)%12),g=5+(7*k+5)%8,fast=13+(5*k+2)%6;
  const inverse=level>=2;
  const reading=(index:number,p:number,compare=false):Lesson["measured"]=>root=>
    !!root.querySelector(`.dpl [data-line="${index}"][aria-pressed="true"]`) &&
    root.querySelector<HTMLInputElement>(".dpl-speed")!.valueAsNumber===p &&
    (!compare || root.querySelector<HTMLInputElement>(".dpl-linear")!.checked);
  const instrument=(problem:string,solution:string,target?:number)=>({
    mount:(root:HTMLElement)=>mount(root,target),problem,solution,sources,
  });
  // Keep the displayed precision high enough to invert small shifts.
  function application(prompt:string,unit:string,value:number,second:number,third:number,slot:number) {
    const labels=[second,third];
    labels.splice(slot,0,value);
    const apply:Lesson["apply"]=[prompt,labels.map(n=>Number(n.toPrecision(4))+" "+unit) as [string,string,string],slot as 0|1|2];
    return {apply,numeric:inverse?{value,unit}:undefined};
  }
  const factor=ratio(a),short=ratio(b),trial=ratio(g);
  const original=lines[0],target=lines[2]*trial;
  const unknown=500+k%160;
  const z=ratio(fast)-1;
  const stretch=1.12+(k%39)*.01;
  const source=400+k%250;
  return [
    {
      topic:"stars",title:inverse?"Reversing a Doppler shift":"Reading a hydrogen fingerprint",
      concept:"Hydrogen absorbs light at a pattern of wavelengths called the Balmer series. The upper strip shows those lines at rest. The lower strip follows a moving source. Write the ratio of shifted to rest wavelength as D.",
      predict:inverse?["Reverse a source’s velocity without changing its speed. What happens to D?",["It becomes 2 − D","It becomes 1/D","It keeps its value"],1]:
        ["The source recedes. Which way will the Hα absorption line move?",["To shorter wavelengths","It stays fixed","To longer wavelengths"],2],
      task:`Track Hα. Reproduce a shifted wavelength of ${nm(original*factor)} and read the sign of the velocity.`,
      hint:`Set the speed to ${pct(a)} of c and select Hα. The arrow keys move one percentage point at a time.`,
      measured:reading(0,a),
      finding:`The receiving observer sees a longer wavelength as the source recedes. At ${pct(a)} of c, D = √((1 + β)/(1 − β)) ≈ ${factor.toFixed(5)}, with β = v/c. Reversing the velocity swaps numerator and denominator.`,
      ...application(`A second line starts at ${unknown} nm at rest. What wavelength would you measure ${inverse?"after reversing the velocity":"at this same velocity"}?`,"nm",
        inverse?unknown/factor:unknown*factor,unknown,inverse?unknown*factor:unknown/factor,1),
      clue:inverse?"Use the reciprocal of the measured stretch.":"The ratio D is the observed wavelength divided by its rest value.",
      reasoning:`${unknown} ${inverse?"÷":"×"} ${factor.toFixed(5)} ≈ ${nm(inverse?unknown/factor:unknown*factor)}.`,
      instrument:instrument("Why does a receding source have a lower observed frequency?",
        "For light in a vacuum, frequency times wavelength equals c. Multiplying wavelength by D therefore divides frequency by D."),
    },
    {
      topic:"stars",title:inverse?"Recovering an unknown line":"A shared shift across the spectrum",
      concept:"A source moving straight toward you compresses the light waves. Every line shares one fractional shift z = D − 1. The wavelength change in nanometres is z times the rest wavelength.",
      predict:["At one approaching velocity, which hydrogen line moves farther in nanometres?",["Hα at 656.3 nm","Hβ at 486.1 nm","Both move equally"],0],
      task:`Select Hβ. Adjust the velocity until the redshift reads ${(short-1).toFixed(5)}. Compare the two marked wavelengths.`,
      hint:`Set the speed to ${pct(b)} of c with Hβ selected. A negative redshift indicates approach.`,
      measured:reading(1,b),
      finding:`At ${pct(b)} of c, Hβ shifts by ${nm(lines[1]*(short-1))}. Hα would move by ${nm(original*(short-1))}. The larger original wavelength amplifies the absolute change.`,
      ...application(inverse?`A different line in this source arrives at ${source} nm. What was its wavelength at rest?`:
        "What is the absolute displacement of Hδ, with a rest wavelength of 410.2 nm, at this velocity?","nm",
        inverse?source/short:lines[3]*(1-short),inverse?source*short:lines[3]*short,inverse?source:lines[1]*(1-short),2),
      clue:inverse?"Recover the original wavelength by undoing the factor 1 + z.":"Multiply the rest wavelength by the magnitude of z.",
      reasoning:inverse?`Divide ${source} nm by 1 + z ≈ ${short.toFixed(5)} to recover ${nm(source/short)}.`:
        `The displacement is 410.2 × ${(1-short).toFixed(5)} ≈ ${nm(lines[3]*(1-short))}.`,
      instrument:instrument("Can all lines moving by exactly 2 nm result from a single nonzero radial velocity?",
        "Different rest wavelengths would give different values of z for the same displacement. Check for an additive wavelength calibration error."),
    },
    {
      topic:"relativity",title:inverse?"From line ratio to radial velocity":"Fitting a moving source",
      concept:"The dashed gold dip represents a simulated observation of Hγ. Match its centre with the white model profile. To infer the velocity directly from the wavelength ratio, solve D² = (1 + β)/(1 − β).",
      predict:["Which expression recovers β from a measured wavelength ratio D?",["D − 1","(D² − 1)/(D² + 1)","(D − 1)/(D + 1)"],1],
      task:`Choose Hγ and fit the line at ${nm(target)}. Use the lower detail plot or compare the numerical wavelengths.`,
      hint:`Set the speed to ${pct(g)} of c with Hγ selected. The two line centres will coincide.`,
      measured:reading(2,g),
      finding:`Multiply both sides by 1 − β, then collect the β terms. This gives β = (D² − 1)/(D² + 1). The fitted source recedes at ${g}% of light speed.`,
      ...application(`A different source has ${inverse?"a 500 nm line shifted to "+nm(500*stretch):"a measured ratio D of "+stretch.toFixed(2)}. Find its speed as a percentage of c.`,"% of c",
        100*(stretch**2-1)/(stretch**2+1),100*(stretch-1),100*(stretch-1)/(stretch+1),0),
      clue:"Square the observed-to-rest wavelength ratio first. Convert the final fraction to a percentage.",
      reasoning:`D = ${stretch.toFixed(2)}, so 100 × (D² − 1)/(D² + 1) ≈ ${(100*(stretch**2-1)/(stretch**2+1)).toFixed(2)} percent.`,
      instrument:instrument("Can an unknown single line determine a unique radial velocity?",
        "The same observed wavelength can arise from several combinations of rest wavelength and velocity. Identify a pattern of lines to test a common factor D.",target),
    },
    {
      topic:"relativity",title:inverse?"Quantifying velocity bias":"Where the linear estimate fails",
      concept:"For slow radial motion, the fractional shift z is approximately β = v/c. At higher speeds, time dilation matters. Compare the exact wavelength with the low-speed estimate λ₀(1 + β).",
      predict:["For a rapidly receding source, what does the linear estimate do to the predicted wavelength?",["Overestimates it","Underestimates it","Matches it exactly"],1],
      task:`Select Hα and enable Compare linear estimate. Reproduce an exact shifted wavelength of ${nm(original*(1+z))}.`,
      hint:`Set the speed to ${pct(fast)} of c, choose Hα and check Compare linear estimate.`,
      measured:reading(0,fast,true),
      finding:`The exact wavelength exceeds the linear prediction by ${nm(original*(z-fast/100))}. Inverting the linear relation to estimate β from z therefore overstates this recession speed.`,
      ...application(inverse?"Using the measured z as β, by what percentage would you overestimate the true speed?":
        `How far apart would the two predictions be for a rest wavelength of ${source} nm?`,inverse?"%":"nm",
        inverse?100*(z-fast/100)/(fast/100):source*(z-fast/100),inverse?100*(z-fast/100):source*z,
        inverse?100*(z-fast/100)/z:source*fast/100,2),
      clue:inverse?"Divide the error in β by the true β before converting to percent.":"Subtract the two stretch factors, then multiply by the new rest wavelength.",
      reasoning:inverse?`The relative error is 100 × (${z.toFixed(5)} − ${fast/100}) / ${fast/100} ≈ ${(100*(z-fast/100)/(fast/100)).toFixed(2)} percent.`:
        `${source} × (${z.toFixed(5)} − ${fast/100}) ≈ ${nm(source*(z-fast/100))}.`,
      instrument:instrument("What sets the leading error in the small-speed prediction?",
        "Write D = (1 + β) / √(1 − β²). For small β the first omitted contribution is β²/2, so doubling a small speed roughly quadruples the wavelength error."),
    },
  ];
}
