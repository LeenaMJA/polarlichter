import { blackHoleLab } from "./black-holes";
import { relativityLab } from "./relativity";
import { evolutionLab } from "./evolution";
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
  "black-holes":{
    title:"Black holes",mount:blackHoleLab,
    problem:"Why can photons on a circular orbit at three gravitational radii define a larger circle on an observer’s image?",
    solution:"The apparent offset b differs from the closest radius r. In units of GM/c², a turning point satisfies 1/b² = (1 − 2/r)/r². The right side peaks at r = 3. Substitution gives b = 3√3 ≈ 5.196. This critical curve separates capture from escape for rays arriving from infinity. Where the disk shines depends on its geometry, so the dark area in an image need not end at that curve.",
    follow:["Compare clocks in motion","#learn/relativity"],
    sources:[["NASA · Accretion disks","https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/"],
      ["Gralla, Holz & Wald · Photon rings","https://arxiv.org/abs/1906.00873"],
      ["Luminet · Thin disk optics","https://articles.adsabs.harvard.edu/pdf/1979A%26A....75..228L"]],
  },
  relativity:{
    title:"Special relativity",mount:relativityLab,
    problem:"A light clock moves at 0.80c. Can two observers agree on the interval between ticks when their measured times differ?",
    solution:"Two returns to the lower mirror occur 1 s apart at the same location in the clock frame. In the lab, the elapsed time is 5/3 s and the displacement is 4/3 light-seconds. The invariant interval c²Δt² − Δx² is (25 − 16)/9 = 1 light-second squared in both frames. These events are timelike. Each single flight of the light pulse between mirrors has zero spacetime interval.",
    follow:["Explore light near a black hole","#learn/black-holes"],
    sources:[["MIT · Special relativity","https://ocw.mit.edu/courses/sts-042-einstein-oppenheimer-feynman-physics-in-the-20th-century-fall-2020/mitsts_042j_f20_lec05.pdf#page=24"],
      ["OpenStax · Lorentz transformations","https://openstax.org/books/university-physics-volume-3/pages/5-summary"]],
  },
  evolution:{
    title:"Stellar evolution",mount:evolutionLab,
    problem:"How can a red giant with a surface temperature of 2,600 K radiate 2,730 times as much power as the Sun?",
    solution:"For an effective temperature T, luminosity is L = 4πR²σT⁴. Each square metre radiates only (2,600 / 5,772)⁴ ≈ 4.1% of the solar surface flux. To account for the luminosity, the radius must be √2,730 × (5,772 / 2,600)² ≈ 258 solar radii. The star moves up and right as its surface expands and cools.",
    follow:["Compare stars in the catalogue","#learn/stars"],
    sources:[["NASA · Stellar types","https://science.nasa.gov/universe/stars/types/"],
      ["Schröder & Smith · Solar evolution","https://academic.oup.com/mnras/article/386/1/155/977315"],
      ["Groh et al. · Massive stars","https://www.aanda.org/articles/aa/pdf/2013/10/aa21906-13.pdf#page=6"]],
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
      ${topic.key==="planets"||topic.key==="black-holes"?"":'<h2 class="topic-heading">'+chapter.title+'</h2>'}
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
