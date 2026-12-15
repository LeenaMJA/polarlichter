import { sum, tally } from "./charts";
import data from "./hourly.json";
import { icon } from "./icons";

type Region = keyof typeof data.series;
type Step = { hour: number; received: number; added: number };
const HOUR = 3_600_000;
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Each step is a complete UTC bucket, starting with the last hour of the replay.
// Preserve the gaps in the captions while skipping empty buckets in playback.
function timeline(region: Region) {
  const series = data.series[region];
  let received = sum(series.submitted);
  const steps: Step[] = [{ hour: Date.parse(data.end) - HOUR, received, added: 0 }];
  const arrivals = Object.entries(series.outside).sort(([a], [b]) => a.localeCompare(b));
  for (const [stamp, added] of arrivals) {
    if (stamp < data.end || !added) continue;
    received += added;
    steps.push({ hour: Date.parse(stamp), received, added });
  }
  return steps;
}

function elapsed(hours: number) {
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return [days && days + "d", rest && rest + "h"].filter(Boolean).join(" ");
}

export function setupArrivals(root: HTMLElement) {
  root.innerHTML = `
    <h3>Until the last report</h3>
    <div class="tail-summary">
      <div>
        <div class="tail-ratio"><span id="tailCount"></span> / <span id="tailTotal"></span> received</div>
        <div id="tailRest"></div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 300 75"><g id="tailMarks"></g></svg>
    </div>
    <div class="tail-controls">
      <button type="button" class="bare" id="tailPrev" aria-label="Previous arrival step">${icon("prev")}</button>
      <button type="button" class="play" id="tailPlay" aria-label="Play late arrivals">${icon("play")}</button>
      <button type="button" class="bare" id="tailNext" aria-label="Next arrival step">${icon("next")}</button>
      <input type="range" id="tailStep" min="0" value="0" step="1" aria-label="Late arrivals, skipping empty hours">
    </div>
    <div class="tail-labels"><span id="tailStamp"></span><span id="tailJump"></span></div>
    <span class="sr" role="status" id="tailStatus"></span>`;
  const dialog = root.closest("dialog")!;
  const get = (id: string) => document.getElementById(id)!;
  const play = get("tailPlay");
  const prev = get("tailPrev") as HTMLButtonElement;
  const next = get("tailNext") as HTMLButtonElement;
  const range = get("tailStep") as HTMLInputElement;
  let timer: number | undefined;
  let steps: Step[];
  let total: number;

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    play.innerHTML = icon("play");
    play.setAttribute("aria-label", "Play late arrivals");
    get("tailStatus").textContent = range.getAttribute("aria-valuetext");
  }

  function render(i: number, playing = false) {
    const { hour, received, added } = steps[i];
    const remaining = total - received;
    const date = new Date(hour);
    const stamp = `Through ${day.format(date)}, ${date.toISOString().slice(11, 13)}:59 UTC`;
    const jump = i ? `+${added} this hour · ${elapsed((hour - steps[i - 1].hour) / HOUR)} later`
                   : "Playback skips empty hours";
    get("tailStamp").textContent = stamp;
    get("tailCount").textContent = String(received);
    get("tailRest").textContent = remaining ? `${remaining} still to come` : "All reports in";
    get("tailJump").textContent = jump;
    range.valueAsNumber = i;
    range.setAttribute("aria-valuetext", `${stamp}, ${received} of ${total} received. ${jump}.`);
    prev.disabled = i === 0;
    next.disabled = i === steps.length - 1;

    const marks = get("tailMarks");
    tally(marks, received, remaining, 0);
    for (let n = received - added; n < received; n++) marks.children[n].classList.add("tail-new");
    dialog.querySelector("#lateRows [aria-current]")?.removeAttribute("aria-current");
    if (i > 0) dialog.querySelector(`#lateRows tr:nth-child(${i})`)?.setAttribute("aria-current", "step");
    if (next.disabled || !playing) stop();
  }

  range.oninput = () => render(range.valueAsNumber);
  prev.onclick = () => render(range.valueAsNumber - 1);
  next.onclick = () => render(range.valueAsNumber + 1);
  play.onclick = () => {
    if (timer !== undefined) return stop();
    if (next.disabled) render(0);
    play.innerHTML = icon("pause");
    play.setAttribute("aria-label", "Pause late arrivals");
    timer = window.setInterval(() => render(range.valueAsNumber + 1, true), 900);
  };
  dialog.addEventListener("close", stop);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });

  return (region: Region) => {
    steps = timeline(region);
    total = sum(data.series[region].observed);
    get("tailTotal").textContent = String(total);
    range.max = String(steps.length - 1);
    root.hidden = steps.length === 1;
    render(0);
  };
}
