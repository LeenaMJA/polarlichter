import {
  AstroTime, Body, Equator, Horizon, MoonPhase, Observer, RotateVector, Rotation_EQJ_HOR,
  Rotation_GAL_EQJ, Spherical, VectorFromSphere, type Vector,
} from "astronomy-engine";
import rows from "./stars.json";
import { patterns } from "./patterns";

// Approximate city centres (GeoNames). Independent of the sighting data.
export const observers = {
  Toronto: new Observer(43.653, -79.384, 0),
  Ottawa: new Observer(45.411, -75.698, 0),
  Montréal: new Observer(45.509, -73.588, 0),
};
export type City = keyof typeof observers;
export type Target = {
  id:string; name:string; mag:number; color:string; distance:number|null;
  x:number; y:number; alt:number; az:number; type:"star"|"radiant"|"body";
};
export type Sky = { points: Target[]; galaxy: {x:number; y:number; alt:number}[]; solar:number; phase:number };
const radians = Math.PI / 180;
const j2000 = new AstroTime(0);
const vector = (lon:number, lat:number) => VectorFromSphere(new Spherical(lat, lon, 1), j2000);
const galToEquator = Rotation_GAL_EQJ();
const galacticPlane = Array.from({length:181}, (_, i) =>
  RotateVector(galToEquator, vector(2*i, 0)));

type Row = [number,number,number,number,number|null,string|null,number|null];
export const stars = (rows as Row[]).map(([hip, ra, dec, mag, bv, name, distance]) => {
  const index = bv ?? 0.4;
  const color = index < 0 ? "#aecfff" : index < 0.4 ? "#d7eeff"
    : index < 0.85 ? "#fff9ee" : index < 1.35 ? "#ffd6af" : "#ffaf86";
  return {id:String(hip), name: name || (hip > 0 ? "HIP " : "HYG ") + Math.abs(hip),
    position:vector(ra,dec), mag, distance, color};
});
const bodies = [
  [Body.Moon,"#fff0cb"], [Body.Jupiter,"#ffbe83"], [Body.Saturn,"#ffdd92"],
  [Body.Mars,"#ff9981"], [Body.Venus,"#f8efff"], [Body.Mercury,"#f8c79d"], [Body.Sun,"#ffd778"],
] as const;
export const radiants = {
  "eta-aquariids": {name:"Eta Aquariids", position:vector(338,-1)},
  ursids: {name:"Ursids", position:vector(217,76)},
  quadrantids: {name:"Quadrantids", position:vector(230,49)},
  perseids: {name:"Perseids", position:vector(48,58)},
};

// Azimuthal equidistant projection. Looking up, north is up and east is left.
function project(alt:number, az:number) {
  const radius = (90-alt) * 300 / 90;
  return {alt, az, x:-radius*Math.sin(az*radians), y:-radius*Math.cos(az*radians)};
}

function horizontal(matrix:ReturnType<typeof Rotation_EQJ_HOR>, source:Vector) {
  const {x,y,z} = RotateVector(matrix, source); // north, west, up
  return project(Math.atan2(z,Math.hypot(x,y))/radians, (360-Math.atan2(y,x)/radians)%360);
}

function bodyPosition(id:Body, time:AstroTime, place:Observer) {
  const eq = Equator(id,time,place,true,true);
  const {altitude,azimuth} = Horizon(time,place,eq.ra,eq.dec);
  return project(altitude,azimuth);
}

// Backups carry stable identifiers. Recover one chart mark from the same
// projection as the atlas, without calculating the whole sky for every note.
const byID = new Map(stars.map(star=>[star.id,star]));
export function noteTarget(id:string, scene:string, instant:number, city:City) {
  const time = new AstroTime(new Date(instant));
  const place = observers[city];
  const body = bodies.find(([key])=>key===id);
  if (body) return {name:body[0], ...bodyPosition(body[0],time,place)};
  const star = byID.get(id);
  if (star) return {name:star.name, ...horizontal(Rotation_EQJ_HOR(time,place),star.position)};
  if (id===scene && Object.hasOwn(radiants,id)) {
    const radiant = radiants[id as keyof typeof radiants];
    return {name:radiant.name+" radiant", ...horizontal(Rotation_EQJ_HOR(time,place),radiant.position)};
  }
}

