import { backups, compare, readBackup, scenes, type Choice, type Entry } from "./backup";
import { icon } from "./icons";

const get = (id:string) => document.getElementById(id)!;
const count = (n:number) => n+(n===1 ? " note" : " notes");
const eastern = new Intl.DateTimeFormat("en-US",{timeZone:"America/Toronto",month:"short",day:"numeric",
  year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
export const title = (e:Entry) => e.name+" · "+e.city;
export const time = (e:Entry) => eastern.format(e.time);

export function downloadFile(link:HTMLAnchorElement, blob:Blob) {
  const url=URL.createObjectURL(blob);
  link.href=url;
  // Give the browser time to start the download, including for local files.
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

export function backupLinks(entries:Entry[]) {
  const links=get("noteBackups");
  links.replaceChildren();
  links.hidden=!entries.length;
  const files=backups(entries);
  files.forEach((file,i)=>{
    const a=document.createElement("a");
    const part=files.length>1 ? " · "+(i+1)+" of "+files.length : "";
    if (!i) a.id="backupNotes";
    a.className="save";
    a.download="Polarlichter-field-notes"+(part?"-"+(i+1):"")+".json";
    a.innerHTML=icon("download");
    a.append("Back up JSON"+part);
    a.href="#";
    a.onclick=()=>downloadFile(a,file);
    links.append(a);
  });
  get("noteHelp").textContent=(files.length>1 ? "Download every part. Restore one file at a time. " :
    "Preview a JSON backup here (up to 8 MiB). ")+"Text copies are for reading only.";
}

export function showError(message:string) {
  const error=get("importError");
  error.textContent=message;
  error.focus();
  error.scrollIntoView({block:"nearest"});
}

function row(choice:Choice, index:number, changed:()=>void) {
  const {entry,state,previous}=choice;
  const li=document.createElement("li");
  li.dataset.state=state;
  const heading=document.createElement("b");
  heading.textContent=({new:"New",duplicate:"Duplicate · skipped",conflict:"Same sky"})[state]+" — "+title(entry);
  const stamp=document.createElement("span");
  stamp.textContent=time(entry);
  const details=document.createElement("div");
  details.id="comparison-"+index;
  li.append(heading,stamp,details);
  function sample(label:string,e:Entry) {
    const caption=document.createElement("span");
    const text=document.createElement("p");
    caption.textContent=label+" · "+scenes.get(e.scene);
    text.dir="auto";
    text.textContent=e.note || "− No written note −";
    details.append(caption,text);
  }
  if (previous) sample(previous.source,previous.entry);
  sample("From backup",entry);
  if (previous) {
    const label=document.createElement("label");
    const box=document.createElement("input");
    box.type="checkbox";
    box.checked=choice.include;
    box.setAttribute("aria-label","Keep both for note "+(index+1)+", "+title(entry)+", "+time(entry));
    box.setAttribute("aria-describedby",details.id);
    box.onchange=()=>{ choice.include=box.checked; changed(); };
    label.append(box,"Keep both");
    li.append(label);
  }
  return li;
}

export function setupRestore(entries:()=>Entry[], temporary:()=>boolean, merge:(added:Entry[])=>void) {
  const dialog=get("notesDialog") as HTMLDialogElement;
  const picker=get("noteFile") as HTMLInputElement;
  const restore=get("restoreNotes");
  const preview=get("importPreview");
  const rows=get("importRows");
  const confirm=get("confirmImport") as HTMLButtonElement;
  let choices:Choice[]=[];
  let request=0;

  function summary() {
    const adding=choices.filter(c=>c.include).length;
    const duplicates=choices.filter(c=>c.state==="duplicate").length;
    const conflicts=choices.filter(c=>c.state==="conflict").length;
    const fresh=choices.length-duplicates-conflicts;
    get("importSummary").textContent=fresh+" new · "+conflicts+" same sky · "+duplicates+" duplicate"+
      (duplicates===1?"":"s")+". "+count(adding)+" selected."+(temporary()?" Changes will last only in this tab.":"");
    confirm.disabled=!adding;
    confirm.textContent=adding ? "Add "+count(adding)+(temporary()?" to tab":"") : "Nothing to add";
  }

  function clear() {
    ++request;
    choices=[];
    rows.replaceChildren();
    get("importError").textContent="";
    get("importName").textContent="";
    get("noteStatus").textContent="";
    preview.hidden=true;
    get("noteEditor").hidden=false;
    get("entries").hidden=false;
    restore.removeAttribute("aria-busy");
  }
  function cancel() {
    clear();
    restore.focus();
  }
  restore.onclick=()=>{
    get("importError").textContent="";
    picker.click();
  };
  picker.onchange=async()=>{
    const file=picker.files?.[0];
    picker.value=""; // Allow the same file to be chosen again.
    if (!file) return;
    const token=++request;
    restore.setAttribute("aria-busy","true");
    get("noteStatus").textContent="Checking backup…";
    try {
      const incoming=await readBackup(file);
      if (token!==request || !dialog.open) return;
      choices=compare(entries(),incoming);
      get("importName").textContent=file.name;
      const conflicts=choices.filter(c=>c.previous).length;
      get("skipChoices").hidden=conflicts<5;
      get("importPolicy").textContent="Your notes stay unchanged. Exact copies are skipped."+
        (conflicts?" Uncheck “Keep both” to skip a different note for the same sky.":"");
      rows.replaceChildren(...choices.map((c,i)=>row(c,i,summary)));
      summary();
      get("noteEditor").hidden=true;
      get("entries").hidden=true;
      preview.hidden=false;
      rows.scrollTop=0;
      dialog.scrollTop=0;
      get("importTitle").focus();
    } catch (error) {
      if (token===request && dialog.open) showError((error as Error).message);
    } finally {
      if (token===request) {
        restore.removeAttribute("aria-busy");
        get("noteStatus").textContent="";
      }
    }
  };
  confirm.onclick=()=>{
    const added=choices.filter(c=>c.include).map(c=>c.entry);
    if (!added.length) return;
    try {
      merge(added);
    } catch (error) {
      showError((error as Error).message);
      return;
    }
    const skipped=choices.length-added.length;
    cancel();
    get("noteStatus").textContent="Added "+count(added.length)+(temporary()?" in this tab only":"")+". "+skipped+" skipped.";
  };
  get("skipChoices").onclick=()=>get("cancelImport").focus();
  get("cancelImport").onclick=cancel;
  dialog.addEventListener("cancel",event=>{
    if (preview.hidden && !restore.hasAttribute("aria-busy")) return;
    event.preventDefault();
    cancel();
  });
  dialog.addEventListener("close",clear);
}
