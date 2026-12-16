import { planetLab } from "./planets";
import { lunarLab } from "./lunar-lab";
import { starLab } from "./star-lab";
import { meteorLab } from "./meteor-lab";
import { auroraLab } from "./aurora-lab";
import { topics, type Topic } from "./questions";
import { quizzes } from "./study";
import { icon } from "./icons";

type Chapter={
  title:string;
  intro:string;
  mount:(root:HTMLElement)=>()=>void;
  task:string;
  follow:[string,string];
  sources:[string,string][];
};
const chapters:Record<Topic,Chapter>={
  planets:{
    title:"Eight worlds around one star",intro:"",mount:planetLab,
    task:"At opposition, Earth passes between the Sun and an outer planet. Open the atlas for February 19, 2027. Find Mars, then follow its path across the night.",
    follow:["Find Mars at opposition","#atlas/mars"],
    sources:[["NASA · Planet sizes and distances","https://science.nasa.gov/solar-system/planet-sizes-and-locations-in-our-solar-system/"]],
  },
  moon:{
    title:"Why does the Moon change shape?",mount:lunarLab,
    intro:"Drag the Moon around Earth. Watch how much of its sunlit side faces you.",
    task:"On June 8, 2027 the crescent Moon sits near Jupiter. Try the next evening at the same time. Which way did the Moon move, and how much of it is lit?",
    follow:["Find the crescent","#atlas/crescent"],
    sources:[["NASA · Moon phases","https://science.nasa.gov/moon/moon-phases/"]],
  },
  stars:{
    title:"How bright is a star, really?",mount:starLab,
    intro:"Compare Sirius and Rigel. Which looks brighter from Earth, and which would win at the same distance?",
    task:"Light takes years to travel between stars. Pick a year in Light finder and see which of tonight’s stars sent its light toward us around then.",
    follow:["Open Light finder","#atlas/light"],
    sources:[["University of Iowa · Star colours and magnitudes","https://itu.physics.uiowa.edu/labs/advanced/hertzsprung-russell-diagram-and-star-clusters"],
      ["Chandra · The H–R diagram","https://chandra.si.edu/edu/formal/variable_stars/bg_info.html"]],
  },
  meteors:{
    title:"Trace a meteor shower",mount:meteorLab,
    intro:"Grains of comet dust enter our atmosphere on nearly parallel paths. Perspective makes them seem to fan out from one point, the radiant.",
    task:"Every August, we cross debris from comet Swift–Tuttle. Locate the Perseid radiant, then imagine the widest patch of sky you could watch with just your eyes.",
    follow:["Find the Perseids","#atlas/perseids"],
    sources:[["American Meteor Society · Showers","https://www.amsmeteors.org/meteor-showers/"],
      ["NASA · Perseids","https://science.nasa.gov/solar-system/meteors-meteorites/perseids/"]],
  },
  auroras:{
    title:"What colours the northern lights?",mount:auroraLab,
    intro:"One gas can produce two colours. Switch between red and green to see how height changes the light we see.",
    task:"In the May 2024 replay, switch between Observed and Submitted at the same hour. Reports move between hours even though the sky people saw stays the same. A higher count cannot tell us how bright the aurora was.",
    follow:["Explore the 2024 storm","#replay"],
    sources:[["Canadian Space Agency · Aurora colours","https://www.asc-csa.gc.ca/eng/astronomy/northern-lights/colours-of-northern-lights.asp"],
      ["NOAA · How auroras form","https://www.swpc.noaa.gov/phenomena/aurora"]],
  },
};
const trials:Record<Topic,[string,string,string,()=>boolean]>={
  planets:["Make Saturn’s rings almost disappear.","Choose Saturn in Planet view. Move Ring opening all the way to 0°.",
    "Edge-on, the main rings look like a line. They’re typically only about ten metres thick.",
    ()=>get("planetName").textContent==="Saturn" && get("portrait").getAttribute("aria-pressed")==="true" && (get("planetRange") as HTMLInputElement).value==="0"],
  moon:["Find the half-lit Moon that grows brighter each night.","Look for a quarter phase between new and full Moon.",
    "At first quarter we see half of the Moon’s disk lit, and it’s waxing.",
    ()=>get("demonstration").querySelector(".moonlab-phase")?.textContent==="First quarter"],
  stars:["Find the brightest star in this sample as seen from Earth.","Switch to From Earth and try Sirius.",
    "Sirius wins from Earth. Switch to Equal distance and compare it with Rigel.",
    ()=>!!document.querySelector('.starlab-mode [data-view="apparent"][aria-pressed="true"]') && document.querySelector<HTMLSelectElement>(".starlab-select")?.value==="32349"],
  meteors:["Pick the radiant of this shower.","Trace each trail backward from the bright tip. The text clues describe the intersection.",
    "The radiant is a perspective effect, just like two railway tracks meeting in the distance.",
    ()=>!!document.querySelector('.meteorlab-answer[aria-disabled="true"]')],
  auroras:["Isolate the glow that forms highest up.","Look for a band of oxygen above the green curtain.",
    "Oxygen can glow red in the thin air around 300–400 km up.",
    ()=>!!document.querySelector('[data-aurora="red"][aria-pressed="true"]')],
};