export function calculate(date:Date, city:City, scene:string): Sky {
  const time = new AstroTime(date);
  const place = observers[city];
  const matrix = Rotation_EQJ_HOR(time, place);
  const toHorizon = (source:Vector)=>horizontal(matrix,source);
  const points:Target[] = stars.map(({position,...entry}) =>
    ({...entry,...toHorizon(position),type:"star"}));
  let solar = 0;
  for (const [id,color] of bodies) {
    const pos = bodyPosition(id,time,place);
    if (id === Body.Sun) solar = pos.alt;
    points.push({id,name:id,color,mag:0,distance:null,type:"body", ...pos});
  }
  if (Object.hasOwn(radiants,scene)) {
    const r = radiants[scene as keyof typeof radiants];
    points.push({id:scene,name:r.name+" radiant",type:"radiant",mag:0,distance:null,color:"#ddacff",
      ...toHorizon(r.position)});
  }
  return {points, solar, phase:MoonPhase(time), galaxy:galacticPlane.map(toHorizon)};
}

export function direction(az:number) {
  return ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"][Math.round(az/22.5)%16];
}

export function lightMatch(points:Target[], years:number) {
  let score = Infinity;
  let best:Target|undefined;
  for (const p of points) {
    if (p.alt < 0 || !p.distance) continue;
    const diff = Math.abs(p.distance-years);
    if (diff < score) { score = diff; best = p; }
  }
  return best;
}

type Ctx = CanvasRenderingContext2D;
function circle(c:Ctx, x:number,y:number,r:number) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
}
function glow(c:Ctx,x:number,y:number,radius:number,color:string) {
  const gradient = c.createRadialGradient(x,y,0,x,y,radius);
  gradient.addColorStop(0,color+"b0");
  gradient.addColorStop(.22,color+"40");
  gradient.addColorStop(1,color+"00");
  c.fillStyle = gradient;
  c.fillRect(x-radius,y-radius,2*radius,2*radius);
}

function background(c:Ctx, sky:Sky) {
  const space = c.createRadialGradient(-60, -50, 20, 0, 0, 305);
  space.addColorStop(0,"#080e22");
  space.addColorStop(.67,"#0c1932");
  space.addColorStop(.94,"#132b49");
  space.addColorStop(1,"#20485e");
  c.fillStyle = space;
  c.fillRect(-300,-300,600,600);
  // Decorative haze follows the galactic equator. All plotted stars are catalogued.
  c.beginPath();
  let connected = false;
  for (const p of sky.galaxy) {
    if (p.alt < -25) {connected = false; continue;}
    if (connected) c.lineTo(p.x,p.y); else c.moveTo(p.x,p.y);
    connected = true;
  }
  c.lineCap = "round";
  for (let n=1; n<=21; n++) {
    c.strokeStyle = n < 9 ? "#9a90ff07" : "#6d9bff04";
    c.lineWidth = 5.5*n;
    c.stroke();
  }
  c.lineWidth = 1;
  c.strokeStyle = "#a8cefe38";
  c.setLineDash([2,6]);
  for (const r of [100,200]) { circle(c,0,0,r); c.stroke(); }
  c.setLineDash([]);
  c.strokeStyle = "#b8e1ff15";
  for (let n=0;n<8;n++) {
    c.rotate(Math.PI/4);
    c.beginPath(); c.moveTo(0,10); c.lineTo(0,300); c.stroke();
  }
}
function compass(c:Ctx) {
  c.lineWidth = 1;
  c.strokeStyle="#79bfdb9c"; circle(c,0,0,300); c.stroke();
  c.strokeStyle="#90c5e543"; circle(c,0,0,315); c.stroke();
  c.save();
  for (let i=0; i<120; i++) {
    c.beginPath(); c.moveTo(0,-304); c.lineTo(0, i%5 ? -307 : -313);
    c.strokeStyle=i%5 ? "#6ba3bb8c" : "#aed8eece"; c.stroke();
    c.rotate(Math.PI/60);
  }
  c.restore();
  c.textAlign="center"; c.textBaseline="middle";
  for(let i=0;i<8;i++){
    const pos = project(-10,i*45);
    c.font = i%2 ? "500 13px DM Sans" : "bold 19px DM Sans";
    c.fillStyle = i===0 ? "#69f6ca" : i%2 ? "#91a6c5" : "#d1e2fb";
    c.fillText(direction(i*45),pos.x,pos.y);
  }
}

