import { learn } from "./learn";
import { setupArrivals } from "./arrivals";
import { events, setupEvents } from "./events";
import { setupAtlas } from "./atlas";
import { StormSound } from "./sound";
import { banner } from "./plates";
import data from "./hourly.json";
import { icon } from "./icons";
import { type Clock, dot, graph, mark, tally, sum } from "./charts";

type Region = keyof typeof data.series;
const regions = { both: "Both provinces", ON: "Ontario", QC: "Québec" };
const labels = { observed: "Observed", submitted: "Submitted" };
const colors = { observed: "var(--mint)", submitted: "var(--lilac)" };
const get = (id: string) => document.getElementById(id)!;
const text = (id: string, value: string | number) => { get(id).textContent = String(value); };
const slider = get("hour") as HTMLInputElement;
const last = data.series.both.observed.length - 1;
const hourMs = 3600000;
const dates = Array.from({length: last + 1}, (_, i) => new Date(Date.parse(data.start) + i * hourMs));
const day = (d: Date) => d.toLocaleDateString("en-US", {month: "short", day: "numeric", timeZone: "UTC"});
const time = (d: Date) => d.toISOString().slice(11,16);
const peak = (values: number[]) => values.indexOf(Math.max(...values));
const duration = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
let region: Region = "both";
let clock: Clock = "observed";
let hour = peak(data.series.both.observed);
let ceiling: number;
let peaks: number[];
let speed = 1;
let timer: number | undefined;

const sound = new StormSound();
let listening = false;
let played = "";
function mute() {
  listening=false;
  played="";
  sound.disable();
  get("listen").setAttribute("aria-pressed","false");
  get("listen").querySelector("span")!.textContent="Listen to the storm";
  text("listenHint","Hear each hour as you play or scrub.");
}
get("listen").onclick = async () => {
  if(listening) {mute();return;}
  listening=true;
  try {
    await sound.enable();
    if (!listening) return;
    get("listen").setAttribute("aria-pressed","true");
    get("listen").querySelector("span")!.textContent="Mute soundtrack";
    text("listenHint","Left · sightings     Right · arrivals     Bass · Ottawa");
    renderHour();
  } catch {
    mute();
    text("listenHint","Audio is unavailable in this browser.");
  }
};

function renderHour() {
  const date = dates[hour];
  const rows = data.series[region];
  const other = clock === "observed" ? "submitted" : "observed";
  const current = `${day(date)}, ${time(date)} UTC`;
  const status = `${current}. ${rows[clock][hour]} ${clock}, ${rows[other][hour]} ${other}.`;
  slider.value = String(hour);
  slider.setAttribute("aria-valuetext", status);
  document.documentElement.style.setProperty("--position", `${hour * 100 / last}%`);
  mark(get("graph"), hour, rows[clock][hour], ceiling, last);
  const comparison = ([clock, other] as Clock[]).map(key =>
    `<span>${dot(key)}${labels[key]}<b>${rows[key][hour]}</b></span>`).join("");
  get("graph").querySelector(".bubble")!.innerHTML = comparison;
  get("legend").innerHTML = comparison;
  get("stamp").innerHTML = `${day(date)}<span>·</span>${time(date)} <small>UTC</small>`;
  (get("back") as HTMLButtonElement).disabled = hour === 0;
  (get("next") as HTMLButtonElement).disabled = hour === last;
  const field = data.ottawaXRange[hour];
  mark(get("field"), hour, field, 1200, last);
  text("nT", field.toLocaleString("en-US", {minimumFractionDigits: 1}));
  text("magTime", current);
  // All verified receipts are at or after observation. Cumulative subtraction
  // therefore measures the outstanding reports without any individual matches.
  const seen = sum(rows.observed.slice(0, hour + 1));
  const filed = sum(rows.submitted.slice(0, hour + 1));
  const waiting = seen - filed;
  const future = sum(rows.observed) - seen;
  text("filed", filed);
  text("waiting", waiting);
  text("future", future);
  text("asOf", day(date) + ", " + time(date).slice(0, 2) + ":59 UTC");
  tally(get("symbols"), filed, waiting, future);
  const gap = `By the end of this hour, ${seen} of ${seen + future} sightings had begun. Aurorasaurus had received ${filed} of those reports, leaving ${waiting} still to come.`;
  text("gapDetail", current + " · " + gap);
  const beat = [region,clock,hour].join("/");
  if (listening && played !== beat) {
    sound.playHour(rows.observed[hour],rows.submitted[hour],field,clock,speed);
    played=beat;
  }
  if (timer === undefined) text("live", status + " " + gap + ` Ottawa range ${field} nanoteslas.`);
}

function renderDelay() {
  const s = data.series[region];
  const total = sum(s.observed);
  const within = sum(s.submitted);
  const entries = Object.entries(s.outside).filter(([stamp]) => stamp >= data.end);
  const late = sum(entries.map(([, n]) => n));
  text("total", total);
  text("after", late);
  text("median", duration(s.medianMinutes));
  text("regionName", regions[region]);
  text("reconciliation", `All ${total} sightings began during May 10–13 UTC. Aurorasaurus received ${within} of the reports during those four days and ${late} afterward.`);
  text("delayText", `${s.sameHour} arrived in the same UTC hour as the sighting began. Another ${within - s.sameHour} arrived in a later hour, through May 13. The median time from observation start to submission was ${duration(s.medianMinutes)} across all ${total} reports.`);
  get("lateRows").innerHTML = entries.map(([stamp, n]) => {
    const d = new Date(stamp);
    return `<tr><td>${day(d)}</td><td>${time(d)}</td><td>${n}</td></tr>`;
  }).join("");
  get("lateTotal").innerHTML = `<tr><th colspan="2">Total after May 13</th><td>${late}</td></tr>`;
}

