import { planetLab } from "./planets";
import { lunarLab } from "./lunar-lab";
import { starLab } from "./star-lab";
import { meteorLab } from "./meteor-lab";
import { auroraLab } from "./aurora-lab";
import { topics, type Topic } from "./questions";
import { quizzes } from "./study";

type Chapter={
  title:string;
  mount:(root:HTMLElement)=>()=>void;
  problem:string;
  solution:string;
  follow:[string,string];
  sources:[string,string][];
};
const chapters:Record<Topic,Chapter>={
  planets:{
    title:"Orbital mechanics",mount:planetLab,
    problem:"Can a resonance at a ring edge tell us how far away a moon orbits? Assume a ring particle completes two orbits per moon orbit and the ring radius is 118,000 km.",
    solution:"Both bodies orbit the same mass. Kepler’s third law gives aₘ / aᵣ = (Pₘ / Pᵣ)^(2/3) = 2^(2/3). The moon should orbit about 187,300 km from the centre. This estimate treats Saturn as spherical and ignores orbital precession. The 2∶1 resonance with Mimas helps shape the outer edge of Saturn’s B ring.",
    follow:["Observe Mars at opposition","#atlas/mars"],
    sources:[["NASA · Saturn’s B ring","https://science.nasa.gov/photojournal/straw-in-the-b-rings-edge/"],
      ["NASA · Kepler’s laws","https://science.nasa.gov/solar-system/orbits-and-keplers-laws/"],
      ["NASA · Planet sizes","https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/"]],
  },
  moon:{
    title:"Lunar geometry",mount:lunarLab,
    problem:"A measurement places the illuminated fraction at 0.96 ± 0.01. How precisely does this constrain the Moon’s position in its cycle?",
    solution:"In the circular model, cos D = 1 − 2k. Both 156.9° and 203.1° fit. Differentiating gives |δD| ≈ 2δk / |sin D| = 0.051 radians, about 2.9° or 5.8 hours on each branch. Near full Moon the derivative of k tends to zero, making this inversion unstable.",
    follow:["Locate the Moon near Jupiter","#atlas/crescent"],
    sources:[["NASA · Lunar orbit","https://eclipse.gsfc.nasa.gov/help/moonorbit.html"],
      ["NASA · Saros cycles","https://eclipse.gsfc.nasa.gov/SEsaros/SEsaros.html"]],
  },
  stars:{
    title:"Stellar photometry",mount:starLab,
    problem:"Two stars have the same apparent V magnitude. One is ten times farther away and suffers 0.50 mag more extinction. What is the ratio of their V-band luminosities?",
    solution:"Received flux scales as Lᵥ × 10^(−0.4Aᵥ) / d². At equal flux the distant star must emit 10² × 10^0.2 ≈ 158 times as much V-band light. Ignoring extinction would give a ratio of 100. Neither value establishes the total power across all wavelengths.",
    follow:["Explore stellar light travel times","#atlas/light"],
    sources:[["K-State · Magnitudes","https://www.phys.k-state.edu/personal/wysin/astro/magnitudes.html"],
      ["Yale · Photometry","https://www.astro.yale.edu/vdbosch/astro320_notes.pdf#page=147"],
      ["Chandra · The H–R diagram","https://chandra.si.edu/edu/formal/variable_stars/bg_info.html"]],
  },
  meteors:{
    title:"Meteor radiants",mount:meteorLab,
    problem:"Two measured trails cross at 5°. If one fitted line moves perpendicular to itself by 0.01 coordinate units, how far does their intersection move?",
    solution:"The intersection slides along the other line by 0.01 / sin 5° ≈ 0.115 units. At 90° the same error would displace it by only 0.01. A small residual can coexist with large positional uncertainty when trail directions are nearly parallel.",
    follow:["Locate the Perseid radiant","#atlas/perseids"],
    sources:[["IMO · Observing methods","https://www.imo.net/observations/methods/visual-observation/minor/"],
      ["NASA · Perseids","https://science.nasa.gov/solar-system/meteors-meteorites/perseids/"]],
  },
  auroras:{
    title:"Auroral emission",mount:auroraLab,
    problem:"At what collision rate does an excited oxygen atom have equal chances of losing its energy by radiation or by quenching?",
    solution:"For independent constant rates A and q, the probability of emission is A / (A + q). Equal odds require q = A = 1 / τ. The red upper state reaches this threshold at 0.0091 s⁻¹, the green at 1.43 s⁻¹. Translating either threshold into altitude needs a density profile and state-specific rate coefficients.",
    follow:["Compare sighting and submission times","#replay"],
    sources:[["CSA · Emission heights","https://www.asc-csa.gc.ca/eng/astronomy/northern-lights/colours-of-northern-lights.asp"],
      ["UNIS · Oxygen emission","https://aurora.unis.no/doc/PHD-Thesis-Charlotte-van-Hazendonk.pdf#page=36"],
      ["NASA · Excited states","https://ntrs.nasa.gov/api/citations/19690020824/downloads/19690020824.pdf#page=72"]],
  },
};

