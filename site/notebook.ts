import { observers, type City, type Target } from "./sky";
import { icon } from "./icons";

const KEY = "polarlichter.notes.v1";
const eastern = new Intl.DateTimeFormat("en-US",{timeZone:"America/Toronto",month:"short",day:"numeric",
  year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
type Entry = {
  time:number; city:City; target:string; name:string; scene:string; note:string;
  x:number; y:number; up:boolean;
};
const title = (e:Entry) => e.name+" · "+e.city;
const time = (e:Entry) => eastern.format(e.time);
const get = (id:string) => document.getElementById(id)!;
function valid(e:Entry) {
  return !!e && Number.isFinite(e.time) && e.time>=Date.UTC(1970,0,1,17) && e.time<=Date.UTC(2100,0,1,17) &&
    Object.hasOwn(observers,e.city) && [e.name,e.target,e.scene,e.note].every(n=>typeof n==="string") &&
    Number.isFinite(e.x) && Number.isFinite(e.y);
}

export function setupNotebook(root:HTMLElement, revisit:(entry:Entry)=>void) {
  let entries:Entry[] = [];
  let local=true;
  let current:Entry;
  let editing:Entry|undefined;
  let removed:{entry:Entry;index:number}|undefined;
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(data) && data.every(valid)) entries=data;
    else local=false;
  } catch { local=false; }
  root.innerHTML=`
    <h3 id="noteTarget"></h3><span id="noteStamp"></span>
    <textarea id="entryText" aria-label="Your field note" placeholder="A clear patch between the clouds…" rows="3" maxlength="2000"></textarea>
    <div class="note-actions"><button id="writeNote" class="atlas-link"></button><button id="stopEdit">Cancel edit</button></div>
    <p id="notePrivacy"></p>
    <div class="note-actions note-caption"><h3 id="noteCount"></h3>
    <a href="#" id="exportNotes" class="save" download="Polarlichter-field-notes.txt">${icon("download")} Save text</a></div>
    <div class="note-actions"><span id="noteStatus" role="status"></span><button id="undoNote" hidden>Undo delete</button></div>
    <div id="entries"></div>`;
  const editor=get("entryText") as HTMLTextAreaElement;
  const download=get("exportNotes") as HTMLAnchorElement;
  function reset(entry?:Entry) {
    editing=entry;
    const e = entry ?? current;
    get("noteTarget").textContent=title(e);
    get("noteStamp").textContent=time(e);
    editor.value=entry?.note ?? "";
    get("stopEdit").hidden=!entry;
    get("writeNote").textContent=entry?"Save changes":"Save this sky";
  }
  function render() {
    get("notePrivacy").textContent=local?"Saved in this browser for this page. Save a text copy before moving the file or clearing browser data."
      :"Only available in this tab. Save a text copy before closing.";
    get("noteCount").textContent=entries.length+" saved "+(entries.length===1?"sky":"skies");
    get("undoNote").hidden=!removed;
    download.hidden=!entries.length;
    const list=get("entries");
    list.replaceChildren();
    for (const e of entries) {
      const row=document.createElement("article");
      row.innerHTML=`<svg class="note-mark" aria-hidden="true" viewBox="-360 -360 720 720">
        <circle r="330" fill="none"/><circle r="300" fill="none"/><circle r="150" stroke-dasharray="18 17" fill="none"/>
        <path d="M0 -300V300M-300 0H300" fill="none"/><path class="pin-star" d="M0 -72L17 -16L72 0L17 16L0 72L-17 16L-72 0L-17 -16Z"/></svg>
        <div><b></b><span></span><p></p><div class="note-actions">
          <button>Reopen sky ${icon("arrow")}</button><button>Edit</button><button>Delete</button></div></div>`;
      const mark=row.querySelector(".pin-star")!;
      if(e.up) mark.setAttribute("transform",`translate(${e.x},${e.y})`);
      else mark.remove();
      row.querySelector("b")!.textContent=title(e);
      row.querySelector("span")!.textContent=time(e);
      row.querySelector("p")!.textContent=e.note;
      const [open,edit,erase]=row.querySelectorAll("button");
      open.onclick=()=>revisit(e);
      edit.onclick=()=>{reset(e);editor.focus();};
      erase.onclick=()=>{
        const index=entries.indexOf(e);
        removed={entry:e,index};
        entries.splice(index,1);
        if(editing===e) reset();
        persist("Deleted "+title(e)+".");
        get("undoNote").focus();
      };
      list.append(row);
    }
  }
  function persist(message:string) {
    if(local) {
      try {localStorage.setItem(KEY, JSON.stringify(entries));}
      catch {local=false;}
    }
    render();
    get("noteStatus").textContent=message+(local?"":" Changes are only available in this tab.");
  }
  get("stopEdit").onclick=()=>reset();
  get("writeNote").onclick=()=>{
    const note=editor.value.trim();
    const base=editing ?? current;
    const saved={...base,note};
    const i=entries.findIndex(e=>e===editing || (!editing && e.time===base.time && e.city===base.city && e.target===base.target && e.note===note));
    if(i<0) entries.unshift(saved); else entries[i]=saved;
    const message=editing?"Changes saved.":i<0?"Sky saved.":"Already saved.";
    reset();persist(message);
  };
  get("undoNote").onclick=()=>{
    if(!removed)return;
    entries.splice(removed.index,0,removed.entry);
    removed=undefined;persist("Entry restored.");
  };
  download.onclick=()=>{
    const body=entries.map(e=>title(e)+"\n"+time(e)+"\n"+new Date(e.time).toISOString()+"\n"+e.note).join("\n\n———\n\n");
    download.href="data:text/plain;charset=utf-8,"+encodeURIComponent("Polarlichter · Field notes\n\n"+body+"\n");
  };
  return (date:Date,city:City,target:Target,scene:string)=>{
    current={time:+date,city,target:target.id,name:target.name,scene,note:"",x:target.x,y:target.y,up:target.alt>=0};
    get("noteStatus").textContent="";
    reset();render();
  };
}
