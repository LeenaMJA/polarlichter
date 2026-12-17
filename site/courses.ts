import type { Lesson } from "./curriculum";
import { describe, lessonsFor } from "./catalog";
import { progress, lessonCount, levelId, originals as coursesAtLaunch } from "./progress";
import { planetCover } from "./exoplanets";
import { spectrumCover } from "./doppler";
import { observatoryCover } from "./observatory";
import { chapters } from "./learn";
import { icon } from "./icons";
import { lunarLab } from "./lunar-lab";
import { diskImage } from "./disk";
import { portrait, stamp } from "./planet-art";
import { starCover } from "./evolution";
import { renderScene } from "./aurora-lab";

const {done,active}=progress;

// Render the same models as the lessons once, at thumbnail resolution.
const covers=new Map<string,HTMLCanvasElement>();
function cover(key:string) {
  const existing=covers.get(key);
  if (existing) {
    // A finished subject can occur several times on the same page.
    const copy=existing.cloneNode(false) as HTMLCanvasElement;
    copy.getContext("2d")!.drawImage(existing,0,0);
    return copy;
  }
  const canvas=document.createElement("canvas");
  const w=canvas.width=440,h=canvas.height=250;
  const c=canvas.getContext("2d")!;
  if (key==="gravity") diskImage(w,h,80,true)(c,0);
  if (key==="stars") starCover(c);
  if (key==="orbits") stamp(c,portrait(5,120,18),5,w/2,h/2,87);
  if (key==="sky") c.drawImage(renderScene(w/2,h/2)("all"),0,0,w,h);
  if (key==="exoplanets") planetCover(c);
  if (key==="doppler") spectrumCover(c);
  if (key==="distance" || key==="waves") observatoryCover(c,key);
  canvas.setAttribute("aria-hidden","true");
  covers.set(key,canvas);
  return canvas;
}

function fillCovers(root:HTMLElement) {
  for (const art of root.querySelectorAll<HTMLElement>(".course-art")) art.append(cover(art.dataset.cover!));
}
function path(key:string) {
  return `#courses/${key}/${progress.next(key)}`;
}

function listing(key:string) {
  const c=describe(key);
  const n=progress.count(key),started=active[key]||n;
  const isNew=!started && c.level===1 && progress.finished.length && !coursesAtLaunch.includes(key);
  const action=started?"Continue":c.level>1?"Start level "+c.level:"Start course";
  return `<a class="course-row" href="${path(key)}">
    <div class="course-art" data-cover="${c.art}"></div>
    <div class="course-copy">
      <span class="course-length">${isNew?"New · ":""}${c.label} · ${n?n+" / "+lessonCount+" complete":lessonCount+" lessons"}</span>
      <h3>${c.title}</h3>
      <p>${c.intro}</p>
    </div>
    <span class="course-action">${action} ${icon("arrow")}</span>
  </a>`;
}

function catalog(root:HTMLElement) {
  const available=[...progress.open].map(([series,level])=>levelId(series,level));
  const levels:string[]=[],current:string[]=[];
  for (const key of available) {
    if (describe(key).level>1 && !active[key]) levels.push(key);
    else current.push(key);
  }
  // Keep the original order on first use, then put new releases and work
  // already in progress ahead of unopened older courses.
  const weight=new Map(available.map((key,i)=>[key,active[key]||progress.count(key)?available.length:coursesAtLaunch.includes(key)?0:i]));
  current.sort((a,b)=>weight.get(b)!-weight.get(a)!);
  root.innerHTML=`<div class="catalog-heading"><h2>Courses</h2>
    <span>${progress.finished.length?`<a href="#finished">${progress.finished.length} finished</a>`:done.size?done.size+" of "+coursesAtLaunch.length*lessonCount+" lessons complete":""}</span></div>
    <div class="course-list">${current.map(listing).join("")}</div>
    ${levels.length?`<h3 class="levels-heading">Higher levels</h3><div class="course-list levels">${levels.map(listing).join("")}</div>`:""}
    <p id="progressNote">${progress.note||"Finish all four lessons to unlock a new course and a higher level. Progress stays in this browser."}</p>`;
  fillCovers(root);
}

