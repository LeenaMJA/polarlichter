import { courses, type Course, type Lesson } from "./curriculum";
import { chapters } from "./learn";
import { icon } from "./icons";
import { lunarLab } from "./lunar-lab";
import { diskImage } from "./disk";
import { portrait, stamp } from "./planet-art";
import { starCover } from "./evolution";
import { renderScene } from "./aurora-lab";

const storageKey="polarlichter.courses.v1";
const ids=courses.flatMap(c=>c.lessons.map((_,i)=>c.key+"/"+(i+1)));
const done=new Set<string>();
const active:Record<string,number>={};
let temporary=false;

// Only accept IDs for lessons in this edition. Leave unreadable saves intact.
function readProgress() {
  if (temporary) return;
  try {
    const raw=localStorage.getItem(storageKey);
    if (raw===null) return;
    const saved=JSON.parse(raw);
    if (!Array.isArray(saved?.done) || !saved.done.every((id:unknown)=>typeof id==="string" && ids.includes(id))
      || !saved.active || typeof saved.active!=="object" || Array.isArray(saved.active)
      || !Object.entries(saved.active).every(([key,n])=>Number.isInteger(n) && ids.includes(key+"/"+n))) {
      temporary=true;
      return;
    }
    for (const id of saved.done) done.add(id);
    Object.assign(active,saved.active);
  } catch { temporary=true; }
}
function writeProgress() {
  if (temporary) return;
  try { localStorage.setItem(storageKey,JSON.stringify({done:[...done],active})); }
  catch { temporary=true; }
}
const note=()=>temporary ? "Course progress lasts only in this tab. Browser storage is unavailable or the saved record is unreadable." : "";
const count=(course:Course)=>course.lessons.filter((_,i)=>done.has(course.key+"/"+(i+1))).length;
function next(course:Course) {
  const step=active[course.key];
  if (step && !done.has(course.key+"/"+step)) return step;
  return course.lessons.findIndex((_,i)=>!done.has(course.key+"/"+(i+1)))+1 || 1;
}

// Render the same models as the lessons once, at thumbnail resolution.
const covers=new Map<string,HTMLCanvasElement>();
function cover(key:string) {
  const existing=covers.get(key);
  if (existing) return existing;
  const canvas=document.createElement("canvas");
  const w=canvas.width=440,h=canvas.height=250;
  const c=canvas.getContext("2d")!;
  if (key==="gravity") diskImage(w,h,80,true)(c,0);
  if (key==="stars") starCover(c);
  if (key==="orbits") stamp(c,portrait(5,120,18),5,w/2,h/2,87);
  if (key==="sky") c.drawImage(renderScene(w/2,h/2)("all"),0,0,w,h);
  canvas.setAttribute("aria-hidden","true");
  covers.set(key,canvas);
  return canvas;
}

function catalog(root:HTMLElement) {
  root.innerHTML=`<div class="catalog-heading"><h2>Courses</h2>
    <span>${done.size?done.size+" of "+ids.length+" lessons complete":""}</span></div>
    <div class="course-list">${courses.map(c=>{
      const n=count(c),total=c.lessons.length;
      const action=n===total?"Review":active[c.key]||n?"Continue":"Start course";
      return `<a class="course-row" href="#courses/${c.key}/${next(c)}">
        <div class="course-art" data-cover="${c.key}"></div>
        <div class="course-copy">
          <span class="course-length">${n?n+" / "+total+" complete":total+" lessons"}</span>
          <h3>${c.title}</h3>
          <p>${c.intro}</p>
        </div>
        <span class="course-action">${action} ${icon("arrow")}</span>
      </a>`;
    }).join("")}</div>
    <p id="progressNote">${note()||"Lesson progress is saved in this browser."}</p>`;
  for (const art of root.querySelectorAll<HTMLElement>(".course-art")) art.append(cover(art.dataset.cover!));
}

function question(id:"predict"|"apply",q:Lesson["predict"]) {
  return `<div class="challenge" id="${id}" role="group" aria-labelledby="${id}Text">
    <p tabindex="-1" id="${id}Text">${q[0]}</p>
    <div class="options">${q[1].map(a=>`<button type="button">${a}</button>`).join("")}</div></div>`;
}

