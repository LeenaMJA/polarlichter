import type { Topic } from "./questions";

type Question = [prompt:string, options:[string,string,string], answer:0|1|2];
export type Lesson = {
  topic:Topic;
  instrument?:{
    mount:(root:HTMLElement)=>()=>void;
    problem:string;
    solution:string;
    sources:[string,string][];
  };
  numeric?:{value:number;unit:string};
  title:string;
  concept:string;
  predict:Question;
  task:string;
  hint:string;
  measured:(lab:HTMLElement)=>boolean;
  finding:string;
  apply:Question;
  clue:string;
  reasoning:string;
};
export type Course = {
  key:string;
  title:string;
  intro:string;
  lessons:Lesson[];
};

const pressed = (lab:HTMLElement,selector:string) => !!lab.querySelector(selector+'[aria-pressed="true"]');
const number = (lab:HTMLElement,selector:string) => lab.querySelector<HTMLInputElement>(selector)!.valueAsNumber;
const pair = (lab:HTMLElement,target:string,reference:string) =>
  lab.querySelector<HTMLSelectElement>(".starlab-select")!.value === target &&
  lab.querySelector<HTMLSelectElement>(".starlab-reference")!.value === reference;

export const courses:Course[] = [
  {
    key:"gravity", title:"Relativity & black holes",
    intro:"Build a light clock, then trace a photon along the edge of capture.",
    lessons:[
      {
        topic:"relativity", title:"A second in motion",
        concept:"A light clock counts each round trip of a pulse between two mirrors. The ship sees a vertical path. The laboratory sees a diagonal because the mirrors move sideways. Both measure the same light speed c.",
        predict:["One tick takes a second on board. How long does it take in the lab when the ship travels at 0.60c?",["0.80 s","1.25 s","1.60 s"],1],
        task:"Stay in Laboratory and adjust the speed until one complete tick takes 1.25 s. Watch how the path changes.",
        hint:"Try 0.60c. Use the speed slider’s arrow keys for steps of 0.01c. The tick duration is independent of the playback position.",
        measured:lab=>pressed(lab,"[data-frame=lab]") && number(lab,".relab-speed")===.6,
        finding:"The lab sees a diagonal path. In half a tick the pulse covers 0.625 light-seconds, with legs 0.5 and 0.375. Light still travels at c. Pythagoras gives a time factor γ = 1/√(1 − v²/c²) = 1.25.",
        apply:["At 0.60c the ship records 12 minutes of coasting. How much laboratory time passes?",["9.6 min","12 min","15 min"],2],
        clue:"The ship’s clock measures proper time. Ask which frame sees the light travel farther, then use γ to convert the 12 minutes.",
        reasoning:"Multiply the time recorded on board by γ. The lab measures 12 × 1.25 = 15 minutes.",
      },
      {
        topic:"relativity", title:"One interval, two frames",
        concept:"Proper time is the time a clock records along its own path. A laboratory observer can recover it from two measurements, the time between ticks and the distance the clock moved.",
        predict:["At 0.80c the lab measures 5/3 s between ticks. Which quantity agrees in both frames?",["Elapsed time","Mirror displacement","c²Δt² − Δx²"],2],
        task:"Set 0.80c. Scrub to the end of the tick, then switch to On board. Compare the elapsed times for those same two events.",
        hint:"Focus the position slider and press End, or drag it fully right. Keep the speed at 0.80c and select On board.",
        measured:lab=>pressed(lab,"[data-frame=clock]") && number(lab,".relab-speed")===.8 && number(lab,".relab-phase")===1000,
        finding:"In the lab, the mirror moves 4/3 light-seconds in 5/3 seconds. In units where c = 1, the interval squared is (5/3)² − (4/3)² = 1. On board the displacement is zero, so the same interval gives one second of proper time.",
        apply:["A probe moves 12 light-years in 13 Earth years at constant velocity. How much does its clock advance?",["5 years","1 year","17.7 years"],0],
        clue:"Use light-years and years so c = 1. Subtract the squared distance from the squared time before taking the square root.",
        reasoning:"For straight inertial motion, proper time is √(Δt² − (Δx/c)²). Here √(169 − 144) = 5 years.",
      },
      {
        topic:"black-holes", title:"The far side of a black hole",
        concept:"Photons follow the straightest paths available in curved spacetime, called null geodesics. A telescope records the direction a ray arrives from. Tracing that ray backwards can lead behind the hole.",
        predict:["A flat disk seen almost edge-on appears to arch above the hole. What if the rays travelled straight?",["The arch stays","The arch disappears","The arch doubles"],1],
        task:"View the disk at 75° or steeper. Switch off Light bending and compare the shape of the far rim.",
        hint:"Use Accretion disk. Set inclination to 80° and clear the Light bending checkbox. The comparison keeps the same shading rule.",
        measured:lab=>pressed(lab,".bh-disk") && number(lab,".bh-range")>=75 && !lab.querySelector<HTMLInputElement>(".bh-bending input")!.checked,
        finding:"Light leaving the far side can curve over the hole toward you. In the straight-ray comparison the circular rim projects to an ellipse. Its short axis shrinks by cos i, with i measured from the disk axis.",
        apply:["At 80° inclination, what short-to-long axis ratio would an unlensed circular rim have?",["0.174","0.500","0.985"],0],
        clue:"The disk looks circular at 0° inclination and edge-on at 90°. Which trigonometric function has those limits?",
        reasoning:"cos 80° ≈ 0.174. A face-on disk has i = 0° and ratio 1. This limit helps distinguish cosine from sine.",
      },
      {
        topic:"black-holes", title:"At the capture threshold",
        concept:"The impact parameter b measures how far an incoming ray would miss the centre if it never bent. Near a black hole, a tiny change in b can separate escape from capture.",
        predict:["Just above the capture threshold, how far can a ray turn before escaping?",["At most 90°","At most 180°","More than a full turn"],2],
        task:"In Photon paths, find the first escaping ray just above the critical value. Look for a deflection between 500° and 530°.",
        hint:"Choose Set critical. Focus the impact slider, then press Right once or tap the +1 control below. The spacing is finest near the threshold.",
        measured:lab=>pressed(lab,".bh-rays") && number(lab,".bh-range")===1,
        finding:"At b = 3√3 GM/c² an incoming ray asymptotically approaches an unstable orbit at r = 3 GM/c². Just outside that boundary it winds around the hole and escapes. The first positive step gives about 520° of deflection.",
        apply:["Double the black hole mass and keep b fixed in kilometres for that same incoming ray. What happens?",["It bends less","It is captured","Its path is unchanged"],1],
        clue:"Compare the fixed offset in kilometres with the new value of 3√3 GM/c².",
        reasoning:"The critical impact parameter scales with mass. Doubling the mass doubles the threshold, putting this ray inside it.",
      },
    ],
  },
  {
    key:"stars", title:"The lives of stars",
    intro:"Separate distance from luminosity and follow two stars to different ends.",
    lessons:[
      {
        topic:"stars", title:"The brightest star in the room",
        concept:"Luminosity measures emitted power. Flux measures the power reaching each square metre of your detector. Spreading the same light across a larger sphere can reverse a brightness ranking.",
        predict:["Sirius is 2.6 parsecs away. Rigel emits far more visible light but lies hundreds of parsecs away. Which looks brighter from Earth?",["Rigel","Sirius","They tie"],1],
        task:"Choose Sirius as the target and Rigel as the reference. Switch to From Earth and read the V-band flux ratio.",
        hint:"Pick Sirius and Rigel using the two star selectors. The lower apparent magnitude marks the brighter object.",
        measured:lab=>pressed(lab,"[data-view=apparent]") && pair(lab,"32349","24436"),
        finding:"Sirius delivers about 4.45 times as much visual flux here. Flux falls as 1/d² because the same power spreads over a sphere of area 4πd². These catalogue estimates ignore extinction.",
        apply:["Move Sirius twice as far away while leaving Rigel fixed. What would the flux ratio Sirius/Rigel become?",["1.1","2.2","8.8"],0],
        clue:"Only the numerator changes. Double the distance in the inverse-square law.",
        reasoning:"Twice the distance gives one quarter of the flux. The ratio falls from about 4.45 to 1.11.",
      },
      {
        topic:"stars", title:"Undoing the distance bias",
        concept:"Absolute magnitude puts every star at a common distance of ten parsecs. The scale runs backwards and is logarithmic. A decrease of five magnitudes multiplies the flux by 100.",
        predict:["Rigel and Sirius have absolute visual magnitudes of −6.93 and +1.45. At 10 pc, how many times brighter is Rigel?",["8.38×","225×","About 2,250×"],2],
        task:"Put Rigel first and Sirius second. Select Equal distance and read the luminosity ratio. Compare it with the flux ratio from Earth.",
        hint:"The swap button reverses the default pair. Choose Equal distance · 10 pc to plot absolute magnitudes.",
        measured:lab=>pressed(lab,"[data-view=absolute]") && pair(lab,"24436","32349"),
        finding:"Five magnitudes correspond to a factor of 100 in flux. The rounded difference of −8.38 gives 10^(0.4 × 8.38) ≈ 2,250. Full catalogue precision gives about 2,260. This estimates the luminosity ratio in the visual band alone.",
        apply:["A second pair differs by 2.5 absolute magnitudes in the same band. What is the larger luminosity divided by the smaller?",["2.5","10","25"],1],
        clue:"Two successive 2.5-magnitude steps must multiply to a factor of 100.",
        reasoning:"10^(0.4 × 2.5) = 10. Half a five-magnitude interval corresponds to the square root of 100.",
      },
      {
        topic:"evolution", title:"How a cooler star gets brighter",
        concept:"A red giant burns hydrogen in a shell around a helium core. Its envelope expands and cools. The total power depends on both surface area and the energy released by each square metre.",
        predict:["At 2,600 K and 2,730 solar luminosities, how large is this star compared with the Sun?",["52 R☉","258 R☉","2,730 R☉"],1],
        task:"Follow the 1 M☉ track to the red giant stage. Read the temperature, radius and luminosity together.",
        hint:"Choose 1 M☉, then move the stage slider to the second stop. The portrait uses compressed sizes.",
        measured:lab=>pressed(lab,"[data-mass='1']") && number(lab,".evo-range")===1,
        finding:"The Stefan–Boltzmann law gives L ∝ R²T⁴. A square metre at 2,600 K radiates just 4.1% as much power as one at 5,772 K. A radius about 258 times solar supplies enough extra area to compensate.",
        apply:["During a later transition, radius halves while temperature doubles. By what factor does luminosity change?",["¼×","2×","4×"],2],
        clue:"Apply both powers in R²T⁴. Halving the radius leaves a quarter of the emitting area.",
        reasoning:"The area shrinks to ¼ while surface flux rises by 2⁴ = 16. The product is 4.",
      },
      {
        topic:"evolution", title:"When the track runs out",
        concept:"After successive rounds of fusion, a massive star can build an iron-rich core. Fusion there no longer supplies enough energy. Densely packed electrons help support the core against gravity.",
        predict:["Which process can hasten collapse by reducing the pressure supplied by electrons?",["Electron capture","Hydrogen shell burning","Wind mass loss"],0],
        task:"Select the 15 M☉ track. Follow the star through the red supergiant stage to core collapse. Watch what happens to its point on the diagram.",
        hint:"Select 15 M☉ and move to the final stage. The plotted points describe a photosphere in approximate equilibrium.",
        measured:lab=>pressed(lab,"[data-mass='15']") && number(lab,".evo-range")===4,
        finding:"Electron capture lowers electron pressure, and breaking heavy nuclei apart consumes energy. The static stellar track ends because the collapse is dynamical. The remnant depends on mass loss, the explosion and fallback.",
        apply:["An explosion ejects most of the envelope, but some material falls back. Which quantity changes most directly in a remnant stability calculation?",["Initial stellar mass","Remnant mass","Initial metallicity"],1],
        clue:"Which property of the compact object changes when it accretes returning material?",
        reasoning:"Fallback adds mass to the compact remnant. Sufficient accretion can drive it above the maximum stable neutron-star mass.",
      },
    ],
  },
  {
    key:"orbits", title:"Orbital mechanics",
    intro:"Infer Saturn’s ring tilt and hunt for Mercury’s fastest day.",
    lessons:[
      {
        topic:"planets", title:"Reading a ring in projection",
        concept:"A circular ring projects to an ellipse. The diameter parallel to the sky plane stays fixed. The perpendicular diameter depends on the opening angle B, measured up from the ring plane.",
        predict:["Saturn’s rings have a projected short axis one quarter of the long axis. What is the opening angle?",["14.5°","22.5°","75.5°"],0],
        task:"In the Planet view, adjust Saturn’s ring opening until the displayed axis ratio b/a is within 0.005 of 0.250.",
        hint:"Choose Saturn and turn on Labels to see the two axes. Aim for 14.5°. Arrow keys adjust the opening in tenths of a degree.",
        measured:lab=>pressed(lab,"#portrait") && lab.querySelector("#planetName")!.textContent==="Saturn" &&
          Math.abs(Math.sin(number(lab,"#planetRange")*Math.PI/180)-.25)<=.005,
        finding:"The long axis stays fixed, while the other axis shrinks by sin |B|. Inverting gives |B| = arcsin(0.25) ≈ 14.48°. The same ellipse could be seen from either side of the plane.",
        apply:["If the opening grows to 30°, what fraction of the face-on area does a thin ring project, ignoring occultation?",["25%","50%","87%"],1],
        clue:"Compare the areas πab and πa². One axis retains its original length.",
        reasoning:"An ellipse has area πab. Relative to πa² the area scales by b/a = sin 30° = 0.5.",
      },
      {
        topic:"planets", title:"Finding Mercury’s fastest day",
        concept:"Solar gravity acts along the radius, so it exerts no torque about the Sun. The line joining a planet to the Sun sweeps out equal areas in equal times, even on an eccentric orbit.",
        predict:["Where does Mercury cover the greatest distance in a day?",["Near aphelion","At mean distance","Near perihelion"],2],
        task:"Switch to Orbits and choose Mercury. Find a date with a Sun–Mercury distance below 0.330 AU. Compare its speed with the reading around 0.46 AU.",
        hint:"Scrub slowly through about 88 days. Watch the AU readout beneath the date slider. Near a minimum, use arrows for single days.",
        measured:lab=>pressed(lab,"#orbitMap") && lab.querySelector("#planetName")!.textContent==="Mercury" &&
          Number(lab.querySelector<HTMLElement>("#worldHint")!.dataset.au)<.3295,
        finding:"Mercury speeds up as it falls toward the Sun. Equal areas sweep out in equal times, so a shorter radius requires a larger transverse speed. At both apsides the velocity is entirely transverse.",
        apply:["If perihelion is at 0.31 AU and aphelion at 0.47 AU, what is the speed ratio vₚ/vₐ?",["1.52","2.30","0.66"],0],
        clue:"Set the products of radius and speed equal at the two ends of the ellipse.",
        reasoning:"Conservation of specific angular momentum gives rₚvₚ = rₐvₐ. The speed ratio is 0.47/0.31 ≈ 1.52.",
      },
      {
        topic:"moon", title:"Two dates for one phase",
        concept:"The terminator divides lunar day from night. In the circular model, the fraction of the disk we see lit is k = (1 − cos D)/2, where D is the Moon’s longitude east of the Sun.",
        predict:["Half the disk is lit. How many positions in the 29.53-day cycle fit that reading?",["One","Two","Four"],1],
        task:"Find the later of the two half-lit phases. Compare the Moon’s position relative to the Sun with the earlier quarter.",
        hint:"Select First quarter and then Last quarter using the phase buttons. The later half-lit view has a longitude difference D of 270°.",
        measured:lab=>pressed(lab,".moonlab-stops button:nth-child(7)"),
        finding:"The fraction k = (1 − cos D)/2 equals ½ at both 90° and 270°. These occur around days 7.38 and 22.15. A later observation breaks the tie because the lit fraction grows at first quarter and shrinks at last quarter.",
        apply:["Yesterday the fraction was 0.55, today it is 0.50. Which longitude difference fits today?",["90°","180°","270°"],2],
        clue:"The illuminated fraction is falling, so the Moon has already passed opposition at 180°.",
        reasoning:"The fraction is decreasing. Its derivative with respect to D is sin D / 2 for D in radians, negative at 270°.",
      },
      {
        topic:"moon", title:"An unreliable lunar clock",
        concept:"A good clock changes steadily. The Moon’s illuminated fraction changes at a rate proportional to sin D. When the slope is small, a tiny error in lit fraction can mean a large error in time.",
        predict:["With a one percentage point uncertainty in lit fraction, where is the phase date hardest to infer?",["Near a full Moon","At first quarter","At last quarter"],0],
        task:"Find a waning Moon that is 75% illuminated. Use the slider to get within one percentage point and read the day and angle.",
        hint:"Start at Waning gibbous and move right toward day 19.69. Use the arrow keys to step by 0.1 day.",
        measured:lab=>{
          const phase=number(lab,".moonlab-range")/2953;
          return phase>.5 && Math.abs((1-Math.cos(2*Math.PI*phase))/2-.75)<=.01;
        },
        finding:"A waning fraction of 0.75 gives cos D = −0.5, so D = 240° and the model age is 19.69 days. Around full Moon the slope falls to zero. Several hours change the illuminated fraction very little.",
        apply:["In the uniform model, how long separates the waxing and waning observations of k = 0.75?",["4.92 days","9.84 days","14.77 days"],1],
        clue:"Solve cos D = −0.5 on both sides of 180°. Convert the difference into a fraction of a full cycle.",
        reasoning:"The two solutions are 120° and 240°. The gap is one third of 29.53 days. Real lunar motion is nonuniform.",
      },
    ],
  },
  {
    key:"sky", title:"Meteors & auroras",
    intro:"Fit a meteor radiant and explain the colours of the northern lights.",
    lessons:[
      {
        topic:"meteors", title:"A point hidden in seven trails",
        concept:"Nearly parallel meteor paths appear to converge in perspective, like railway tracks. Their apparent origin is the radiant. Measurement errors prevent all seven extended trails from meeting exactly.",
        predict:["Which method gives each trail equal geometric weight regardless of its slope?",["Average the tips","Fit vertical offsets","Fit perpendicular offsets"],2],
        task:"Trace the seven trails backwards. Place your estimate on the sky and reveal the fitted radiant. Compare your offset with the RMS residual.",
        hint:"Select Fit radiant or focus the sky and press Enter. The fit uses the entire line through each pair of endpoints.",
        measured:lab=>pressed(lab,".meteorlab-fit"),
        finding:"The least-squares fit minimizes the sum of squared perpendicular distances to the seven lines. A vertical error depends on a line’s slope and fails for vertical trails. RMS measures the scatter around the fit.",
        apply:["A single trail’s perpendicular residual doubles. How does that trail’s contribution to the sum of squares change?",["It doubles","It quadruples","It stays fixed"],1],
        clue:"The least-squares objective adds squared distances. Compare (2d)² with d².",
        reasoning:"A residual d contributes d². Replacing d with 2d gives 4d², which explains the influence of outliers.",
      },
      {
        topic:"meteors", title:"The uncertainty of an intersection",
        concept:"A tight fit can still give an uncertain position. Imagine moving one of two crossing lines sideways by a millimetre. The intersection slides along the stationary line.",
        predict:["For equal position errors, which crossing angle gives the least stable radiant estimate?",["5°","45°","90°"],0],
        task:"Reveal the fit, then move the crosshair until Your offset is below 0.0300. Observe which reported error stays fixed.",
        hint:"Click near the intersection or use arrow keys on the sky. Right raises x, Down raises y. Each step is 0.01, or 0.001 with Shift.",
        measured:lab=>pressed(lab,".meteorlab-fit") && Number(lab.querySelector<HTMLElement>(".meteorlab-status")!.dataset.offset)<.03,
        finding:"Moving the crosshair changes your offset. The RMS residual stays fixed because it belongs to the data and fit. Near-parallel lines can slide past one another with tiny residuals and a large shift in their intersection.",
        apply:["Shift one line sideways by 0.01 at a 30° crossing. How far does the intersection slide along the other line?",["0.005","0.010","0.020"],2],
        clue:"Sketch a right triangle. The 0.01 shift is opposite the 30° angle, and the intersection travels along the hypotenuse.",
        reasoning:"The shift is the opposite side of a right triangle. The distance along the other line is 0.01/sin 30° = 0.020 in these normalized coordinates.",
      },
      {
        topic:"auroras", title:"Two colours from one atom",
        concept:"Excited oxygen can release energy as light or lose it in a collision. Different electronic states have different lifetimes. The longer an atom waits, the more chances a collision has to interrupt it.",
        predict:["At equal collision rates, which oxygen state is more vulnerable to quenching?",["Green · 0.7 s","Red · 110 s","Both equally"],1],
        task:"Isolate the longer-lived oxygen emission. Compare its approximate altitude with the green layer.",
        hint:"Use the colour buttons below the sky. Leave Red selected to inspect the 630.0 nm transition.",
        measured:lab=>pressed(lab,"[data-aurora=red]"),
        finding:"The red upper state waits about 110 seconds on average in isolation. A collision can remove its energy first. Red emission therefore survives best in thinner air, often above the green layer.",
        apply:["What is the spontaneous radiative rate of that 110-second state?",["0.0091 s⁻¹","0.91 s⁻¹","110 s⁻¹"],0],
        clue:"The rate has units of inverse seconds. Its product with the mean lifetime is one.",
        reasoning:"The rate is the reciprocal of the mean lifetime, 1/110 ≈ 0.0091 per second.",
      },
      {
        topic:"auroras", title:"A race between two processes",
        concept:"Radiation and quenching compete. Their rates add, and the probability that one process happens first is its share of the total rate. Write the radiative rate as 1/τ and the collision rate as q.",
        predict:["What fraction of excited atoms emits a photon when qτ = 1?",["0.37","0.50","0.63"],1],
        task:"Open Emission model and set the quenching rate to 1 s⁻¹. Compare the two emission probabilities.",
        hint:"Expand the model beneath the sky. The slider is logarithmic. From the right end move ten steps left to reach 1 s⁻¹.",
        measured:lab=>!!lab.querySelector(".auroralab-model[open]") && number(lab,".auroralab-rate")===0,
        finding:"With two independent constant rates the chance of radiating first is (1/τ)/(1/τ + q) = 1/(1 + qτ). Equal rates give even odds. At q = 1 s⁻¹ the probabilities are about 0.9% for red and 58.8% for green.",
        apply:["What quenching rate reduces the red radiative probability to 10% if τ = 110 s?",["0.00091 s⁻¹","0.0091 s⁻¹","0.082 s⁻¹"],2],
        clue:"Rearrange P = 1/(1 + qτ) into qτ = 1/P − 1.",
        reasoning:"Solving 0.10 = 1/(1 + 110q) gives q = 9/110 ≈ 0.082 s⁻¹. Brightness also depends on how many atoms are excited.",
      },
    ],
  },
];

export function courseLink(topic:Topic):string {
  const course=courses.find(c=>c.lessons.some(l=>l.topic===topic))!;
  return `#courses/${course.key}/${course.lessons.findIndex(l=>l.topic===topic)+1}`;
}