export function showFinished(root:HTMLElement) {
  progress.read();
  const history=[...progress.finished].reverse();
  root.innerHTML=`<div class="catalog-heading"><h2>Finished courses</h2>
    <span>${history.length?history.length*lessonCount+" lessons complete":""}</span></div>
    <div class="course-list">${history.map(key=>{
      const c=describe(key),higher=levelId(c.series,c.level+1);
      const offered=progress.open.get(c.series)===c.level+1;
      return `<article class="finished-row">
        <div class="course-art" data-cover="${c.art}"></div>
        <div><span class="course-length">${c.label} · ${lessonCount} of ${lessonCount} complete</span>
        <h3>${c.title}</h3></div>
        <div class="history-actions">
          <a href="#courses/${key}/1" aria-label="Review ${c.title}, ${c.label}">Review</a>
          ${offered?`<a href="${path(higher)}" class="level-link" aria-label="${active[higher]?"Continue":"Start"} ${c.title}, ${describe(higher).label}">${active[higher]?"Continue":"Start"} level ${c.level+1} ${icon("arrow")}</a>`:""}
        </div>
      </article>`;
    }).join("")||`<div class="history-empty"><p>Finish all four lessons in a course to see it here. You can review it anytime or move up a level.</p>
      <a href="#courses" class="next-lesson">Browse courses ${icon("arrow")}</a></div>`}</div>
    <p id="progressNote">${progress.note}</p>`;
  fillCovers(root);
}

function unlocks(key:string,posted?:string) {
  const c=describe(key);
  const higher=levelId(c.series,c.level+1);
  const pick=(id:string,label:string)=>{
    const choice=describe(id);
    return `<a href="${path(id)}">
      <div class="course-art" data-cover="${choice.art}"></div>
      <div><span class="course-length">${label}</span><strong>${choice.title} ${icon("arrow")}</strong></div>
    </a>`;
  };
  return `<nav class="unlocks" aria-label="Where to next">
    ${posted?pick(posted,"New course"):""}
    ${progress.open.get(c.series)===c.level+1?pick(higher,(active[higher]?"Continue":"Start")+" level "+(c.level+1)):""}
    </nav>
    <div class="done-links"><a class="next-lesson" href="#courses">All courses ${icon("arrow")}</a>
    <a href="#finished">Finished courses</a></div>`;
}

function application(lesson:Lesson) {
  if (!lesson.numeric) return question("apply",lesson.apply);
  const {unit}=lesson.numeric;
  return `<form id="apply" class="challenge numeric">
    <p id="applyText">${lesson.apply[0]}</p>
    <div class="numeric-fields"><label><input id="answer" type="text" inputmode="decimal" autocomplete="off"
      aria-label="Answer in ${unit}" aria-describedby="applyText tolerance reason"> ${unit}</label>
      <button class="confirm">Check answer ${icon("arrow")}</button></div>
    <span id="tolerance">Within 1% · Use decimals or scientific notation</span>
  </form>`;
}

function question(id:"predict"|"apply",q:Lesson["predict"]) {
  return `<div class="challenge" id="${id}" role="group" aria-labelledby="${id}Text">
    <p tabindex="-1" id="${id}Text">${q[0]}</p>
    <div class="options">${q[1].map(a=>`<button type="button">${a}</button>`).join("")}</div></div>`;
}