type View={title:string;dispose?:()=>void;focus?:HTMLElement};
export function showCourses(root:HTMLElement,key:string,step:number,phase:number):View {
  readProgress();
  const course=courses.find(c=>c.key===key);
  const lesson=course?.lessons[step-1];
  if (!course || !lesson) {
    catalog(root);
    return {title:"Courses"};
  }
  const chapter=chapters[lesson.topic],id=key+"/"+step;
  const phaseJump=lesson.topic==="moon" && [0,2,4,6].includes(phase);
  const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  if (!done.has(id)) {
    active[key]=step;
    writeProgress();
  }
  const quiz=`<a href="#quizzes/${lesson.topic}">${chapter.title} quiz ${icon("arrow")}</a>`;
  root.innerHTML=`<div class="course-nav">
      <a href="#courses">Courses</a> <span aria-hidden="true">/</span> <span>${course.title}</span>
      <details class="syllabus">
        <summary>Lesson ${step} of ${course.lessons.length}</summary>
        <nav aria-label="Course lessons">${course.lessons.map((l,i)=>{
          const page=key+"/"+(i+1);
          return `<a href="#courses/${page}" ${step===i+1?'aria-current="step"':""}><span>${i+1}</span>${l.title}
            <span data-complete="${page}">${done.has(page)?'Done':""}</span></a>`;
        }).join("")}</nav>
      </details>
    </div>
    <section class="brief">
      <h2 id="lessonTitle" tabindex="-1">${lesson.title}</h2>
      <div id="prompt"><p class="concept">${lesson.concept}</p>${question("predict",lesson.predict)}</div>
    </section>
    <div id="demonstration"></div>
    <div class="reading" hidden id="reading">
      <button class="confirm" id="check">Check measurement ${icon("arrow")}</button>
      <p tabindex="-1" role="status" id="issue"></p>
    </div>
    <section class="conclusion" id="result" hidden></section>
    <p id="progressNote" role="status">${note()}</p>
    <footer class="lesson-end">
      <details class="theory">
        <summary>Worked problem &amp; sources</summary>
        <div class="derivation"><h3>${chapter.problem}</h3><p>${chapter.solution}</p>
          <div class="references">${chapter.sources.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener">${label} ${icon("arrowUpRight")}</a>`).join("")}</div>
        </div>
      </details>
      ${quiz}
    </footer>`;
  const lab=get("demonstration");
  const dispose=phaseJump?lunarLab(lab,phase):chapter.mount(lab);
  const syllabus=root.querySelector<HTMLDetailsElement>(".syllabus")!;
  syllabus.onkeydown=e=>{
    if (e.key==="Escape") {
      syllabus.open=false;
      syllabus.querySelector("summary")!.focus();
    }
  };
  syllabus.querySelector("nav")!.onclick=()=>{syllabus.open=false;};
  syllabus.addEventListener("focusout",e=>{
    if (!syllabus.contains(e.relatedTarget as Node|null)) syllabus.open=false;
  });
  function reveal(element:HTMLElement) {
    element.focus({preventScroll:true});
    element.scrollIntoView({block:"nearest"});
  }

  get("predict").querySelectorAll("button").forEach((button,i)=>{
    button.onclick=()=>{
      get("prompt").innerHTML=`<p class="task" id="task" tabindex="-1">${lesson.task}</p>
        <div class="assist">
          <details><summary>Hint</summary><p>${lesson.hint}</p></details>
          <span>Prediction · ${lesson.predict[1][i]}</span>
        </div>`;
      get("reading").hidden=false;
      lab.oninput=lab.onclick=()=>{get("issue").textContent="";};
      reveal(get("task"));
      get("check").onclick=()=>{
        if (!lesson.measured(lab)) {
          get("issue").textContent="Try another reading. "+lesson.hint;
          reveal(get("issue"));
          return;
        }
        get("reading").hidden=true;
        conclude(i);
      };
    };
  });

  const conclude=(prediction:number)=>{
    const result=get("result");
    const [prompt,options,answer]=lesson.predict;
    result.hidden=false;
    result.innerHTML=`<h3 tabindex="-1" id="finding">${prediction===answer?"Your prediction held up":"Compare your prediction"}</h3>
      <p>${prompt}</p>
      <p class="comparison">You chose “${options[prediction]}”. ${answer!==prediction?"The model supports “"+options[answer]+"”.":""}</p>
      <p>${lesson.finding}</p>
      <h3 id="applyTitle">Apply it</h3>${question("apply",lesson.apply)}
      <p id="reason" role="status"></p>`;
    reveal(get("finding"));
    result.scrollIntoView({block:"start"});
    get("apply").querySelectorAll("button").forEach((button,i)=>{
      button.onclick=()=>{
        if (i!==lesson.apply[2]) {
          button.classList.add("retry");
          const misses=get("apply").querySelectorAll(".retry").length;
          get("reason").textContent="Try again. "+(misses===1?lesson.clue:lesson.reasoning);
          get("reason").scrollIntoView({block:"nearest"});
          return;
        }
        readProgress();
        done.add(id);
        active[key]=next(course);
        writeProgress();
        get("progressNote").textContent=note();
        syllabus.querySelector('[data-complete="'+id+'"]')!.textContent="Done";
        const total=course.lessons.length;
        const n=count(course);
        const remaining=step<total?step+1:next(course);
        const onward=step===total && n===total
          ? `<a class="next-lesson" href="#courses">All courses ${icon("arrow")}</a>`
          : `<a class="next-lesson" href="#courses/${key}/${remaining}">Next lesson · ${course.lessons[remaining-1].title} ${icon("arrow")}</a>`;
        get("applyTitle").remove();
        get("apply").remove();
        get("reason").remove();
        result.insertAdjacentHTML("beforeend",`<div class="course-done">
          <h3 tabindex="-1" id="success">${n===total?"Course complete":"Lesson complete · "+n+" of "+total}</h3>
          <p>${lesson.apply[0]}</p><p><strong>${lesson.apply[1][i]}</strong> · ${lesson.reasoning}</p>
          ${onward}</div>`);
        reveal(get("success"));
        get("success").scrollIntoView({block:"center"});
      };
    });
  };
  return {
    title:lesson.title+" · "+course.title,
    focus:phaseJump?lab.querySelector<HTMLElement>('.moonlab-stops button[aria-pressed="true"]')!:get("lessonTitle"),
    dispose,
  };
}