export function drawSky(c:Ctx, sky:Sky, selected:Target, lines:boolean, names:boolean, compact=false, highlight="") {
  // Caller centres the origin and scales this 700-unit square for screen or print.
  const visible = sky.points.filter(p => p.alt >= 0);
  const byId = new Map(visible.map(p => [p.id,p]));
  const groups:{name:string;x:number;y:number}[] = [];
  c.save();
  circle(c,0,0,300); c.clip();
  background(c,sky);
  if (lines) {
    c.lineWidth = compact ? 1.8 : 1.25;
    c.strokeStyle = "#90c2ff94";
    for (const pattern of patterns) {
      c.save();
      if (highlight===pattern.name) {
        c.lineWidth=compact?4:3;
        c.strokeStyle="#ffce70";
      }
      const used = new Set<Target>();
      c.beginPath();
      for (const path of pattern.paths) {
        let prev:Target|undefined;
        for (const id of path) {
          const p = byId.get(String(id));
          if (p && prev) {
            c.moveTo(prev.x,prev.y); c.lineTo(p.x,p.y);
            used.add(prev); used.add(p);
          }
          prev = p;
        }
      }
      c.stroke();
      c.restore();
      if (used.size >= 3) {
        const x = [...used].reduce((v,p) => v+p.x,0)/used.size;
        const y = Math.max(...[...used].map(p => p.y))+14;
        groups.push({name:pattern.name, x, y});
      }
    }
  }

  for (const p of visible) {
    let r = Math.max(.66, 3.2-.48*p.mag);
    if (compact) r *= 1.22;
    if (p.type !== "star") r = p.id === "Moon" || p.id === "Sun" ? 7 : 4.5;
    if (r>=2.15) glow(c,p.x,p.y,r*4.4,p.color);
    c.fillStyle = p.color;
    c.globalAlpha = p.type === "star" ? Math.min(1,1.65-p.mag*.2) : 1;
    circle(c,p.x,p.y,r);
    c.fill(); c.globalAlpha = 1;
    if (p.type === "radiant") {
      c.strokeStyle=p.color;
      for(let j=0;j<8;j++){
        const angle = j*Math.PI/4;
        c.beginPath(); c.moveTo(p.x+9*Math.sin(angle),p.y+9*Math.cos(angle));
        c.lineTo(p.x+17*Math.sin(angle),p.y+17*Math.cos(angle)); c.stroke();
      }
    }
  }
  c.restore();
  compass(c);
  c.save();
  const reserved:number[][] = [];
  function label(name:string, x:number, y:number, color:string, size:number, force=false) {
    c.font=`550 ${size}px "DM Sans",sans-serif`;
    const half=c.measureText(name).width/2+5;
    const tall=size*.65;
    if (force) {
      y = Math.max(-263, Math.min(263,y));
      const limit = Math.sqrt(296**2-(Math.abs(y)+tall)**2)-half;
      x = Math.max(-limit,Math.min(limit,x));
    }
    if (!force && (Math.hypot(Math.abs(x)+half,Math.abs(y)+tall)>296 ||
        reserved.some(([a,b,w,h]) => Math.abs(x-a)<half+w && Math.abs(y-b)<tall+h))) return;
    reserved.push([x,y,half,tall]);
    c.lineJoin="round"; c.strokeStyle="#081222db"; c.lineWidth=4;
    c.strokeText(name,x,y); c.fillStyle=color; c.fillText(name,x,y);
  }
  if (selected.alt>=0) {
    const {x,y}=selected;
    c.lineWidth=2; c.strokeStyle="#66ffcf";
    circle(c,x,y,12); c.stroke();
    c.strokeStyle="#66ffcf52"; circle(c,x,y,17); c.stroke();
    label(selected.name,x,y+(y>0?-30:30),"#88ffde",compact?22:17,true);
  }
  if (names) {
    for (const p of visible) if (p.type!=="star" && p!==selected)
      label(p.name,p.x,p.y+(p.y>0?-17:17),p.color,compact?21:15);
    for(const g of groups) label(g.name,g.x,g.y,"#adccf2",compact?19:14);
    for(const p of visible) if (p.mag<.9 && p.type==="star" && p!==selected)
      label(p.name,p.x,p.y-16,"#e9f3ff",compact?19:13);
  }
  c.restore();
}
