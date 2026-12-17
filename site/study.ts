import { icon } from "./icons";
import { deck, topics, type Question } from "./questions";

const storageKey="polarlichter.learn.v2";
const known=new Set(deck.map(q=>q.id));
const solved=new Set<string>();
let temporary=false;
function read() {
  const saved:unknown=JSON.parse(localStorage.getItem(storageKey)??"[]");
  if(!Array.isArray(saved)) throw new Error("Bad study record");
  for(const id of saved) if(known.has(id)) solved.add(id);
}
try {read();} catch {temporary=true;}

function remember(id:string) {
  solved.add(id);
  if (temporary) return;
  try {
    read();
    localStorage.setItem(storageKey, JSON.stringify([...solved]));
  } catch {temporary=true;}
}
function shuffled<T>(items:T[]) {
  const out=items.slice();
  for(let i=out.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
const ofTopic=(topic:string)=>deck.filter(q=>q.topic===topic);

export function quizzes(root:HTMLElement,key:string) {
  const topic=topics.find(t=>t.key===key);
  const mixed=key==="mixed";
  const get=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  if (!topic&&!mixed) {
    root.innerHTML=`
      <section class="quiz-start">
        <div><h2>Problem sets</h2>
          <p>Four problems per topic, with worked solutions.</p></div>
        <a class="lesson-action" href="#quizzes/mixed">Mixed set · ${topics.length*2} questions ${icon("arrow")}</a>
      </section>
      <div class="quiz-index">${topics.map(t=>{
        const n=ofTopic(t.key).filter(q=>solved.has(q.id)).length;
        return `<article>
          <div><h3>${t.name}</h3><a class="back-lesson" href="#learn/${t.key}">View model</a></div>
          <span class="quiz-dots" aria-label="${n} of 4 solved">${[0,1,2,3].map(i=>'<i class="'+(i<n?'done':'')+'"></i>').join("")} ${n} / 4</span>
          <a class="go-quiz" href="#quizzes/${t.key}" aria-label="Start ${t.name} quiz">${n===4?"Retake":"Start"} ${icon("arrow")}</a>
        </article>`;
      }).join("")}</div>
      <p class="diagram-note">${solved.size} of ${deck.length} questions answered correctly at least once. ${temporary?"Progress lasts only in this tab.":"Progress stays in this browser."}</p>
      <footer><p>Visual identification</p><a href="#atlas/patterns">Identify a constellation ${icon("arrow")}</a></footer>`;
    return;
  }

  const bundle=()=>mixed?shuffled(topics.flatMap(t=>shuffled(ofTopic(t.key)).slice(0,2))):shuffled(ofTopic(topic!.key));
  let round=bundle(),missed:Question[]=[],index=0;
  function begin(list:Question[]) {
    round=list;index=0;missed=[];question(true);
  }
  function result() {
    root.innerHTML=`<section class="quiz-result">
      <div class="overline">${topic?.name??"Mixed quiz"} · Results</div>
      <h2 tabindex="-1" id="quizScore">${round.length-missed.length} out of ${round.length} correct</h2>
      <p>${missed.length?"Review the explanations or try just the questions you missed.":"All solutions correct."}</p>
      <div class="results-actions">
      ${missed.length?'<button class="lesson-action" id="retryMissed">Retry missed questions</button>':""}
      <button id="newRound">${mixed?"New mixed quiz":"Take again"}</button>
      <a href="#quizzes">All quizzes ${icon("arrow")}</a></div>
      ${missed.map(q=>`<article><h3>${q.prompt}</h3><p><strong>${q.answer}.</strong> ${q.why}</p>
        <a href="#learn/${q.topic}">Review ${q.name.toLowerCase()} ${icon("arrow")}</a></article>`).join("")}
      </section>`;
    if(missed.length) get("retryMissed").onclick=()=>begin(missed);
    get("newRound").onclick=()=>begin(bundle());
    get("quizScore").focus();
  }
  function question(focus=false) {
    const q=round[index];
    const choices=shuffled(q.options);
    const [unit,value,uncertainty]=q.solution;
    const targets=uncertainty===undefined?[value]:[value,uncertainty];
    root.innerHTML=`<section class="study">
      <div class="study-left">
      <a href="#quizzes">All quizzes ${icon("arrow")}</a></div>
      <div class="study-main">
        <div class="overline">${q.name} &nbsp; / &nbsp; Question ${index+1} of ${round.length}</div>
        <h2 id="studyPrompt" tabindex="-1">${q.prompt}</h2>
        <form id="calculation" autocomplete="off" aria-labelledby="studyPrompt">
          <div class="response-line">
            ${targets.map((_,i)=>`${i?"±":""}
              <input aria-label="${i?"Standard uncertainty":"Answer"} in ${unit}" aria-describedby="precision calculationError"
                inputmode="decimal" maxlength="32" spellcheck="false">`).join("")}
            <span>${unit}</span>
            <button type="submit">Check answer</button>
          </div>
          <p id="calculationError" role="alert"></p>
          <div class="response-line">
            <span id="precision">Within 1% of the calculated value${uncertainty===undefined?"":"s"}</span>
            <button id="showChoices" type="button">Show choices</button>
          </div>
        </form>
        <div role="group" aria-labelledby="studyPrompt" id="answers" hidden>
        ${choices.map((answer,i)=>`<button><span aria-hidden="true">${"ABC"[i]}</span>${answer}</button>`).join("")}
        </div>
        <div id="feedback" role="status" tabindex="-1"></div>
        <button id="advance" hidden class="lesson-action">${index===round.length-1?"See results":"Next question"} ${icon("arrow")}</button>
      </div>
    </section>`;
    if(focus)get("studyPrompt").focus();
    const buttons=[...get("answers").querySelectorAll("button")];
    const form=get("calculation") as HTMLFormElement;
    const fields=[...form.querySelectorAll("input")];
    let answered=false;
    function grade(right:boolean,picked?:number) {
      if(answered)return;
      answered=true;
      if(right)remember(q.id);
      else missed.push(q);
      buttons.forEach((b,j)=>{
        b.setAttribute("aria-disabled","true");
        b.tabIndex=-1;
        if(choices[j]===q.answer)b.classList.add("right");
        else if(picked===j)b.classList.add("wrong");
      });
      const feedback=get("feedback");
      const answer=right?"Correct. "+(picked===undefined?q.answer+". ":""):"Answer — "+q.answer+". ";
      feedback.innerHTML="<strong>"+answer+"</strong>"+q.why;
      get("advance").hidden=false;
      if(picked===undefined){
        for(const field of fields)field.readOnly=true;
        form.querySelectorAll("button").forEach(b=>b.hidden=true);
        feedback.focus({preventScroll:true});
      }
      get("advance").scrollIntoView({block:"nearest"});
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if(answered || form.hidden)return;
      const error=get("calculationError");
      error.textContent="";
      const values=fields.map(field=>field.value.trim().replace("−","-"));
      const bad=values.findIndex(v=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v)||!Number.isFinite(Number(v)));
      fields.forEach((field,i)=>field.setAttribute("aria-invalid",String(i===bad)));
      if(bad>=0){
        error.textContent="Enter a number without units or commas. Use a point for decimals.";
        fields[bad].focus();
        return;
      }
      grade(targets.every((target,i)=>Math.abs(Number(values[i])-target)<=target*.01));
    };
    get("showChoices").onclick=()=>{
      form.hidden=true;
      get("answers").hidden=false;
      buttons[0].focus();
    };
    buttons.forEach((button,i)=>{
      button.onclick=()=>grade(choices[i]===q.answer,i);
    });
    get("advance").onclick=()=>{if(++index<round.length)question(true);else result();};
  }
  question();
}