function challenge(topic:Topic) {
  const [prompt,hint,why,done]=trials[topic];
  const box=get("trial");
  const button=box.querySelector("button")!;
  const text=get("trialText");
  text.textContent=prompt;
  get("trialHint").textContent=hint;
  button.onclick=()=>{
    const note=get("trialHint");
    note.hidden=!note.hidden;
    button.setAttribute("aria-expanded",String(!note.hidden));
    button.textContent=note.hidden?"Hint":"Hide hint";
  };
  function check(){
    if(!done() || box.classList.contains("solved"))return;
    box.classList.add("solved");
    get("trialHint").hidden=true;
    button.hidden=true;
    get("trialLabel").textContent="Solved";
    text.textContent=why;
  }
  const stage=get("demonstration");
  for (const event of ["input","change","click","keydown"]) stage.addEventListener(event,check);
}
const symbols=["orbit","moon","stars","trails","aurora"] as const;
let dispose:(()=>void)|undefined;
const get=(id:string)=>document.getElementById(id)!;
export function learn(route:string|null) {
  dispose?.();dispose=undefined;
  const content=get("lesson");
  content.replaceChildren();
  if (!route)return;
  const [page,key,phase]=route.split("/");
  const studying=page==="quizzes";
  const heading=get("learnTitle");
  const nav=get("chapters");
  heading.innerHTML="Astronomy <em>"+(studying?"quizzes":"guide")+"</em>";
  nav.hidden=studying;
  if(studying) {
    document.title="Polarlichter · Astronomy quizzes";
    quizzes(content,key);
    return;
  }
  const index=Math.max(0,topics.findIndex(t=>t.key===key));
  const topic=topics[index],chapter=chapters[topic.key],next=topics[index+1];
  document.title="Polarlichter · "+topic.name+" · Astronomy guide";
  nav.innerHTML=topics.map((t,i)=>`<a href="#learn/${t.key}" ${i===index?'aria-current="page"':""}>
    ${icon(symbols[i])}${t.name}</a>`).join("");
  content.innerHTML=`
    <section aria-labelledby="chapterHeading">
      <div class="${index===0?"sr":"topic-heading"}"><div><h2 id="chapterHeading">${chapter.title}</h2>
        <p>${chapter.intro}</p></div>
        ${index===0?"":`<a href="#quizzes/${topic.key}" class="lesson-action">Take the quiz ${icon("arrow")}</a>`}
      </div>
      <div id="trial">
        <div class="trial-row"><span role="status"><b id="trialLabel">Challenge</b> <span id="trialText"></span></span>
        <button aria-expanded="false" aria-controls="trialHint">Hint</button></div>
        <p hidden id="trialHint"></p>
      </div>
      <div id="demonstration"></div>
    </section>
    <aside class="observing-task">
      <h3>Try it in the sky</h3>
      <p>${chapter.task}</p>
      <a href="${chapter.follow[1]}">${chapter.follow[0]} ${icon("arrow")}</a>
    </aside>
    <footer><div>${chapter.sources.map(([name,url])=>`<a target="_blank" rel="noopener" href="${url}">${name} ${icon("arrowUpRight")}</a>`).join("")}</div>
      <a href="${next?"#learn/"+next.key:"#quizzes"}">${next?"Next · "+next.name:"Try a quiz"} ${icon("arrow")}</a>
    </footer>`;
  const root=get("demonstration");
  dispose=topic.key==="moon"&&phase ? lunarLab(root,Number(phase)) : chapter.mount(root);
  challenge(topic.key);
}
