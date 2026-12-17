import { courses, type Lesson } from "./curriculum";
import { splitId } from "./progress";
import { advanced } from "./advanced";
import { exoplanets } from "./exoplanets";
import { doppler } from "./doppler";
import { distances, waves } from "./observatory";

const tracks:Record<string,{title:string;intro:string;build:(level:number,seed:number)=>Lesson[]}>={
  exoplanets:{title:"Finding exoplanets",intro:"Reconstruct a planet’s size and path from a dip in starlight.",build:exoplanets},
  doppler:{title:"Doppler spectroscopy",intro:"Measure how fast a star is moving from the drift of hydrogen lines.",build:doppler},
  distance:{title:"The cosmic distance ladder",intro:"Use Earth’s orbit as a ruler, then calibrate a standard candle.",build:distances},
  waves:{title:"Gravitational waves",intro:"Reconstruct a binary system from the rising pitch of its last orbits.",build:waves},
};
const deeper:Record<string,string>={
  gravity:"Test relativistic limits and measure the capture boundary.",
  stars:"Infer luminosities, radii and the fate of stellar cores.",
  orbits:"Solve inverse problems using ring geometry and lunar phase.",
  sky:"Estimate uncertainty and model competing emission rates.",
  exoplanets:"Infer hidden parameters from diluted and grazing transits.",
  doppler:"Recover velocities and quantify relativistic corrections.",
  distance:"Propagate parallax errors and correct a distance for extinction.",
  waves:"Infer a chirp mass and measure how it changes an inspiral.",
};

// Mixed courses use an authored observing question and four related
// experiments. Their numbers are reproducible from the case and level.
type Case={title:string;intro:string;steps:[string,number][]};
const cases:Case[]=[
  {title:"A star in motion",intro:"Fit a distance, compare stellar fluxes and recover radial velocity.",
    steps:[["distance",0],["stars",0],["doppler",0],["doppler",2]]},
  {title:"The size of another world",intro:"Link stellar radius, transit depth and light from a companion.",
    steps:[["stars",2],["exoplanets",0],["exoplanets",1],["exoplanets",2]]},
  {title:"Compact binaries",intro:"Connect the death of a massive star to the waves from a binary.",
    steps:[["stars",3],["gravity",2],["waves",0],["waves",2]]},
  {title:"Measuring a moving clock",intro:"Connect mirror timing, wavelength shifts and the high-speed limit.",
    steps:[["gravity",0],["doppler",1],["gravity",1],["doppler",3]]},
  {title:"Signals through the atmosphere",intro:"Measure a radiant, test oxygen emission and account for dimming.",
    steps:[["sky",1],["sky",2],["sky",3],["distance",3]]},
  {title:"Geometry of a crossing",intro:"Investigate how viewing angles change a disk, a transit and a phase.",
    steps:[["orbits",0],["exoplanets",1],["exoplanets",3],["orbits",2]]},
];

export function describe(key:string) {
  const {series,level}=splitId(key);
  const number=series.startsWith("case")?Number(series.slice(4)):0;
  const study=number?cases[(number-1)%cases.length]:undefined;
  const subject=study??courses.find(c=>c.key===series)??tracks[series];
  return {
    key,series,level,number,study,art:study?.steps[0][0]??series,
    title:subject.title,
    intro:level>1 && !study?deeper[series]:subject.intro,
    label:(number?"Case "+number+" · ":"")+"Level "+level,
  };
}

function build(series:string,level:number,seed:number) {
  if (tracks[series]) return tracks[series].build(level,seed);
  if (level>1) return advanced(series,level,seed);
  return courses.find(c=>c.key===series)!.lessons;
}
export function lessonsFor(key:string):Lesson[] {
  const {series,level,study,number}=describe(key);
  if (!study) return build(series,level,0);
  return study.steps.map(([topic,index],i)=>build(topic,level+1,number*37+i*11)[index]);
}
