import type { Lesson } from "./curriculum";
import { night, random } from "./planet-art";

type Ctx=CanvasRenderingContext2D;
type Scale=[label:string,unit:string,min:number,max:number,step:number,start:number];
type Instrument=NonNullable<Lesson["instrument"]>;
const tau=2*Math.PI;
const amber="#ffc48b",blue="#a4d1ff",dim="#96a7bf";

function line(c:Ctx,x:number,y:number,a:number,b:number,colour:string) {
  c.strokeStyle=colour;
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
}
function star(c:Ctx,x:number,y:number,r:number,colour:string) {
  const glow=c.createRadialGradient(x,y,0,x,y,r*6);
  glow.addColorStop(0,colour);glow.addColorStop(.24,colour+"5a");glow.addColorStop(1,colour+"00");
  c.fillStyle=glow;c.fillRect(x-6*r,y-6*r,12*r,12*r);
  c.fillStyle="#f8fbff";c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function field(c:Ctx,w:number,h:number,d:number,months:number,small=false) {
  night(c,w,h,419);
  const rand=random(91);
  const y=h*.41;
  for(let i=0;i<120;i++){
    const x=rand()*w,b=rand()*h;
    if(Math.abs(b-y)>22)star(c,x,b,.25+rand()**6*1.4,i%3?blue:amber);
  }
  // Edge-on projection for an ecliptic star. Centre the two extrema about zero.
  const theta=tau*months/12,p=1000/d;
  const r=w*p/580,first=w/2-r,now=w/2-r*Math.cos(theta);
  c.strokeStyle=blue;c.setLineDash([4,4]);
  c.beginPath();c.arc(first,y,10,0,tau);c.stroke();c.setLineDash([]);
  star(c,now,y,small?9:6,amber);
  if (!small) {
    c.textAlign="center";c.font="13px Plex, monospace";c.fillStyle=blue;
    c.fillText("Shift  "+(p*(1-Math.cos(theta))).toFixed(1)+" mas",w/2,30);
    c.fillStyle=dim;c.font="12px Plex, monospace";
    c.fillText("Month 0",first,y-27);
    line(c,first,y+22,now,y+22,blue);
    for(const x of [first,now]) line(c,x,y+18,x,y+26,blue);
  }
  const a=w*.30,b=h*.075,sy=h*.78;
  c.strokeStyle="#81b7ea99";c.beginPath();c.ellipse(w/2,sy,a,b,0,0,tau);c.stroke();
  star(c,w/2,sy,small?6:4,amber);
  const ex=w/2+a*Math.cos(theta),ey=sy+b*Math.sin(theta);
  line(c,ex,ey,now,y,"#9fceff48");star(c,ex,ey,small?5:4,blue);
  if(!small){c.fillStyle=blue;c.fillText("Earth",ex,ey+22);}
}

// Leading-order quadrupole inspiral, SI seconds with chirp mass in solar units.
const chirp=(mass:number)=>96/5*Math.PI**(8/3)*(4.925491e-6*mass)**(5/3);
const timeLeft=(mass:number,f:number)=>3/(8*chirp(mass))*f**(-8/3);
function trace(c:Ctx,w:number,h:number,mass:number,f:number,small=false){
  night(c,w,h);
  const left=small?0:12,right=small?w:w-12,mid=h*.5;
  const k=chirp(mass),end=timeLeft(mass,f);
  const span=small?1.3:Math.min(1.6,Math.max(.35,4*end));
  for(let i=0;i<=4;i++) {
    const x=left+(right-left)*i/4;
    line(c,x,h*.13,x,h*.87,"#899aaa25");
  }
  line(c,left,mid,right,mid,"#b5c1d75c");
  const stroke=c.createLinearGradient(left,0,right,0);
  stroke.addColorStop(0,"#718dff");stroke.addColorStop(.7,"#64dfeb");stroke.addColorStop(1,"#ffd9a0");
  c.beginPath();
  for(let x=left;x<=right;x+=.25) {
    const before=span*(right-x)/(right-left);
    const freq=f*(end/(end+before))**(3/8);
    const cycles=3/(5*k)*(freq**(-5/3)-f**(-5/3));
    c.lineTo(x,mid-h*.34*(freq/f)**(2/3)*Math.sin(tau*cycles));
  }
  c.strokeStyle=stroke;c.lineWidth=small?3.5:1.65;
  c.shadowColor=blue;c.shadowBlur=small?15:6;c.stroke();c.shadowBlur=0;c.lineWidth=1;
  if(!small) {
    c.font="12px Plex, monospace";c.fillStyle=dim;c.textAlign="left";
    c.fillText("Relative strain",left,22);c.fillText("−"+span.toFixed(2)+" s",left,h-10);
    c.fillStyle=amber;c.textAlign="right";c.fillText(f+" Hz",right,22);c.fillText("Now",right,h-10);
  }
}
export function observatoryCover(c:Ctx,key:string) {
  if(key==="waves") trace(c,440,250,20,50,true);
  else field(c,440,250,9,6,true);
}

function instrument(name:string,controls:Scale[],draw:typeof field | typeof trace,
  readings:(x:number,y:number,z:number)=>string[][],note:string):Instrument["mount"] {
  return root=>{
    root.innerHTML=`<section class="scope">
      <figure><canvas role="img"></canvas><figcaption>${note}</figcaption></figure>
      <div><h3>${name}</h3>${controls.map(([label,,min,max,step,start],i)=>`
        <label for="scope${i}">${label}<output for="scope${i}"></output></label>
        <input type="range" id="scope${i}" min="${min}" max="${max}" step="${step}" value="${start}">`).join("")}
        <dl aria-live="polite"></dl></div>
    </section>`;
    const canvas=root.querySelector("canvas")!;
    const inputs=[...root.querySelectorAll("input")],outputs=root.querySelectorAll("output");
    const update=()=>{
      const values=inputs.map((input,i)=>{
        const value=input.valueAsNumber;
        outputs[i].textContent=value+" "+controls[i][1];
        input.setAttribute("aria-valuetext",outputs[i].textContent);
        return value;
      });
      const [a,b,z]=values,rows=readings(a,b,z);
      root.querySelector("dl")!.innerHTML=rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
      canvas.setAttribute("aria-label",name+". "+rows.map(row=>row.join(" ")).join(". "));
      const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(devicePixelRatio,2);
      canvas.width=w*scale;canvas.height=h*scale;
      const ctx=canvas.getContext("2d")!;
      ctx.scale(scale,scale);draw(ctx,w,h,a,b);
    };
    for(const input of inputs) input.oninput=update;
    const observer=new ResizeObserver(update);
    observer.observe(canvas);update();
    return ()=>observer.disconnect();
  };
}
const parallax:Instrument={
  mount:instrument("Annual parallax",[
    ["Distance","pc",5,100,1,40],["Time since first image","months",0,12,1,2],["Extinction","mag",0,2,.1,0],
  ],field,(d,t,a)=>[
    ["Parallax",(1000/d).toFixed(1)+" mas"],
    ["Shift from month 0",(1000/d*(1-Math.cos(t*tau/12))).toFixed(1)+" mas"],
    ["Absolute magnitude","4.00"],
    ["Apparent magnitude",(4+5*Math.log10(d/10)+a).toFixed(2)],
  ],"Simulated star on the ecliptic. The ring marks its first position. Angular motion is exaggerated and orbital scales are schematic. Extinction affects the magnitude reading only."),
  problem:"A star shifts 80 milliarcseconds between opposite extrema. Its apparent magnitude is 6.0 with negligible extinction. What is its absolute magnitude?",
  solution:"Half the full shift gives a parallax of 40 mas. The distance is 1,000/40 = 25 pc. Subtract 5 log₁₀(25/10) from 6.0 to obtain M ≈ 4.01.",
  sources:[["ESA · Cosmic distances","https://www.esa.int/pt/articles/about-us/directorates/science/gaia/cosmic-distances"],["UNL · Distance modulus","https://astro.unl.edu/naap/distance/distance_modulus.html"]],
};
const inspiral:Instrument={
  mount:instrument("Binary inspiral",[
    ["Chirp mass","M☉",5,20,1,10],["Wave frequency","Hz",20,60,1,30],
  ],trace,(m,f)=>[
    ["Orbital frequency",(f/2).toFixed(1)+" Hz"],
    ["Frequency drift",(chirp(m)*f**(11/3)).toFixed(2)+" Hz/s"],
    ["Time to formal merger",timeLeft(m,f).toFixed(4)+" s"],
  ],"Simulated strain ending at the selected frequency. Amplitude is normalized per trace. The leading-order model assumes a circular orbit and omits spin, redshift and the merger itself."),
  problem:"How can you estimate the remaining inspiral time from two instantaneous readings?",
  solution:"At leading order df/dt = K f^(11/3), with K fixed by the chirp mass. Integrate dt = df/(K f^(11/3)) from the current frequency to infinity. This gives 3f/(8 × drift). The formal endpoint extrapolates beyond the model’s validity.",
  sources:[["LIGO & Virgo · The physics of GW150914, equation 7","https://dcc-llo.ligo.org/public/0126/P1600161/016/BBHBasicsANDPFullAuth.pdf#page=4"]],
};

const fmt=(x:number)=>String(+x.toPrecision(5));
function test(level:number,prompt:string,value:number,unit:string,clue:string,why:string,index:0|1|2)
  :Pick<Lesson,"apply"|"numeric"|"clue"|"reasoning"> {
  const options:[string,string,string]=[.5,1.5,2].map(n=>fmt(value*n)+" "+unit) as [string,string,string];
  options[index]=fmt(value)+" "+unit;
  return {apply:[prompt,options,index],numeric:level>1?{value,unit}:undefined,clue,reasoning:why+" The result is "+options[index]+"."};
}
function match(...targets:number[]) {
  return (root:HTMLElement)=>targets.every((v,i)=>root.querySelector<HTMLInputElement>("#scope"+i)!.valueAsNumber===v);
}
export function distances(level:number,seed:number):Lesson[] {
  const variant=seed+level-1,hard=level>1;
  const d=10+variant%8*5,shift=20+variant%19*4,sigma=1+variant%3;
  const month=hard?2:3,factor=1-Math.cos(tau*month/12);
  const magnitude=7+variant%10*.2,a=(4+variant%12)/10;
  const base={instrument:parallax,topic:"stars" as const};
  return [
    {...base,title:"Earth as a ruler",
      concept:"The apparent displacement of a nearby star reverses as Earth orbits the Sun. The parallax p is the angle subtended by one astronomical unit. In milliarcseconds, p = 1,000 / distance in parsecs.",
      predict:["Start at one extreme of the apparent motion. How large is the full shift six months later?",["p / 2","p","2p"],2],
      task:`Set a distance of ${d} pc and move Earth to the opposite end of its orbit. Compare the angular shift with the parallax.`,
      hint:`Set Distance to ${d} pc and Time to 6 months. The hollow ring marks the original image.`,
      measured:match(d,6),
      finding:`The two observations span a 2 AU baseline. A parallax of ${fmt(1000/d)} mas gives a shift of ${fmt(2000/d)} mas. The parallax angle is half the separation.`,
      ...test(level,hard?`A full shift of ${shift} mas has uncertainty ${sigma} mas. Estimate the first-order distance uncertainty in parsecs.`:`Another star moves ${shift} mas between extremes. How far away is it?`,
        hard?2000*sigma/shift**2:2000/shift,"pc","Write d = 2,000 / shift. A small fractional error in the shift gives the same fractional error in distance.",
        hard?"Differentiate d with respect to the shift s. The uncertainty is 2,000 σₛ / s².":"Divide 2,000 by the full shift in mas.",1)},
    {...base,title:"Choosing a second exposure",
      concept:"For an ecliptic star, the projected baseline from the first extreme grows as 1 − cos θ in AU. A quarter orbit samples only part of the possible shift.",
      predict:["How much of the full displacement has accumulated after two months in a circular orbit?",["25%","33%","50%"],0],
      task:`Observe the same ${d} pc target after ${month} months. Compare its shift with the half-year measurement.`,
      hint:`Set Distance to ${d} pc and Time to ${month} months. Each month advances the angle by 30°.`,
      measured:match(d,month),
      finding:`The projected baseline is ${fmt(factor)} AU. Multiply that number by the parallax in mas to predict the shift of ${fmt(1000*factor/d)} mas.`,
      ...test(level,`A second star shifts ${shift} mas in the first ${month} months. What distance fits the same geometry?`,
        1000*factor/shift,"pc","Divide the observed shift by the baseline in AU to solve for parallax.","Distance is 1,000 × baseline / shift.",2)},
    {...base,title:"Calibrating a standard candle",
      concept:"Parallax gives a geometric distance. Pair that with apparent magnitude m to calibrate absolute magnitude M. Without extinction, m − M = 5 log₁₀(d / 10 pc).",
      predict:["At ten times the distance, how does the apparent magnitude of a fixed source change?",["It rises by 5","It rises by 10","It falls by 5"],0],
      task:"Move the model star to the distance where apparent and absolute magnitude agree in clear space.",
      hint:"At 10 pc with extinction set to zero, the distance modulus vanishes.",
      measured:lab=>match(10)(lab) && lab.querySelector<HTMLInputElement>("#scope2")!.valueAsNumber===0,
      finding:"A star at 10 pc has m = M. A tenfold increase in distance reduces flux a hundredfold, which adds five magnitudes.",
      ...test(level,hard?`A calibrator has parallax ${shift} mas and m = 6. An identical star has m = ${fmt(magnitude)}. Find its distance, ignoring extinction.`:"A star with M = 4 appears at m = 9. Find its distance, ignoring extinction.",
        hard?1000/shift*10**((magnitude-6)/5):100,"pc","Divide the magnitude difference by five before taking a power of ten.",
        hard?"Multiply the calibrator distance 1,000 / p by 10^((m − 6)/5).":"Multiply 10 pc by 10^((9 − 4)/5).",0)},
    {...base,title:"When dust mimics distance",
      concept:"Interstellar dust dims a star by A magnitudes in a given band. It adds to the distance modulus, but leaves the geometric parallax unchanged.",
      predict:["If you ignore positive extinction, what happens to your photometric distance estimate?",["Too small","Too large","Unchanged"],1],
      task:`Place the star at 50 pc and set extinction to ${a} mag. Inspect the shift in apparent magnitude.`,
      hint:`Use the first slider for 50 pc and the third for ${a} mag. The month does not affect the magnitude.`,
      measured:lab=>match(50)(lab) && lab.querySelector<HTMLInputElement>("#scope2")!.valueAsNumber===a,
      finding:`Extinction adds ${a} mag. Ignoring it inflates distance by a factor of 10^(A/5) ≈ ${fmt(10**(a/5))}.`,
      ...test(level,`A star has M = 4, m = ${fmt(magnitude)} and A = ${a}. What is the corrected distance?`,
        10*10**((magnitude-4-a)/5),"pc","Subtract extinction from the apparent magnitude before using the distance modulus.","Use d = 10 × 10^((m − M − A)/5).",1)},
  ];
}

export function waves(level:number,seed:number):Lesson[] {
  const variant=level-1+seed,hard=level>1,base={instrument:inspiral,topic:"black-holes" as const};
  const m=7+variant%10,f=20+variant%11,ratio=1.2+(variant%6)/10,drift=8+variant%20;
  return [
    {...base,title:"Hearing an orbit twice",
      concept:"In a circular binary the leading gravitational-wave pattern repeats twice per revolution. Follow the strain trace from left to right. Each cycle ends sooner than the last.",
      predict:["What does a 40 Hz gravitational wave tell you about the orbital period?",["25 ms","50 ms","100 ms"],1],
      task:`Find the wave frequency that gives an orbital frequency of ${f} Hz. Set the chirp mass to ${m} solar masses.`,
      hint:`Choose ${m} M☉ and twice ${f} Hz. The right edge gives the instantaneous frequency.`,
      measured:match(m,2*f),
      finding:"The two quadrupole cycles per orbit mean that the orbital period in seconds is 2 divided by the measured wave frequency in Hz.",
      ...test(level,hard?`During ${f} seconds, wave frequency increases linearly from 20 to ${2*f} Hz. How many orbits elapse?`:"What orbital period in milliseconds produces a 50 Hz wave?",
        hard?(20+2*f)*f/4:40,hard?"orbits":"ms","The orbital frequency is half the wave frequency.",
        hard?"Multiply the mean wave frequency by the duration and halve the number of cycles.":"An orbit takes 2/50 seconds. Multiply by 1,000.",0)},
    {...base,title:"A runaway frequency",
      concept:"Gravitational radiation removes orbital energy. The separation shrinks and the frequency f climbs. At leading order the rate of change is proportional to f^(11/3) at fixed chirp mass.",
      predict:["Double the wave frequency. What happens to the drift?",["It doubles","It grows 8×","It grows about 12.7×"],2],
      task:`Set the chirp mass to ${m} M☉. Compare the drift at ${f} Hz with the drift at twice that frequency. Stop at the higher value.`,
      hint:`Leave the controls at ${m} M☉ and ${2*f} Hz after comparing the two readings.`,
      measured:match(m,2*f),
      finding:`The drift changes from ${fmt(chirp(m)*f**(11/3))} to ${fmt(chirp(m)*(2*f)**(11/3))} Hz/s. The ratio is 2^(11/3) ≈ 12.70.`,
      ...test(level,`A wave drifts at ${drift} Hz/s. What drift do you expect after its frequency grows by a factor of ${fmt(ratio)}?`,
        drift*ratio**(11/3),"Hz/s","Apply the exponent to the frequency ratio.","Multiply the initial drift by the frequency ratio raised to 11/3.",1)},
    {...base,title:"Weighing an invisible pair",
      concept:"Chirp mass combines the component masses as (m₁m₂)^(3/5) / (m₁ + m₂)^(1/5). At fixed frequency, the drift scales with chirp mass to the power 5/3.",
      predict:["Two binaries have the same frequency. One has twice the chirp mass. How much faster does it sweep in frequency?",["1.67×","2×","3.17×"],2],
      task:`Measure the drift at ${f} Hz. Double the chirp mass from 8 to 16 M☉ while keeping frequency fixed.`,
      hint:`Set the mass slider to 16 M☉ and the frequency to ${f} Hz.`,
      measured:match(16,f),
      finding:"The drift grows by 2^(5/3). Reversing the measurement requires raising the drift ratio to the power 3/5.",
      ...test(level,`At the same frequency, a source drifts ${fmt(ratio)} times as quickly as a ${m} M☉ chirp. What is its chirp mass?`,
        m*ratio**.6,"M☉","Use the inverse exponent 3/5.","Multiply the reference chirp mass by (drift ratio)^(3/5).",2)},
    {...base,title:"The countdown to merger",
      concept:"Integrating the accelerating frequency sweep gives the remaining time 3f / (8 × drift). The formula extrapolates the slow inspiral approximation to a formal endpoint.",
      predict:["What fraction of the remaining time is left when frequency doubles?",["About 16%","About 38%","50%"],0],
      task:"At 20 M☉, move to 60 Hz. Compare the remaining time with the result at 30 Hz.",
      hint:"Set both sliders to their maximum. Read the remaining time in seconds.",
      measured:match(20,60),
      finding:"The remaining time scales as f^(−8/3), so doubling f leaves about 15.75%. A real merger requires a stronger-field model.",
      ...test(level,hard?`At ${f} Hz the drift is ${drift} Hz/s. Estimate the seconds until frequency doubles.`:`At ${f} Hz the drift is ${drift} Hz/s. Estimate the formal remaining time.`,
        3*f/(8*drift)*(hard?1-2**(-8/3):1),"s","First compute 3f / (8 × drift).",
        hard?"Multiply the initial remaining time by 1 − 2^(−8/3).":"Use three eighths of the instantaneous frequency divided by its drift.",0)},
  ];
}
