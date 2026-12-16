import { upcomingPhases, phaseDates } from "./lunar-lab";
import { newEvents } from "./new-events";
import { calendar } from "./calendar";
import { illustrate } from "./plates";
import { icon } from "./icons";

type Kind = "moon" | "meteor" | "planet";
export type SkyEvent = {
  key: string; title: string; kind: Kind; art: number;
  date: string; start: string; end: string;
  intro: string; story: string; look: string; gear: string;
  references: [string, string][];
};

const planets = "https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_en.cgi?lst=1&year=2027";
const meteors = "https://www.imo.net/meteor-shower-calendar-2027/";
const city = (name: string) => `https://www.timeanddate.com/eclipse/in/canada/${name}?iso=20270220`;

// These are suggested observing sessions in Eastern time, not predicted durations.
// The offsets also preserve local dates when the file is opened in another zone.
const original: SkyEvent[] = [
  {
    key: "transit", title: "Two moons cross Jupiter", kind: "planet", art: 6,
    date: "Dec 17, 2026", start: "2026-12-17T00:25-05:00", end: "2026-12-17T02:40-05:00",
    intro: "Watch Io catch up with Ganymede against the cloud bands of Jupiter.",
    story: "The race begins just after midnight on the night of December 16–17. Ganymede moves onto Jupiter’s face around 12:39 am EST. Io follows around 12:55 am, then draws level at about 1:25 am.",
    look: "Look east to southeast for Jupiter. A telescope can show the moons as tiny points, but the contrast drops as they move in front of the planet.",
    gear: "Try the simulated telescope below. Step an hour back and forward, then switch on Tracks to compare how fast the two moons move.",
    references: [["Astronomy · December sky", "https://www.astronomy.com/observing/sky-this-month-december-2026/"],
      ["NASA · Jupiter’s moons", "https://science.nasa.gov/jupiter/jupiter-moons/"]],
  },
  {
    key: "cold-moon", title: "Cold Supermoon", kind: "moon", art: 0,
    date: "Dec 23, 2026", start: "2026-12-23T19:30-05:00", end: "2026-12-23T21:00-05:00",
    intro: "The year’s last full Moon shines a little larger and brighter than usual.",
    story: "The Moon reaches full phase at 8:28 pm EST, close to the nearest part of its orbit around Earth. That timing makes December’s Cold Moon a supermoon. The change in its apparent size is subtle.",
    look: "Look east during the evening. For a different view, catch moonrise earlier in the northeast. A line of trees or a distant skyline can make the low Moon seem enormous.",
    gear: "Unaided eyes work well. Binoculars bring out the dark patches of ancient lava plains.",
    references: [["Toronto moon phases", "https://www.timeanddate.com/moon/phases/canada/toronto?year=2026"],
      ["December supermoon", "https://www.timeanddate.com/news/astronomy/moon-december-2026"]],
  },
  {
    key: "quadrantids", title: "Quadrantid meteor shower", kind: "meteor", art: 1,
    date: "Jan 3–4, 2027", start: "2027-01-03T22:00-05:00", end: "2027-01-04T01:00-05:00",
    intro: "A thin crescent Moon leaves the sky dark enough for winter fireballs.",
    story: "Earth crosses a narrow stream of debris linked to asteroid 2003 EH1. The strongest activity can last only a few hours. The International Meteor Organization places the expected peak late on January 3 in Eastern time.",
    look: "Find a dark spot with a broad view toward the northeast. The point the meteors appear to come from is low at first and climbs through the night. Try again before dawn if the evening is quiet.",
    gear: "Use your eyes and give them about 30 minutes away from bright screens. A telescope shows too little sky.",
    references: [["NASA · Quadrantids", "https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/"],
      ["IMO · 2027 calendar", "https://www.imo.net/files/data/calendar/cal2027.pdf"]],
  },
  {
    key: "jupiter", title: "Jupiter at opposition", kind: "planet", art: 2,
    date: "Feb 10, 2027", start: "2027-02-10T20:00-05:00", end: "2027-02-10T23:00-05:00",
    intro: "Look for Jupiter’s four largest moons, tiny points of light beside the planet.",
    story: "At 7:29 pm EST, Jupiter sits opposite the Sun in our sky. It rises around sunset and stays visible nearly all night. Its bright disk makes a useful landmark even from a city.",
    look: "Look for a bright, steady light in the east after dusk. Check again later as Jupiter climbs higher toward the south. Sketch the dots beside it and come back the next night to see which have moved.",
    gear: "Brace binoculars on a solid surface to pick out the moons. Some may be hidden behind Jupiter or lost in its glare. A small telescope can reveal cloud bands.",
    references: [["NAOJ · Planet dates", planets], ["NASA · Jupiter observing guide", "https://science.nasa.gov/wp-content/uploads/2023/09/juno-hires.pdf#page=22"]],
  },
  {
    key: "eclipse", title: "Penumbral lunar eclipse", kind: "moon", art: 3,
    date: "Feb 20, 2027", start: "2027-02-20T18:00-05:00", end: "2027-02-20T20:13-05:00",
    intro: "Earth’s outer shadow softly dims the Moon as it rises over the horizon.",
    story: "The eclipse is underway at moonrise. The deepest shading comes at 6:12 pm EST and fades by 8:13 pm. The Moon passes only through Earth’s outer shadow, so the disk stays round and the change in light can be hard to see.",
    look: "Choose an unobstructed eastern horizon. Moonrise is about 5:23 pm in Montréal, 5:33 pm in Ottawa and 5:51 pm in Toronto. At maximum the Moon will still be very low, especially in Toronto.",
    gear: "Try taking two photos at the same exposure, one near maximum and another after the shadow has cleared. Compare the shading across the disk.",
    references: [["Toronto", city("toronto")], ["Ottawa", city("ottawa")], ["Montréal", city("montreal")]],
  },
  {
    key: "perseids", title: "Perseid meteor shower", kind: "meteor", art: 4,
    date: "Aug 12–13, 2027", start: "2027-08-13T02:00-04:00", end: "2027-08-13T04:00-04:00",
    intro: "Catch fast summer meteors from the dust trail of comet Swift–Tuttle.",
    story: "Each August, Earth sweeps through debris left by the comet. Some of the larger grains produce brilliant fireballs. A bright waxing Moon will wash out many fainter streaks this year.",
    look: "On the night of August 12, aim for the early hours of August 13. Find a wide, dark sky away from town lights, with the Moon out of your direct view. Watch overhead and toward the northeast.",
    gear: "Bring a blanket or reclining chair. A wide field of view helps you catch streaks far from Perseus.",
    references: [["NASA · Shower dates", "https://science.nasa.gov/solar-system/meteors-meteorites/meteor-showers/"],
      ["IMO · Moonlight", meteors]],
  },
  {
    key: "saturn", title: "Saturn at opposition", kind: "planet", art: 5,
    date: "Oct 17, 2027", start: "2027-10-17T21:00-04:00", end: "2027-10-17T23:30-04:00",
    intro: "See the rings opening back into view after their nearly edge-on turn in 2025.",
    story: "Saturn reaches opposition at 8:36 pm EDT. With Earth between Saturn and the Sun, the planet is visible for most of the night. Its rings are made mostly of ice and look like a narrow ellipse from Earth this year.",
    look: "Start in the east after sunset and follow the pale golden point as it climbs. A higher view near midnight can give a steadier image. Cloudy that night? Try another clear evening in the surrounding weeks.",
    gear: "You can spot the planet by eye. A small telescope at about 50× can separate the rings from the disk in steady air.",
    references: [["NAOJ · Planet dates", planets], ["The Old Farmer’s Almanac · Rings", "https://www.almanac.com/saturn-opposition"]],
  },
];

