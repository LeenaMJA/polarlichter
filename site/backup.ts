import { observers, noteTarget, type City } from "./sky";
import { events } from "./events";

type SavedSky = {time:number; city:City; target:string; scene:string; note:string};
export type Entry = SavedSky & {name:string; x:number; y:number; up:boolean};
export type Choice = {
  entry:Entry;
  state:"new"|"duplicate"|"conflict";
  previous?:{entry:Entry; source:string};
  include:boolean;
};

const format = "polarlichter-field-notes";
const version = 1;
const maxBytes = 8 * 1024 * 1024;
const maxEntries = 5000;
export const scenes = new Map<string,string>([
  ["tonight","Tonight"], ["replay","Selected replay hour"],
  ...events.map(e=>[e.key,e.title] as const), ["custom","Custom date"],
]);
const fields = ["time","city","target","scene","note"];
const storedFields = [...fields,"name","x","y","up"];

function exact(value:unknown, keys:string[]): value is Record<string,unknown> {
  return typeof value==="object" && value!==null && !Array.isArray(value)
    && Object.keys(value).length===keys.length && keys.every(k=>Object.hasOwn(value,k));
}

function portable({time,city,target,scene,note}:Entry):SavedSky {
  return {time,city,target,scene,note};
}

// The same bounds apply to existing v1 browser entries and portable files.
// The atlas uses whole minutes, from one Eastern noon to the next.
function decode(value:unknown, index:number, stored=false):Entry {
  const problem=(why:string)=>new Error(`Note ${index+1} ${why}. No notes were added.`);
  if (!exact(value,stored?storedFields:fields)) throw problem("has missing or unexpected fields");
  const {time,city,target,scene,note}=value;
  if (typeof time!=="number" || !Number.isSafeInteger(time) || time%60000!==0 ||
      time<Date.UTC(1970,0,1,17) || time>Date.UTC(2100,0,1,17)) throw problem("has an invalid atlas time");
  if (typeof city!=="string" || !Object.hasOwn(observers,city)) throw problem("has an unknown city");
  if (typeof scene!=="string" || !scenes.has(scene)) throw problem("has an unknown sky scene");
  if (typeof note!=="string" || note.length>2000) throw problem("needs text of at most 2,000 characters");
  if (typeof target!=="string") throw problem("needs a celestial object identifier");
  const place=city as City;
  const point=noteTarget(target,scene,time,place);
  if (!point) throw problem("has an unknown object or a radiant outside its meteor shower");
  if (stored) {
    if (typeof value.name!=="string" || typeof value.up!=="boolean" ||
        !Number.isFinite(value.x) || !Number.isFinite(value.y)) throw problem("has an invalid chart mark");
    // Retain existing local values exactly. Import never updates these records.
    return value as Entry;
  }
  return {time,city:place,target,scene,note,name:point.name,x:point.x,y:point.y,up:point.alt>=0};
}

// A partially damaged local notebook may still contain readable notes.
// The caller protects the entire original store if even one row fails.
export function storedEntries(raw:string|null) {
  const readable:Entry[]=[];
  if (raw===null) return {readable,invalid:0};
  const rows:unknown=JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error("Unreadable notebook");
  rows.forEach((row,i)=>{
    try { readable.push(decode(row,i,true)); }
    catch { /* Keep scanning for entries the user can still back up. */ }
  });
  return {readable,invalid:rows.length-readable.length};
}

// Split unusually large notebooks so every exported file can be restored
// independently under the same byte and row limits.
export function backups(entries:Entry[]):Blob[] {
  const files:Blob[]=[];
  const prefix=JSON.stringify({format,version}).slice(0,-1)+',"entries":[';
  const suffix="]}";
  const overhead=prefix.length+suffix.length;
  const encoder=new TextEncoder();
  let rows:string[]=[], size=overhead;
  function flush() {
    files.push(new Blob([prefix,rows.join(","),suffix],{type:"application/json"}));
    rows=[]; size=overhead;
  }
  for (const entry of entries) {
    const row=JSON.stringify(portable(entry));
    const bytes=encoder.encode(row).length;
    if (rows.length===maxEntries || size+bytes+1>maxBytes) flush();
    size+=bytes+Number(rows.length>0);
    rows.push(row);
  }
  if (rows.length) flush();
  return files;
}

export async function readBackup(file:File):Promise<Entry[]> {
  if (file.size>maxBytes) throw new Error("Choose a backup of at most 8 MiB. No notes were added.");
  let parsed:unknown;
  try {
    parsed=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()));
  } catch {
    throw new Error("Could not read this file. Choose a Polarlichter JSON backup. Plain text is for reading only.");
  }
  if (!exact(parsed,["format","version","entries"]) || parsed.format!==format)
    throw new Error("This file is not a Polarlichter field notes backup. Choose a JSON backup.");
  if (parsed.version!==version) throw new Error("Unsupported backup version. Choose a version 1 JSON backup.");
  if (!Array.isArray(parsed.entries) || !parsed.entries.length || parsed.entries.length>maxEntries)
    throw new Error("A backup must contain between 1 and 5,000 notes. No notes were added.");
  // All or nothing. No preview or mutation until every record has passed.
  return parsed.entries.map((row,i)=>decode(row,i));
}

export function compare(existing:Entry[], incoming:Entry[]):Choice[] {
  const seen=new Set<string>();
  const skies=new Map<string,{entry:Entry;source:string}>();
  function observe(entry:Entry,source:string):Choice {
    const sky=JSON.stringify([entry.city,entry.time,entry.target]);
    const key=JSON.stringify(portable(entry));
    if (seen.has(key)) return {entry,state:"duplicate",include:false};
    const previous=skies.get(sky);
    seen.add(key);
    if (!previous) skies.set(sky,{entry,source});
    return {entry,state:previous?"conflict":"new",previous,include:true};
  }
  existing.forEach(entry=>observe(entry,"Already saved"));
  return incoming.map((entry,i)=>observe(entry,"Earlier in this file · note "+(i+1)));
}