function renderSelection() {
  const rows = data.series[region];
  const other = clock === "observed" ? "submitted" : "observed";
  document.body.dataset.mode = clock;
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-region], [data-clock]")) {
    const selected = button.dataset.region === region || button.dataset.clock === clock;
    button.setAttribute("aria-pressed", String(selected));
  }
  // The axis only depends on province. Switching clocks never rescales it.
  const max = Math.max(...rows.observed, ...rows.submitted);
  ceiling = max <= 8 ? 8 : Math.ceil(max / 10) * 10;
  graph(get("graph"), rows[clock], ceiling, ceiling === 8 ? 4 : ceiling / 10,
    colors[clock], rows[other], colors[other]);
  const best = peak(rows.observed);
  const top = Math.max(...rows.submitted);
  const ties = dates.filter((_, i) => rows.submitted[i] === top);
  const summary = `In the ${time(dates[best])} UTC hour on ${day(dates[best])}, ${rows.observed[best]} sightings began and ${rows.submitted[best]} ${rows.submitted[best] === 1 ? 'report arrived' : 'reports arrived'}. Submissions peaked at ${top} in the ${ties.map(time).join(" and ")} UTC ${ties.length > 1 ? 'hours' : 'hour'}.`;
  const receiptSummary = `Of ${sum(rows.observed)} sightings, ${sum(rows.submitted)} were reported during the four days and ${sum(Object.values(rows.outside))} afterward. The same sightings are grouped by when their reports arrived.`;
  peaks = clock === "observed" ? [best] : ties.map(date => dates.indexOf(date));
  get("peak").title = "Peak " + clock + " hours · " + peaks.map(i => day(dates[i]) + " " + time(dates[i])).join(", ") + " UTC";
  text("finding", regions[region] + " · " + summary);
  get("interpretation").innerHTML = `<strong>${clock === "observed" ? summary : receiptSummary}</strong> Voluntary reports depend on who was watching and able to report. They don’t measure aurora brightness.`;
  renderDelay();
  renderHour();
}

function playback(run: boolean) {
  window.clearInterval(timer);
  timer = undefined;
  if (run) {
    played="";
    if (hour === last) hour = 0;
    timer = window.setInterval(() => {
      hour++;
      if (hour === last) playback(false);
      else renderHour();
    }, 750 / speed);
  }
  get("play").innerHTML = icon(run ? "pause" : "play");
  const name = run ? "Pause replay" : "Play replay";
  get("play").title = name;
  get("play").setAttribute("aria-label", name);
  renderHour();
}

function seek(target: number) {
  hour = Math.max(0, Math.min(last, target));
  if (timer !== undefined) playback(false);
  else renderHour();
}

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-clock]")) {
  b.onclick = () => { clock = b.dataset.clock as Clock; renderSelection(); };
}
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-region]")) {
  b.onclick = () => { region = b.dataset.region as Region; renderSelection(); };
}
get("back").onclick = () => seek(hour - 1);
get("next").onclick = () => seek(hour + 1);
get("play").onclick = () => playback(timer === undefined);
get("peak").onclick = () => seek(peaks[(peaks.indexOf(hour) + 1) % peaks.length]);
get("speed").onclick = () => {
  speed = speed === 4 ? 1 : speed * 2;
  text("speed", speed + "×");
  get("speed").setAttribute("aria-label", `Playback speed ${speed}×. Change speed`);
  if (timer !== undefined) playback(true);
};
slider.max = String(last);
slider.oninput = () => seek(slider.valueAsNumber);

for (const element of [get("graph"), get("field")]) {
  const scrub = (e: PointerEvent) => {
    const rect = element.getBoundingClientRect();
    seek(Math.round((e.clientX - rect.left) / rect.width * last));
  };
  element.onpointerdown = (e) => {
    if (e.button !== 0) return;
    element.setPointerCapture(e.pointerId);
    scrub(e);
  };
  element.onpointermove = (e) => {
    if (element.hasPointerCapture(e.pointerId)) scrub(e);
  };
}
for (const axis of document.querySelectorAll(".axis")) {
  dates.forEach((date, i) => {
    if (i % 12 !== 0) return;
    const label = document.createElement("span");
    label.style.left = i * 100 / last + "%";
    label.textContent = i % 24 ? time(date) : day(date);
    axis.append(label);
  });
}
function show(id: string) {
  if (timer !== undefined) playback(false);
  const dialog = get(id) as HTMLDialogElement;
  dialog.showModal();
  dialog.scrollTop = 0;
}
get("methods").onclick = () => show("about");
const lateArrivals = setupArrivals(get("tail"));
for (const id of ["delayInfo","late"]) {
  get(id).onclick = () => {
    lateArrivals(region);
    show("arrivals");
    if (id === "late") {
      get("tail").scrollIntoView({block:"start"});
      get("tailPlay").focus({preventScroll:true});
    }
  };
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.onclick = e => {
    // A keyboard activation or programmatic click on a child can have (0,0).
    if (e.target !== dialog || !e.detail) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  };
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {mute(); if (timer !== undefined) playback(false);}
});
graph(get("field"), data.ottawaXRange, 1200, 3, "var(--blue)");
renderSelection();

const atlas = setupAtlas(events, () => dates[hour], show);
setupEvents(show, () => {
  mute();
  if (timer !== undefined) playback(false);
}, key => {
  atlas(key);
  if (document.getElementById("learning")!.hidden) banner();
}, learn);