const get=(id:string)=>document.getElementById(id)!;
const menu=get("topicSwitch") as HTMLDetailsElement;
const nav=get("chapters");
nav.innerHTML=topics.map(t=>`<a href="#learn/${t.key}">${chapters[t.key].title}</a>`).join("");
document.addEventListener("click",e=>{
  if(!menu.contains(e.target as Node) || nav.contains(e.target as Node))menu.open=false;
});
menu.addEventListener("focusout",e=>{
  if(e.relatedTarget && !menu.contains(e.relatedTarget as Node))menu.open=false;
});
menu.addEventListener("keydown",e=>{
  if(e.key==="Escape" && menu.open){
    menu.open=false;
    menu.querySelector("summary")!.focus();
  }
});

let dispose:(()=>void)|undefined;
export function learn(route:string|null) {
  dispose?.();dispose=undefined;
  const content=get("lesson");
  content.replaceChildren();
  menu.open=false;
  get("topicName").textContent="Topics";
  for(const link of nav.querySelectorAll("a"))link.removeAttribute("aria-current");
  if (!route)return;
  const [page,key,phase]=route.split("/");
  const heading=get("learnTitle");
  get("nextNight").hidden=page==="quizzes";
  if(page==="quizzes") {
    heading.textContent="Astronomy quizzes";
    document.title="Polarlichter · Astronomy quizzes";
    quizzes(content,key);
    return;
  }
  const topic=topics.find(t=>t.key===key)??topics[0],chapter=chapters[topic.key];
  heading.textContent=chapter.title;
  get("topicName").textContent=topic.name;
  nav.querySelector(`[href="#learn/${topic.key}"]`)!.setAttribute("aria-current","page");
  document.title="Polarlichter · "+chapter.title;
  content.innerHTML=`
    <section aria-labelledby="learnTitle">
      ${topic.key==="planets"?"":'<h2 class="topic-heading">'+chapter.title+'</h2>'}
      <div id="demonstration"></div>
    </section>
    <div class="lesson-tail">
      <details class="theory">
        <summary>Worked example</summary>
        <div class="derivation">
          <h3>${chapter.problem}</h3>
          <p>${chapter.solution}</p>
          <div class="references">${chapter.sources.map(([name,url])=>`<a target="_blank" rel="noopener" href="${url}">${name} ↗</a>`).join("")}</div>
        </div>
      </details>
      <a href="#quizzes/${topic.key}" class="lesson-action">Practice problems →</a>
      <a href="${chapter.follow[1]}">${chapter.follow[0]} ↗</a>
    </div>`;
  const root=get("demonstration");
  dispose=topic.key==="moon"&&phase ? lunarLab(root,Number(phase)) : chapter.mount(root);
}
