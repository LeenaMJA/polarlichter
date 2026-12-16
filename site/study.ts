import { icon } from "./icons";
import { illustrate } from "./plates";
import { deck, topics, type Question } from "./questions";

const storageKey="polarlichter.learn.v1";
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
        <div><h2>Test your sky knowledge</h2>
          <p>Pick a topic or try two questions from each. Every answer comes with an explanation.</p></div>
        <a class="lesson-action" href="#quizzes/mixed">Start a mixed quiz ${icon("arrow")}</a>
      </section>
      <div class="quiz-index">${topics.map(t=>{
        const n=ofTopic(t.key).filter(q=>solved.has(q.id)).length;
        return `<article><canvas width="540" height="320" data-plate="${t.art}" aria-hidden="true"></canvas>
          <div><h3>${t.name}</h3><a class="back-lesson" href="#learn/${t.key}">Review lesson</a></div>
          <span class="quiz-dots" aria-label="${n} of 4 solved">${[0,1,2,3].map(i=>'<i class="'+(i<n?'done':'')+'"></i>').join("")} ${n} / 4</span>
          <a class="go-quiz" href="#quizzes/${t.key}" aria-label="Start ${t.name} quiz">${n===4?"Retake":"Start"} ${icon("arrow")}</a>
        </article>`;
      }).join("")}</div>
      <p class="diagram-note">${solved.size} of ${deck.length} questions answered correctly at least once. ${temporary?"Progress lasts only in this tab.":"Progress stays in this browser."}</p>
      <footer><p>Ready to recognise constellations?</p><a href="#atlas/patterns">Play Name the pattern ${icon("arrow")}</a></footer>`;
    illustrate(root);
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
      <p>${missed.length?"Review the explanations or try just the questions you missed.":"You got every question in this round. Try another topic or head outside with the atlas."}</p>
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
    const art=topics.find(t=>t.key===q.topic)!.art;
    const choices=shuffled(q.options);
    root.innerHTML=`<section class="study">
      <div class="study-left"><canvas data-plate="${art}" width="540" height="320" aria-hidden="true"></canvas>
      <a href="#quizzes">All quizzes ${icon("arrow")}</a></div>
      <div class="study-main">
        <div class="overline">${q.name} &nbsp; / &nbsp; Question ${index+1} of ${round.length}</div>
        <h2 id="studyPrompt" tabindex="-1">${q.prompt}</h2>
        <div role="group" aria-labelledby="studyPrompt" id="answers">
        ${choices.map((answer,i)=>`<button><span aria-hidden="true">${"ABC"[i]}</span>${answer}</button>`).join("")}
        </div>
        <div id="feedback" role="status"></div>
        <button id="advance" hidden class="lesson-action">${index===round.length-1?"See results":"Next question"} ${icon("arrow")}</button>
      </div>
    </section>`;
    illustrate(root);
    if(focus)get("studyPrompt").focus();
    const buttons=[...get("answers").querySelectorAll("button")];
    let answered=false;
    buttons.forEach((button,i)=>{
      button.onclick=()=>{
        if(answered)return;
        answered=true;
        const right=choices[i]===q.answer;
        if(right)remember(q.id);
        else missed.push(q);
        buttons.forEach((b,j)=>{
          b.setAttribute("aria-disabled","true");
          b.tabIndex=-1;
          if(choices[j]===q.answer)b.classList.add("right");
          else if(i===j)b.classList.add("wrong");
        });
        get("feedback").innerHTML="<strong>"+(right?"Correct. ":"Answer — "+q.answer+". ")+"</strong>"+q.why;
        get("advance").hidden=false;
        get("advance").scrollIntoView({block:"nearest"});
      };
    });
    get("advance").onclick=()=>{if(++index<round.length)question(true);else result();};
  }
  question();
}
