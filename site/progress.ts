import { courses } from "./curriculum";

// A level always contains four lessons. The release history follows from their
// completion order, including saves made before levels had their own routes.
export const lessonCount=4;
export const originals=courses.map(c=>c.key);
const releases=["exoplanets","doppler","distance","waves"];
export function release(number:number):string {
  return releases[number-1] ?? "case"+(number-releases.length);
}
export function levelId(series:string,level:number) {
  return level===1 ? series : series+"-"+level;
}
export function splitId(key:string) {
  const [series,n]=key.split("-");
  return {series,level:n?Number(n):1};
}
const storageKey="polarlichter.courses.v1";

export class Progress {
  readonly done=new Set<string>();
  readonly active:Record<string,number>={};
  readonly finished:string[]=[];
  // Only the highest open level in a series is listed in Courses.
  readonly open=new Map(originals.map(key=>[key,1]));
  private temporary=false;

  get note() {
    return this.temporary?"Course progress lasts only in this tab. Browser storage is unavailable or the saved record is unreadable.":"";
  }
  count(key:string) {
    let n=0;
    for (let step=1;step<=lessonCount;step++) if (this.done.has(key+"/"+step)) n++;
    return n;
  }
  next(key:string) {
    const active=this.active[key];
    if (active && !this.done.has(key+"/"+active)) return active;
    for (let i=1;i<=lessonCount;i++) if (!this.done.has(key+"/"+i)) return i;
    return 1;
  }
  available(key:string) {
    const {series,level}=splitId(key);
    return Number.isSafeInteger(level) && level>=1 && key===levelId(series,level)
      && level<=(this.open.get(series)??0);
  }
  private record(key:string,step:number) {
    const id=key+"/"+step;
    if (!this.available(key) || !Number.isInteger(step) || step<1 || step>lessonCount) throw new Error("Unknown lesson");
    if (this.done.has(id)) return;
    this.done.add(id);
    if (this.count(key)<lessonCount) return;
    const {series,level}=splitId(key);
    this.finished.push(key);
    this.open.set(series,level+1);
    this.open.set(release(this.finished.length),1);
  }
  private import(raw:string) {
    const data=JSON.parse(raw);
    if (!Array.isArray(data?.done) || !data.active || typeof data.active!=="object" || Array.isArray(data.active)) throw new Error("Invalid progress");
    // Validate the entire record in isolation before updating in-memory progress.
    const check=new Progress();
    for (const id of data.done) {
      if (typeof id!=="string" || !/^[a-z0-9-]+\/[1-4]$/.test(id)) throw new Error("Invalid completion");
      check.record(id.slice(0,-2),Number(id.at(-1)));
    }
    for (const [key,step] of Object.entries(data.active)) {
      if (!check.available(key) || typeof step!=="number" || !Number.isInteger(step) || step<1 || step>lessonCount) throw new Error("Invalid bookmark");
    }
    for (const id of check.done) this.record(id.slice(0,-2),Number(id.at(-1)));
    Object.assign(this.active,data.active);
  }
  read() {
    if (this.temporary) return;
    try {
      const raw=localStorage.getItem(storageKey);
      if (raw!==null) this.import(raw);
    } catch { this.temporary=true; }
  }
  private save() {
    if (this.temporary) return;
    try {
      localStorage.setItem(storageKey,JSON.stringify({done:[...this.done],active:this.active}));
    } catch { this.temporary=true; }
  }
  visit(key:string,step:number) {
    if (!this.done.has(key+"/"+step)) {
      this.active[key]=step;
      this.save();
    }
  }
  complete(key:string,step:number) {
    this.read();
    const prior=this.finished.length;
    this.record(key,step);
    this.active[key]=this.next(key);
    this.save();
    return this.finished.length>prior?release(this.finished.length):undefined;
  }
}

export const progress=new Progress();
