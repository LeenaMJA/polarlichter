import { setupEvents } from "./events";
import { quizzes } from "./study";
import { showCourses, showFinished } from "./courses";

const get = (id:string) => document.getElementById(id)!;
const intro = document.querySelector<HTMLElement>(".intro")!;
const root = get("lesson");
const events = setupEvents(id => {
  const dialog = get(id) as HTMLDialogElement;
  dialog.showModal();
  dialog.scrollTop = 0;
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.onclick = e => {
    // Only a pointer click outside the panel counts as a backdrop click.
    if (e.target !== dialog || !e.detail) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
}

let dispose: (() => void) | undefined;
function render() {
  const [tab,key="",step,phase] = location.hash.slice(1).split("/");
  if (!["courses","finished","events","quizzes"].includes(tab)) {
    location.replace("#courses");
    return;
  }
  for (const dialog of [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].reverse()) dialog.close();
  dispose?.();
  dispose = undefined;
  root.replaceChildren();
  const schedule = tab === "events";
  intro.hidden = get("guide").hidden = !schedule;
  get("learning").hidden = schedule;
  const title = get(schedule ? "title" : "learnTitle");
  for (const link of document.querySelectorAll<HTMLAnchorElement>(".pages a")) {
    if (link.hash === "#"+tab) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
  let focus:HTMLElement = title;
  if (schedule) events();
  else if (tab === "finished") {
    title.textContent = "Finished courses";
    showFinished(root);
  } else if (tab === "quizzes") {
    title.textContent = "Quizzes";
    quizzes(root,key);
    focus = root.querySelector<HTMLElement>("#studyPrompt") ?? title;
  } else {
    const view = showCourses(root,key,Number(step),Number(phase));
    title.textContent = view.title;
    dispose = view.dispose;
    focus = view.focus ?? title;
  }
  document.title = title.textContent+" · Polarlichter";
  window.scrollTo(0,0);
  focus.focus({preventScroll:true});
  if (focus.matches(".moonlab-stops button")) focus.scrollIntoView({block:"nearest"});
}

document.addEventListener("click",e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>("a.phase-date");
  if (link?.hash === location.hash && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    render();
  }
});
window.addEventListener("hashchange",render);
render();