type View={title:string;dispose?:()=>void;focus?:HTMLElement};
export function showCourses(root:HTMLElement,key:string,step:number,phase:number):View {
  progress.read();
  if (!progress.available(key) || !Number.isInteger(step) || step<1 || step>lessonCount) {
    catalog(root);
    return {title:"Courses"};
  }
  const course=describe(key),lessons=lessonsFor(key);
  const lesson=lessons[step-1],chapter=chapters[lesson.topic],id=key+"/"+step;
  const instrument=lesson.instrument??chapter;
  const phaseJump=lesson.topic==="moon" && [0,2,4,6].includes(phase);
  const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  progress.visit(key,step);
  const quiz=`<a href="#quizzes/${lesson.topic}">${chapter.title} quiz ${icon("arrow")}</a>`;
  root.innerHTML=`<div class="course-nav">
      <a href="#courses">Courses</a> <span aria-hidden="true">/</span> <span>${course.title} · ${course.label}</span>
      <details class="syllabus">
        <summary><span class="compact-level">Level ${course.level} · </span>Lesson ${step} of ${lessons.length}</summary>
        <nav aria-label="Course lessons">${lessons.map((l,i)=>{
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
    <p id="progressNote" role="status">${progress.note}</p>
    <footer class="lesson-end">
      <details class="theory">
        <summary>Worked problem &amp; sources</summary>
        <div class="derivation"><h3>${instrument.problem}</h3><p>${instrument.solution}</p>
          <div class="references">${instrument.sources.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener">${label} ${icon("arrowUpRight")}</a>`).join("")}</div>
        </div>
      </details>
      ${quiz}
    </footer>`;
  const lab=get("demonstration");
  const dispose=phaseJump?lunarLab(lab,phase):instrument.mount(lab);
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
      <h3 id="applyTitle">Apply it</h3>${application(lesson)}
      <p id="reason" role="status"></p>`;
    reveal(get("finding"));
    result.scrollIntoView({block:"start"});
    const attempts=new Set<number>();
    function tryAgain(value:number) {
      attempts.add(value);
      get("reason").textContent="Try again. "+(attempts.size===1?lesson.clue:lesson.reasoning);
      get("reason").scrollIntoView({block:"nearest"});
    }
    const target=lesson.numeric;
    if (target) {
      const input=get("answer") as HTMLInputElement;
      get("apply").onsubmit=event=>{
        event.preventDefault();
        const raw=input.value.trim().replace("−","-"),value=Number(raw);
        if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(value)) {
          get("reason").textContent="Enter a number without units or commas.";
        } else if (Math.abs(value-target.value)<=Math.abs(target.value)*.01) {
          finish();
          return;
        } else tryAgain(value);
        input.setAttribute("aria-invalid","true");
        input.focus();
        input.select();
      };
    } else {
      get("apply").querySelectorAll("button").forEach((button,i)=>{
        button.onclick=()=>{
          if (i===lesson.apply[2]) finish();
          else {
            button.classList.add("retry");
            tryAgain(i);
          }
        };
      });
    }

    function finish() {
      const posted=progress.complete(key,step);
      get("progressNote").textContent=progress.note;
      syllabus.querySelector('[data-complete="'+id+'"]')!.textContent="Done";
      const n=progress.count(key),full=n===lessonCount;
      // Find the next unfinished task even if the syllabus was used out of order.
      const remaining=lessons.map((_,i)=>(i+step)%lessonCount+1)
        .find(i=>!done.has(key+"/"+i))??1;
      const onward=full?unlocks(key,posted)
        :`<a class="next-lesson" href="#courses/${key}/${remaining}">Next lesson · ${lessons[remaining-1].title} ${icon("arrow")}</a>`;
      get("applyTitle").remove();
      get("apply").remove();
      get("reason").remove();
      result.insertAdjacentHTML("beforeend",`<div class="course-done">
        <h3 tabindex="-1" id="success">${full?"Course complete · "+course.label:"Lesson complete · "+n+" of "+lessonCount}</h3>
        <p>${lesson.apply[0]}</p><p><strong>${lesson.apply[1][lesson.apply[2]]}</strong> · ${lesson.reasoning}</p>
        ${onward}</div>`);
      fillCovers(result);
      reveal(get("success"));
      get("success").scrollIntoView({block:"center"});
    }
  };
  return {
    title:lesson.title+" · "+course.title+" · "+course.label,
    focus:phaseJump?lab.querySelector<HTMLElement>('.moonlab-stops button[aria-pressed="true"]')!:get("lessonTitle"),
    dispose,
  };
}