export const events = [...original,...newEvents].sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));

const byId = (id: string) => document.getElementById(id)!;
const dateKey = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Toronto" });
const time = new Intl.DateTimeFormat("en-US", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" });
const session = (e: SkyEvent) => {
  const startDate = new Date(e.start).toLocaleDateString("en-US", {
    timeZone: "America/Toronto", month: "short", day: "numeric",
  });
  const zone = e.start.endsWith("-04:00") ? "EDT" : "EST";
  const from = (iso: string) => time.format(new Date(iso)).toLowerCase();
  return `${startDate} · ${from(e.start)} – ${from(e.end)} ${zone}`;
};
const art = (e: SkyEvent) => `<canvas width="540" height="320" class="event-art" data-plate="${e.art}" aria-hidden="true"></canvas>`;
function details(e: SkyEvent, past: boolean) {
  byId("eventName").textContent = e.title;
  byId("eventBody").innerHTML = `${art(e)}
    <div class="event-text">
      <div class="when">${icon("calendar")}${e.date}</div>
      <p>${e.story}</p>
      <h3>Suggested viewing time</h3>
      <p class="window">${session(e)}</p>
      <p>${e.look}</p>
      <h3>Viewing tip</h3>
      <p>${e.gear}</p>
      <div class="event-actions"><a class="atlas-link" href="#atlas/${e.key}">${icon("orbit")} ${e.key==="transit"?"Replay the transit":"Find in star atlas"}</a>
      ${past ? "" : `<a class="save" download="${e.key}.ics" href="${calendar(e)}">${icon("download")}Save viewing time (.ics)</a>`}
      </div><p><a class="event-learn" href="#learn/${e.kind==="moon"?"moon":e.kind==="meteor"?"meteors":"planets"}">Learn about ${e.kind==="moon"?"Moon phases":e.kind==="meteor"?"meteor showers":"the planets"} ${icon("arrow")}</a></p>
      <div class="sources">Sources ${e.references.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name} ${icon("arrowUpRight")}</a>`).join("")}</div>
    </div>`;
  illustrate(byId("eventBody"));
  byId("eventBody").querySelector<HTMLAnchorElement>(".event-learn")!.onclick=()=>{
    (byId("event") as HTMLDialogElement).close();
  };
}

export function setupEvents(show: (id: string) => void, pause: () => void, atlas:(key:string|null)=>void, learn:(route:string|null)=>void) {
  let kind: Kind | "all" = "all";
  const schedule = byId("schedule");
  const filters = document.querySelectorAll<HTMLButtonElement>("[data-kind]");
  const inGuide = () => location.hash === "#events";

  function render() {
    const now = new Date();
    rendered = state(now);
    byId("nextPhases").hidden=kind==="planet" || kind==="meteor";
    phaseDates(byId("nextPhases").querySelector<HTMLElement>(".phase-list")!);
    const selected = events.filter(e => kind === "all" || kind === e.kind);
    const past = (e: SkyEvent) => Date.parse(e.end) <= now.getTime();
    const upcoming = selected.filter(e => !past(e));
    const archive = selected.filter(past);
    const card = (e: SkyEvent) => {
      const days = (Date.parse(e.start.slice(0,10)) - Date.parse(dateKey.format(now))) / 86400000;
      const next = Date.parse(e.start) <= now.getTime() ? "Viewing time now"
        : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
      return `<button type="button" class="sky-card" data-event="${e.key}" aria-haspopup="dialog">
        <span class="plate-date"><span>${e.date.split(" ")[0]}</span><b>${e.date.split(" ")[1].replace(",","")}</b><span>${e.date.slice(-4)}</span></span>
        ${art(e)}
        ${upcoming[0] === e ? `<span class="up-next">${next}</span>` : ""}
        <span class="event-copy">
          <span class="when"><span class="kind">${e.kind==="planet"?"Planet":e.kind==="meteor"?"Meteor shower":"Moon"} &nbsp; / &nbsp;</span> ${session(e)}</span>
          <strong>${e.title}</strong>
          <span class="teaser">${e.intro}</span>
        </span><span class="more">Viewing guide ${icon("arrow")}</span>
      </button>`;
    };
    const cards = (items: SkyEvent[]) => `<div class="event-grid">${items.map(card).join("")}</div>`;
    schedule.innerHTML = (upcoming.length ? cards(upcoming) : '<p class="empty">No upcoming dates remain in this selection.</p>')
      + (archive.length ? `<details class="past" ${upcoming.length ? "" : "open"}><summary>Past events (${archive.length})</summary>${cards(archive)}</details>` : "");
    illustrate(schedule);
    for (const b of filters) b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
    byId("countEvents").textContent = `${upcoming.length} upcoming, ${archive.length} past.`;
  }

  for (const button of filters) button.onclick = () => {
    kind = button.dataset.kind as typeof kind;
    render();
  };
  schedule.onclick = ev => {
    const key = (ev.target as Element).closest<HTMLElement>("[data-event]")?.dataset.event;
    const e = events.find(event => event.key === key);
    if (e) {
      details(e, Date.parse(e.end) <= Date.now());
      show("event");
    }
  };

  function nextNight() {
    const upcoming=events.find(e=>Date.parse(e.end)>Date.now());
    const teaser=byId("nextNight");
    if (!upcoming) {
      const first=upcomingPhases(new Date())[0];
      const when=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Toronto",dateStyle:"medium"}).format(first.time);
      teaser.removeAttribute("aria-haspopup");
      teaser.innerHTML=icon("moon")+'<span><small>Next phase · '+when+'</small><b>'+first.name+'</b></span>'+icon("arrow");
      teaser.onclick=()=>{location.hash="#learn/moon/"+first.step;};
      return;
    }
    teaser.setAttribute("aria-haspopup","dialog");
    teaser.innerHTML=art(upcoming)+'<span><small>'+ (Date.parse(upcoming.start)<=Date.now()?"Viewing now":"Up next")+
      ' · '+upcoming.date+'</small><b>'+upcoming.title+'</b></span>'+icon("arrow");
    illustrate(teaser);
    teaser.onclick=()=>{
      details(upcoming,Date.parse(upcoming.end)<=Date.now());
      show("event");
    };
  }

  function route() {
    const guide = inGuide();
    const map = location.hash.split("/")[0] === "#atlas";
    const hash=location.hash.slice(1)||"learn";
    const section=hash.split("/")[0];
    const reading=section==="learn" || section==="quizzes";
    const routeName = reading ? section : guide ? "events" : map ? "atlas" : "replay";
    pause();
    document.querySelector<HTMLDialogElement>("dialog[open]")?.close();
    document.body.classList.toggle("show-events", guide);
    document.body.classList.toggle("show-atlas", map);
    byId("atlas").hidden = !map;
    document.body.classList.toggle("show-learn",reading);
    byId("history").hidden = reading || guide || map;
    byId("learning").hidden = !reading;
    byId("guide").hidden = !guide;
    const title = byId("title");
    title.innerHTML = guide ? "Sky <em>events</em>" : map ? "Star <em>atlas</em>" : "Aurora <em>replay</em>";
    document.title = "Polarlichter · " + title.textContent;
    for (const link of document.querySelectorAll<HTMLAnchorElement>(".pages a")) {
      if (link.hash === "#"+routeName) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (guide) render();
    atlas(map ? hash.split("/").slice(1).join("/") : null);
    learn(reading?hash:null);
    if (reading) nextNight();
    window.scrollTo(0, 0);
    if (location.hash) (reading?byId("learnTitle"):title).focus({preventScroll:true});
    if (/^learn[/]moon[/][0246]$/.test(hash)) {
      const selected=document.querySelector<HTMLElement>(".moonlab-stops button[aria-pressed=true]");
      selected?.focus({preventScroll:true});
      byId("demonstration").scrollIntoView({block:"start"});
    }
    if (hash==="atlas/patterns" || hash==="atlas/light") {
      const focus=byId(hash==="atlas/patterns"?"skyQuiz":"lightYear");
      focus.tabIndex=hash==="atlas/patterns"?-1:0;
      focus.focus({preventScroll:true});
      focus.scrollIntoView({block:"center"});
    }
  }
  // Keep countdowns and the archive current if the tab stays open overnight.
  let rendered = "";
  function state(now: Date) {
    const phase = events.map(e => now.getTime() >= Date.parse(e.end) ? 2 : now.getTime() >= Date.parse(e.start) ? 1 : 0);
    return dateKey.format(now) + phase.join("");
  }
  function refresh() {
    if (document.hidden || document.querySelector("dialog[open]")) return;
    if (inGuide() && state(new Date())!==rendered) render();
    if (!byId("learning").hidden) nextNight();
    for(const list of document.querySelectorAll<HTMLElement>(".phase-list")) phaseDates(list);
  }
  window.setInterval(refresh, 60000);
  // A phase link may already be in the address bar after a manual scrub.
  document.addEventListener("click",event=>{
    if (!(event.target instanceof Element)) return;
    const link=event.target.closest<HTMLAnchorElement>("a.phase-date");
    if (link && link.hash===location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      route();
    }
  });
  window.addEventListener("hashchange", route);
  document.addEventListener("visibilitychange", refresh);
  byId("event").addEventListener("close", refresh);
  route();
}
