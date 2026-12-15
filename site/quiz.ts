import { patterns } from "./patterns";
import { direction, type City, type Sky, type Target } from "./sky";
import { icon } from "./icons";

type Pattern = typeof patterns[number];
const get = (id:string) => document.getElementById(id)!;
function mix<T>(values:T[]) {
  const deck = values.slice();
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

// Use exactly the same projection and orientation as the overhead chart.
function sketch(p:Pattern, stars:Map<number,Target>) {
  const ids=[...new Set(p.paths.flat())];
  const dots=ids.map(id=>stars.get(id)!);
  const xx=dots.map(s=>s.x), yy=dots.map(s=>s.y);
  const w=Math.max(...xx)-Math.min(...xx);
  const h=Math.max(...yy)-Math.min(...yy);
  const scale=Math.min(233/w,151/h);
  const xy=(id:number)=>{
    const s=stars.get(id)!;
    return [150+(s.x-Math.min(...xx)-w/2)*scale,100+(s.y-Math.min(...yy)-h/2)*scale];
  };
  const paths=p.paths.map(path=>`<polyline points="${path.map(id=>xy(id).join(",")).join(" ")}"/>`).join("");
  const marks=ids.map(id=>{
    const s=stars.get(id)!;
    const [x,y]=xy(id);
    const r=6-s.mag*.72;
    return `<g transform="translate(${x},${y})"><path d="M0 -${r*2}V${r*2}M-${r*2} 0H${r*2}"/><circle r="${r}"/></g>`;
  }).join("");
  get("quizArt").innerHTML=`<svg role="img" aria-label="A sketch of ${dots.length} stars in the same orientation as the atlas" viewBox="0 0 300 200">
    <g fill="none" stroke="currentColor" stroke-width="1.2">${paths}</g>
    <g fill="var(--rust)" stroke="var(--rust)" stroke-width="1.1">${marks}</g></svg>`;
  return dots.sort((a,b)=>a.mag-b.mag)[0];
}

export function setupQuiz(root:HTMLElement, locate:(star:Target,pattern:string)=>void) {
  root.innerHTML=`
    <div id="quizArt"></div>
    <div class="quiz-intro">
      <span id="quizRound"></span><h2>Name the pattern</h2>
      <p id="quizClue" role="status"></p>
      <button id="quizHint">${icon("eye")} Reveal a clue</button>
      <button id="quizLocate" hidden>${icon("map")} Locate on map</button>
    </div>
    <div id="quizAnswers" role="group" aria-label="Choose the star pattern"></div>`;
  const answers=get("quizAnswers");
  let sky:Sky, city:City, deck:Pattern[], stars:Map<number,Target>;
  let index=0, score=0;
  function round() {
    const pattern=deck[index];
    const bright=sketch(pattern,stars);
    const hint=get("quizHint"), find=get("quizLocate"), text=get("quizClue");
    const stamp = ()=>{get("quizRound").textContent=`Round ${index+1} of ${deck.length} · ${score} correct`;};
    stamp();
    text.textContent="All its stars are above the horizon in "+city+" at this atlas time.";
    hint.hidden=false;
    find.hidden=true;
    hint.onclick=()=>{
      text.textContent=`Its brightest star is ${bright.name}, ${Math.round(bright.alt)}° above the horizon toward ${direction(bright.az)}.`;
      hint.hidden=true;
    };
    find.onclick=()=>locate(bright,pattern.name);
    const others=mix(patterns.filter(p=>p!==pattern)).slice(0,2);
    answers.replaceChildren();
    for(const choice of mix([pattern,...others])) {
      const b=document.createElement("button");
      b.textContent=choice.name;
      b.onclick=()=>{
        const right=choice===pattern;
        if(right) score++;
        stamp();
        const last=index===deck.length-1;
        text.textContent=(right?"Correct. ":"You chose "+choice.name+". ")+"This is "+pattern.name+". "+
          (last?`You scored ${score} of ${deck.length}.`:"Its brightest star is "+bright.name+".");
        hint.hidden=true;
        find.hidden=false;
        const next=document.createElement("button");
        next.id="quizNext";
        next.innerHTML=(last?"Play again":"Next pattern")+icon("arrow");
        next.onclick=()=>{
          if(last) start();
          else { index++;round(); }
          answers.querySelector("button")!.focus({preventScroll:true});
        };
        answers.replaceChildren(next);
        next.focus({preventScroll:true});
      };
      answers.append(b);
    }
  }
  function start() {
    index=0;
    score=0;
    stars=new Map(sky.points.filter(p=>p.type==="star" && p.alt>=0).map(p=>[Number(p.id),p]));
    deck=mix(patterns.filter(p=>p.paths.every(path=>path.every(id=>stars.has(id))))).slice(0,5);
    root.hidden=!deck.length;
    if(deck.length)round();
  }
  return (chart:Sky,place:City)=>{
    if(chart===sky && place===city) return;
    sky=chart;
    city=place;
    start();
  };
}
