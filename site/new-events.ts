import type { SkyEvent } from "./events";

const imo = "https://www.imo.net/files/data/calendar/cal2027.pdf";
const almanac = "https://astropixels.com/almanac/almanac21/almanac2027gmt.html";

// Local observing windows. Bearings and separations are rounded from the same
// city-centre geometry as the atlas, one hour after each session starts.
export const newEvents: SkyEvent[] = [
  {
    key: "mars", title: "Mars at opposition", kind: "planet", art: 7,
    date: "Feb 19, 2027", start: "2027-02-19T20:00-05:00", end: "2027-02-19T22:00-05:00",
    intro: "Use the nearly full Moon to find two planets and compare their colours.",
    story: "Earth passes between Mars and the Sun. From here, Mars rises around sunset and stays up almost all night. The planet gets its rusty colour from iron minerals in its soil.",
    look: "Face east around 9 pm. Bright Jupiter hugs the Moon. Look about 12° down and left from the Moon for the warmer orange point of Mars.",
    gear: "Try this by eye. In the atlas, pick Mars and open Night path. Predict where it will be at midnight, then move the clock to check.",
    references: [["NAOJ · Opposition", "https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_en.cgi?lst=1&year=2027"],
      ["NASA · Mars", "https://science.nasa.gov/mars/facts/"], ["Sky Event Almanac", almanac]],
  },
  {
    key: "eta-aquariids", title: "Eta Aquariid meteor shower", kind: "meteor", art: 8,
    date: "May 6, 2027", start: "2027-05-06T03:30-04:00", end: "2027-05-06T05:00-04:00",
    intro: "Look for long trails from pieces of Halley’s comet before dawn.",
    story: "Earth crosses a trail of dust left by Halley’s comet. A grain entering the atmosphere at about 66 kilometres per second can leave a bright streak. The expected peak is near 5 am EDT, with almost no moonlight.",
    look: "Start early, before twilight washes out faint trails. The radiant stays low in the east from these cities, limiting the number you might see. A lucky observer could catch a long meteor skimming the horizon.",
    gear: "Leave the telescope packed. Face east and look up across a wide stretch of sky. Give your eyes about half an hour to adjust to the dark.",
    references: [["IMO · 2027 forecast", imo+"#page=7"],
      ["NASA · Halley’s trail", "https://science.nasa.gov/solar-system/meteors-meteorites/eta-aquarids/"]],
  },
  {
    key: "crescent", title: "A crescent beside Jupiter", kind: "moon", art: 9,
    date: "Jun 8, 2027", start: "2027-06-08T21:30-04:00", end: "2027-06-08T23:00-04:00",
    intro: "Find the faint outline of a whole Moon inside a bright crescent.",
    story: "About a quarter of the Moon’s visible face catches direct sunlight. You may see the rest of the disk glow softly too. That glow is earthshine, sunlight reflected by Earth onto the Moon.",
    look: "Face west as twilight fades. At about 10:30 pm, Jupiter shines roughly 5° above and to the left of the crescent. The two appear closer together the following morning, after they have set here.",
    gear: "Sketch the pair or save a field note. Return at the same time on June 9 and check which side of Jupiter the Moon is on. How much has the crescent filled out?",
    references: [["Sky Event Almanac", almanac], ["NASA · Earthshine", "https://science.nasa.gov/moon/moon-phases/"]],
  },
  {
    key: "ursids", title: "Ursid meteor shower", kind: "meteor", art: 10,
    date: "Dec 22, 2027", start: "2027-12-22T22:00-05:00", end: "2027-12-22T23:59-05:00",
    intro: "Trace winter meteors back to the bowl of the Little Dipper.",
    story: "These meteors come from debris shed by comet 8P/Tuttle. They enter our atmosphere on nearly parallel paths. Perspective makes their tracks appear to fan out from a single point called the radiant.",
    look: "The expected peak falls around 11 pm EST, while the Moon is below the horizon. The radiant sits about a third of the way up the northern sky. Expect quiet stretches between meteors.",
    gear: "Watch a wide patch of sky by eye. If you catch a streak, trace it backwards. Does it point towards the bowl of the Little Dipper? It could be an Ursid.",
    references: [["IMO · 2027 forecast", imo+"#page=20"],
      ["American Meteor Society · Tracing Ursids", "https://www.amsmeteors.org/2019/12/viewing-the-ursid-meteor-shower-in-2019/"]],
  },
];
