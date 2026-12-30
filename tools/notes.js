import {el,L,t,label,button,row,select,hint,copy} from "./ui.js?v=2";
import {marked} from "./vendor/marked.mjs";
import purify from "./vendor/clean.mjs";

const prefix="aytacabay.notebook.v1.";
const plain=(s,max)=>typeof s==="string"?s.slice(0,max):"";
const clean=raw=>({
  id:crypto.randomUUID(),title:plain(raw.title,150),body:plain(raw.body,150000),
  folder:plain(raw.folder,60).trim(),tags:plain(raw.tags,200),pinned:!!raw.pinned,
  removed:!!raw.removed,updated:Date.now(),rev:null
});
function exportFile(name,value,type) {
  const a=el("a",{download:name,href:URL.createObjectURL(new Blob([value],{type}))});
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function mount(ui) {
  const notes=new Map();
  const search=el("input",{type:"search",maxLength:100,placeholder:t("Notlarda ara…","Search notes…")});
  const folders=select([]);
  const listing=el("div",{className:"note-list"});
  const title=el("input",{maxLength:150,className:"note-title",placeholder:t("Başlık","Title")});
  const folder=el("input",{maxLength:60,placeholder:t("Örn. Fikirler","e.g. Ideas")});
  folder.setAttribute("list","folders");
  const tags=el("input",{maxLength:200,placeholder:t("iş, ev, proje","work, home, projects")});
  const suggestions=el("datalist",{id:"folders"});
  const editor=el("textarea",{className:"note-body",rows:16,maxLength:150000,spellcheck:true,
    placeholder:t("Yazmaya başla… Markdown kullanabilirsin.","Start writing… Markdown is supported."),ariaLabel:t("Not metni","Note text")});
  const preview=el("section",{className:"markdown",hidden:true});
  const stats=el("small");
  const saveStatus=el("small",{role:"status"});
  const toolbar=row();
  toolbar.classList.add("toolbar");
  const view=button("",()=>{editing=!editing;renderMode();});
  const pin=button("",()=>{current.pinned=!current.pinned;change();buttons();flush();});
  const del=button("",()=>{
    if(current.removed) {
      if(!confirm(t("Bu not kalıcı olarak silinsin mi?","Permanently delete this note?")))return;
      try {localStorage.removeItem(prefix+current.id);} catch {fail();return;}
      notes.delete(current.id);
    } else {
      current.removed=true;
      change();
      if(!flush())return;
    }
    const group=folders.value;
    showList();
    open(visible()[0]||null);
    if(group==="trash" && !visible().length) folders.value="all";
    showList();
  });
  const restore=button(L("Geri yükle","Restore"),()=>{
    current.removed=false;
    change();flush();folders.value="all";showList();open(current);
  });
  const save=button(L("MD indir","Save MD"),()=>exportFile((current.title||"note").replace(/[\\/:?*"<>|]/g,"_")+".md",
    (current.title?"# "+current.title+"\n\n":"")+current.body,"text/markdown;charset=utf-8"));
  const writing=el("div",{className:"stack note-writing"},
    title,row(label(L("Klasör","Folder"),folder),label(L("Etiketler","Tags"),tags)),suggestions,
    row(view,pin,restore,del),toolbar,editor,preview,row(stats,saveStatus),row(save,copy(editor)));
  const empty=el("div",{className:"paper"},L("Bir not seç veya yeni not aç.","Select or create a note."));
  let current=null,editing=true,dirty=false,timer,modeBefore="all";
  function fail() {
    saveStatus.replaceChildren(L("Kaydedilemedi. MD olarak indir.","Unable to save. Export Markdown now."));
    saveStatus.classList.add("warn");
  }
  function load() {
    try {
      const fresh=new Map();
      for(const key of Object.keys(localStorage)) {
        if(!key.startsWith(prefix))continue;
        let n;
        try {n=JSON.parse(localStorage.getItem(key));}catch {continue;}
        if(n?.id && key===prefix+n.id && typeof n.body==="string" && typeof n.title==="string")fresh.set(n.id,n);
      }
      notes.clear();
      for(const [id,n] of fresh)notes.set(id,n);
    } catch {fail();}
  }
  function flush() {
    clearTimeout(timer);
    if(!dirty||!current)return true;
    try {
      const stored=JSON.parse(localStorage.getItem(prefix+current.id));
      // Preserve competing edits from another tab as a separate note.
      if((stored?.rev??null)!==current.rev) {
        const previous=current.id;
        if(stored)notes.set(previous,stored);else notes.delete(previous);
        current={...current,id:crypto.randomUUID(),title:current.title+t(" (kopya)"," (copy)"),rev:null};
        title.value=current.title;
      }
      const updated={...current,rev:crypto.randomUUID()};
      localStorage.setItem(prefix+current.id,JSON.stringify(updated));
      current=updated;notes.set(current.id,current);dirty=false;
      saveStatus.classList.remove("warn");
      saveStatus.replaceChildren(L("✓ Bu cihaza kaydedildi","✓ Saved on this device"));
      showList();
      return true;
    } catch {fail();return false;}
  }
  function change() {
    current.title=title.value;
    current.folder=folder.value.trim();
    current.body=editor.value;
    current.tags=tags.value;
    current.updated=Date.now();
    dirty=true;
    saveStatus.replaceChildren(L("Kaydediliyor…","Saving…"));
    counts();
    clearTimeout(timer);
    timer=setTimeout(flush,280);
  }
  for(const node of [editor,title,folder,tags])node.oninput=change;
  const name=n=>n.title.trim()||n.body.split("\n")[0].slice(0,55)||t("Başlıksız","Untitled");
  function counts(){
    const words=editor.value.match(/\S+/gu)?.length||0;
    const date=new Date(current.updated).toLocaleString(I18n.lang,{dateStyle:"short",timeStyle:"short"});
    stats.replaceChildren(L(words+" sözcük · "+editor.value.length+" karakter · "+date,
      words+" words · "+editor.value.length+" characters · "+date));
  }
  function visible(){
    const key=folders.value||"all",q=search.value.toLocaleLowerCase(I18n.lang);
    return [...notes.values()].filter(n=>(key==="trash"?n.removed:!n.removed) &&
      (key==="pin"?n.pinned:key.startsWith("f/")?n.folder===key.slice(2):true) &&
      (!q||[n.title,n.tags,n.body,n.folder].join(" ").toLocaleLowerCase(I18n.lang).includes(q)))
      .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updated-a.updated);
  }
  function showList(){
    const values=[...new Set([...notes.values()].filter(n=>!n.removed&&n.folder).map(n=>n.folder))].sort();
    const prev=folders.value||modeBefore;
    suggestions.replaceChildren(...values.map(v=>new Option(v,v)));
    folders.replaceChildren(new Option(t("Tüm notlar","All notes"),"all"),new Option(t("Sabitlenenler","Pinned"),"pin"),
      new Option(t("Çöp kutusu","Trash"),"trash"),...values.map(v=>new Option("▸ "+v,"f/"+v)));
    folders.value=prev;
    if(folders.selectedIndex<0) folders.selectedIndex=0;
    modeBefore=folders.value;
    listing.replaceChildren();
    for(const n of visible()){
      const b=el("button",{type:"button",className:"note-tile",onclick:()=>open(n)},
        el("strong",{},(n.pinned?"★ ":"")+name(n)),el("small",{},[n.folder,n.body.slice(0,65)||"…"].filter(Boolean).join(" · ")));
      b.setAttribute("aria-current",String(n.id===current?.id));
      listing.append(b);
    }
    if(!listing.childElementCount)listing.append(hint("Not bulunamadı.","No notes found."));
  }
  function buttons(){
    pin.replaceChildren(current.pinned?L("★ Sabitlendi","★ Pinned"):L("☆ Sabitle","☆ Pin"));
    pin.hidden=current.removed;
    restore.hidden=!current.removed;
    del.replaceChildren(current.removed?L("Kalıcı sil","Delete permanently"):L("Çöpe taşı","Trash"));
    view.replaceChildren(editing?L("Önizle","Preview"):L("Düzenle","Edit"));
    view.hidden=current.removed;
  }
  function renderMode(){
    buttons();
    preview.hidden=editing;
    toolbar.hidden=editor.hidden=!editing;
    if(editing)return;
    const html=marked.parse(editor.value,{gfm:true,breaks:true,renderer:Object.assign(new marked.Renderer(),{
      html:()=>" ",image:({text})=>text?("[ "+text+" ]"):"",link:({text})=>text
    })});
    preview.replaceChildren(purify.sanitize(html,{RETURN_DOM_FRAGMENT:true,
      ALLOWED_TAGS:["h1","h2","h3","h4","h5","h6","p","ul","ol","li","pre","code","strong","em","del","table","thead","tbody","th","tr","td","blockquote","hr","br","input"],
      ALLOWED_ATTR:["type","checked","disabled"]}));
    const matches=Array.from(editor.value.matchAll(/^(?:\s*)(?:[-*+]|\d+\.) +\[([ xX])\]/gm));
    const boxes=preview.querySelectorAll('input[type="checkbox"]');
    if(boxes.length===matches.length && !current.removed)boxes.forEach((box,i)=>{
      box.disabled=false;
      box.onchange=()=>{
        const pos=matches[i].index+matches[i][0].length-2;
        editor.value=editor.value.slice(0,pos)+(box.checked?"x":" ")+editor.value.slice(pos+1);
        change();flush();
      };
    });
  }
  function open(n){
    if(!flush())return;
    current=n;writing.hidden=!n;empty.hidden=!!n;
    if(n){
      title.value=n.title;editor.value=n.body;tags.value=n.tags;folder.value=n.folder;
      for(const node of [title,tags,folder])node.readOnly=n.removed;
      editing=!n.removed;
      saveStatus.replaceChildren();
      counts();renderMode();
    }
    showList();
  }
  function add(data={}){
    if(!flush())return;
    const n=clean({folder:folders.value.startsWith("f/")?folders.value.slice(2):"",...data});
    search.value="";folders.value="all";
    notes.set(n.id,n);open(n);title.focus();
    change();flush();
  }
  for(const [caption,before,after,description] of [
    ["H1","# ","",L("Başlık","Heading")],["H2","## ","",L("Alt başlık","Subheading")],
    ["B","**","**",L("Kalın","Bold")],["I","*","*",L("Eğik","Italic")],["S","~~","~~",L("Üstü çizili","Strike")],
    ["•","- ","",L("Liste","List")],["1.","1. ","",L("Sıralı liste","Numbered list")],["☑","- [ ] ","",L("Görev","Task")],
    ["❝","> ","",L("Alıntı","Quote")],["<>","`","`",L("Kod","Code")],["{ }","```\n","\n```",L("Kod bloğu","Code block")]
  ]) {
    const b=button(caption,()=>{
      const a=editor.selectionStart,end=editor.selectionEnd;
      const prefix=!after&&a && editor.value[a-1]!=="\n"?"\n"+before:before;
      const body=editor.value.slice(a,end);
      editor.setRangeText(prefix+body+after,a,end);
      editor.focus();editor.setSelectionRange(a+prefix.length,a+prefix.length+body.length);
      change();
    });
    b.title=b.ariaLabel=description.textContent;
    toolbar.append(b);
  }
  const input=el("input",{type:"file",accept:".md,.txt,.json",hidden:true});
  input.onchange=async()=>{
    const file=input.files[0];input.value="";
    if(!file || !flush())return;
    try {
      if(file.size>7000000)throw Error();
      const text=await file.text();
      if(!/\.json$/i.test(file.name)) {
        if(text.length>150000)throw Error();
        add({title:file.name.replace(/\.[^.]+$/,""),body:text});
        return;
      }
      const data=JSON.parse(text);
      if(data.format!=="aytac-notes-v1" || !Array.isArray(data.notes)||data.notes.length>2000 ||
        data.notes.some(n=>typeof n?.body!=="string"||n.body.length>150000))throw Error();
      if(!confirm(t("Notlar yeni kopyalar olarak eklensin mi?","Import notes as new copies?")))return;
      for(const raw of data.notes){
        const n=clean(raw);
        n.rev=crypto.randomUUID();
        localStorage.setItem(prefix+n.id,JSON.stringify(n));
        notes.set(n.id,n);
      }
      search.value="";folders.value="all";open(visible()[0]||null);
    } catch {showList();alert(t("İçe aktarma tamamlanamadı. Dosyayı ve boş alanı kontrol et.","Import incomplete. Check your file and available storage."));}
  };
  const backup=button(L("Yedekle","Back up"),()=>{
    flush();
    exportFile("notes-"+new Date().toISOString().slice(0,10)+".json",JSON.stringify({format:"aytac-notes-v1",notes:[...notes.values()]}),"application/json");
  });
  const sidebar=el("aside",{className:"stack note-sidebar"},button(L("＋ Yeni not","＋ New note"),()=>add(),true),
    search,label(L("Bölümler","Sections"),folders),listing);
  const help=el("details",{},el("summary",{},L("Markdown kılavuzu","Markdown guide")),
    el("pre",{},L("# Başlık\n**Kalın**  *Eğik*  ~~Üstü çizili~~\n- [ ] Görev\n- [x] Tamamlandı\n> Alıntı\n`kod`",
      "# Heading\n**Bold**  *Italic*  ~~Strike~~\n- [ ] Task\n- [x] Completed\n> Quote\n`code`")));
  ui.fields.append(el("div",{className:"notebook"},sidebar,writing,empty),help,
    row(backup,button(L("İçe aktar","Import"),()=>input.click()),input),
    hint("Notların yalnızca bu tarayıcıda saklanır. Site verilerini temizlemek notları siler. JSON yedeği çöp kutusunu da içerir. MD, TXT veya JSON içe aktarabilirsin.",
    "Notes stay in this browser only. Clearing site data deletes them. JSON backups include trash. Import MD, TXT or JSON."));
  for(const b of ui.fields.querySelectorAll(".btn"))b.classList.add("mini");
  folders.onchange=()=>{showList();open(visible()[0]||null);};
  search.oninput=showList;
  addEventListener("pagehide",flush);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)flush();});
  addEventListener("beforeunload",e=>{if(!flush()){e.preventDefault();e.returnValue=true;}});
  addEventListener("storage",e=>{ if(e.key?.startsWith(prefix)&&!dirty){load();open(notes.get(current?.id)||null);} });
  editor.onkeydown=e=>{
    if(!(e.ctrlKey||e.metaKey))return;
    const key=e.key.toLowerCase();
    if(key==="s"){e.preventDefault();flush();}
    if(["b","i"].includes(key)){e.preventDefault();toolbar.children[key==="b"?2:3].click();}
  };
  load();showList();
  if(!notes.size)add();else open(visible()[0]||null);
}
