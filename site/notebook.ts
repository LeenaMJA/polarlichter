import type { City, Target } from "./sky";
import { icon } from "./icons";
import { storedEntries, type Entry } from "./backup";
import { backupLinks, downloadFile, setupRestore, showError, time, title } from "./restore";

const KEY = "polarlichter.notes.v1";
const get = (id:string) => document.getElementById(id)!;

export function setupNotebook(revisit:(entry:Entry)=>void) {
  let entries:Entry[] = [];
  let snapshot:string|null = null;
  let warning="";
  let current:Entry;
  let editing:Entry|undefined;
  let removed:{entry:Entry;index:number}|undefined;
  const editor=get("entryText") as HTMLTextAreaElement;
  const download=get("exportNotes") as HTMLAnchorElement;

  // Refresh on open, but never replace an unsaved, tab-only notebook.
  function load() {
    if (warning) return;
    let raw:string|null;
    try { raw=localStorage.getItem(KEY); }
    catch { warning="Browser storage is unavailable."; return; }
    if (raw===snapshot) return;
    try {
      const {readable,invalid}=storedEntries(raw);
      if (invalid) warning=invalid+" unreadable "+(invalid===1?"entry was":"entries were")+
        " skipped. Original storage is protected.";
      entries=readable;
      snapshot=raw;
      removed=undefined;
    } catch {
      warning="The stored notebook could not be read. Its contents are protected from changes.";
    }
  }

  // Serialize once and commit to storage before changing the visible list.
  // A failed restore must leave the original list and the user's choices intact.
  function write(next:Entry[], restoring=false) {
    if (!warning) {
      let latest:string|null;
      try { latest=localStorage.getItem(KEY); }
      catch { throw new Error("Could not check your saved notes. No changes made. Check storage access and retry."); }
      if (latest!==snapshot)
        throw new Error("Saved notes changed elsewhere. No changes made. Close and reopen Field notes to review the latest copy.");
      const raw=JSON.stringify(next);
      try {
        localStorage.setItem(KEY,raw);
        snapshot=raw;
      } catch {
        if (restoring) throw new Error("Could not save the backup. No notes were added. Check free space and storage access, then retry.");
        warning="Browser storage could not save your changes.";
      }
    }
    entries=next;
  }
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
    get("notePrivacy").textContent=(warning ? warning+" Changes last only in this tab. Back up before closing."
      : "Saved only in this browser for this page. Back up before moving the page or clearing storage.")+
      " Chart positions are approximate.";
    get("noteCount").textContent=entries.length+" saved "+(entries.length===1?"sky":"skies");
    get("undoNote").hidden=!removed;
    download.hidden=!entries.length;
    backupLinks(entries);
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
        if (!save(entries.filter(row=>row!==e),"Deleted "+title(e)+".")) return;
        removed={entry:e,index};
        if(editing===e) reset();
        get("undoNote").hidden=false;
        get("undoNote").focus();
      };
      list.append(row);
    }
  }
  function save(next:Entry[], message:string) {
    try { write(next); }
    catch (error) { showError((error as Error).message); return false; }
    render();
    get("importError").textContent="";
    get("noteStatus").textContent=message+(warning?" Changes are only available in this tab.":"");
    return true;
  }
  get("stopEdit").onclick=()=>reset();
  get("writeNote").onclick=()=>{
    const note=editor.value.trim();
    const base=editing ?? current;
    const saved={...base,note};
    if (!editing && entries.some(e=>e.time===base.time && e.city===base.city && e.target===base.target &&
        e.scene===base.scene && e.note===note)) {
      get("noteStatus").textContent="Already saved.";
      reset();
      return;
    }
    const next=editing ? entries.map(e=>e===editing?saved:e) : [saved,...entries];
    if (save(next,editing?"Changes saved.":"Sky saved.")) reset();
  };
  get("undoNote").onclick=()=>{
    if(!removed)return;
    const next=entries.slice();
    next.splice(removed.index,0,removed.entry);
    if (save(next,"Entry restored.")) {
      removed=undefined;
      get("undoNote").hidden=true;
      get("writeNote").focus();
    }
  };
  download.onclick=()=>{
    const body=entries.map(e=>title(e)+"\n"+time(e)+"\n"+new Date(e.time).toISOString()+"\n"+e.note).join("\n\n———\n\n");
    downloadFile(download,new Blob(["Polarlichter · Field notes\n\n"+body+"\n"],{type:"text/plain;charset=utf-8"}));
  };
  setupRestore(()=>entries,()=>!!warning,added=>{
    write(entries.concat(added),true);
    render();
  });
  return (date:Date,city:City,target:Target,scene:string)=>{
    load();
    current={time:+date,city,target:target.id,name:target.name,scene,note:"",x:target.x,y:target.y,up:target.alt>=0};
    get("noteStatus").textContent="";
    reset();render();
  };
}
