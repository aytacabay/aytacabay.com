import {icon} from "./icons.js?v=2";

export const t = (tr,en) => I18n.lang === "tr" ? tr : en;
export function el(tag,props = {},...children) {
  const node = Object.assign(document.createElement(tag),props);
  node.append(...children.filter(c => c != null));
  return node;
}
export function L(tr,en) {
  const s = el("span", {textContent:t(tr,en)});
  s.dataset.tr = tr;
  s.dataset.en = en;
  return s;
}
I18n.onChange(lang => {
  for (const node of document.querySelectorAll("[data-tr][data-en]")) node.textContent = node.dataset[lang];
});
export const row = (...nodes) => el("div",{className:"row"},...nodes);
export const grid = (...nodes) => el("div",{className:"fields"},...nodes);
export const hint = (tr,en) => el("p",{className:"muted"},L(tr,en));
export const label = (name,control) => el("label",{},name,control);
export const button = (name,onclick,primary = false) => el("button",{type:"button",className:primary?"btn btn-primary":"btn",onclick},name);
export const number = (value,min=0,max=1000000,step="any") => el("input",{type:"number",min,max,step,value,required:true});
export function select(pairs) {
  return el("select",{},...pairs.map(([value,tr,en=tr]) => {
    const option = el("option",{value},t(tr,en));
    if (tr!==en) Object.assign(option.dataset,{tr,en});
    return option;
  }));
}
export const check = (name,input) => el("label",{className:"tick"},input,name);
export const base = file => file.name.replace(/\.[^.]+$/,"") || "file";
export const size = n => n<1024 ? n+" B" : n<1048576 ? (n/1024).toFixed(1)+" KB" : (n/1048576).toFixed(2)+" MB";
export const pause = () => new Promise(resolve => setTimeout(resolve,0));
export class UserError extends Error {}
export function ensure(condition,tr,en) { if (!condition) throw new UserError(t(tr,en)); }

const urls = new WeakMap();
export function showURL(node,blob,attr="src") {
  if (urls.has(node)) URL.revokeObjectURL(urls.get(node));
  if (blob) {
    const url = URL.createObjectURL(blob);
    node[attr] = url;
    urls.set(node,url);
  } else node.removeAttribute(attr);
}
export function download(blob,name) {
  const a = el("a",{download:name,className:"btn save"},L("İndir","Download")," ↓");
  showURL(a,blob,"href");
  const line=row(a,el("span",{className:"filename"},name+" · "+size(blob.size)));
  if (navigator.share && navigator.canShare) {
    const data={files:[new File([blob],name,{type:blob.type})]};
    if (navigator.canShare(data)) line.append(button(L("Paylaş","Share"),async()=>{
      try { await navigator.share(data); }
      catch(e) { if(e.name!=="AbortError") alert(t("Paylaşım açılamadı. İndirmeyi dene.","Unable to share. Try downloading.")); }
    }));
  }
  return line;
}
export function copy(field) {
  const message = el("small",{role:"status"});
  return row(button(L("Kopyala","Copy"),async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      message.replaceChildren(L("Kopyalandı","Copied"));
    } catch {
      field.select();
      message.replaceChildren(L("Seçili metni kopyala.","Copy the selected text."));
    }
    setTimeout(() => message.replaceChildren(),2400);
  }),message);
}

// Keep only the active job and explicitly release every preview and download URL it owned.
export function workspace(host) {
  const fields = el("fieldset");
  const status = el("div",{role:"status",className:"feedback"});
  const result = el("section",{className:"result"});
  const stop = button(L("İptal","Cancel"),() => controller?.abort());
  const bar = el("progress",{max:1});
  const meter = row(bar,stop);
  let controller;
  meter.hidden = true;
  host.append(fields,status,meter,result);
  function reset() {
    result.querySelectorAll("a, audio, video, img").forEach(node => showURL(node,null,node.tagName === "A" ? "href" : "src"));
    result.replaceChildren();
    status.replaceChildren();
    status.classList.remove("error");
  }
  function error(err) {
    reset();
    status.classList.add("error");
    status.textContent = err instanceof UserError ? err.message :
      t("İşlem tamamlanamadı. Dosyayı, biçimi ve tarayıcı desteğini kontrol et.","Could not finish. Check the file, format and browser support.");
  }
  fields.addEventListener("input",() => { if (!controller) reset(); });
  function progress(value) {
    if (Number.isFinite(value)) bar.value = value;
    else bar.removeAttribute("value");
  }
  function action(name,work,cancelable=false) {
    const start = button(name,async () => {
      if (controller) return;
      for (const field of fields.elements) if (!field.reportValidity()) return;
      controller = new AbortController();
      reset();
      const {signal} = controller;
      fields.disabled = true;
      meter.hidden = false;
      stop.hidden = !cancelable;
      progress();
      status.replaceChildren(L("İşleniyor…","Working…"));
      try {
        await pause();
        await work(signal);
        if (!signal.aborted) {
          status.replaceChildren(L("Hazır","Ready"));
          result.querySelector("a")?.focus({preventScroll:true});
          if (result.getBoundingClientRect().bottom > innerHeight) status.scrollIntoView({block:"start"});
        }
      } catch (e) {
        if (!signal.aborted) error(e);
      } finally {
        if (signal.aborted) { reset(); status.replaceChildren(L("İptal edildi.","Canceled.")); }
        fields.disabled = false;
        meter.hidden = true;
        controller = null;
      }
    },true);
    return start;
  }
  return {fields,status,result,reset,error,progress,action};
}

export function picker(accept,caption,onPick,multiple=false,order=false) {
  const file = el("input",{type:"file",accept,multiple});
  const text = el("strong",{},caption);
  const zone = el("label",{className:"drop"},file,icon("upload",28),text,
    hint("Dosya seç veya buraya bırak","Choose files or drop them here"));
  const list = el("div",{className:"file-list"});
  const wrap = el("div",{},zone,list);
  let files = [], version = 0;
  function refresh() {
    list.replaceChildren();
    const update = () => wrap.dispatchEvent(new Event("input",{bubbles:true}));
    if (order && files.length <= 60) {
      files.forEach((f,i) => {
        function move(step) {
          if (step) files.splice(i+step,0,...files.splice(i,1));
          else files.splice(i,1);
          update();
          refresh();
        }
        const controls = [[-1,"↑",t("Yukarı","Up")],[1,"↓",t("Aşağı","Down")],[0,"×",t("Kaldır","Remove")]]
          .map(([step,mark,title]) => el("button",{type:"button",title,ariaLabel:title+" "+f.name,
            disabled:i+step<0 || i+step>=files.length,onclick:()=>move(step)},mark));
        list.append(row(el("span",{className:"filename"},f.name),...controls));
      });
    } else if (files.length) {
      list.append(el("small",{className:"filename"},(files.length>1 ? files.length+t(" dosya"," files") : files[0].name)
        +" · "+size(files.reduce((n,f)=>n+f.size,0))));
    }
    const token = ++version;
    onPick(files.slice(),() => token === version);
  }
  function choose(items) {
    if (!items.length || file.disabled || file.matches(":disabled")) return;
    files = Array.from(items).slice(0,multiple?undefined:1);
    file.value = "";
    wrap.dispatchEvent(new Event("input",{bubbles:true}));
    refresh();
  }
  file.onchange = () => choose(file.files);
  zone.ondragover = event => { event.preventDefault(); zone.classList.add("over"); };
  zone.ondragleave = () => zone.classList.remove("over");
  zone.ondrop = event => { event.preventDefault(); zone.classList.remove("over"); choose(event.dataTransfer.files); };
  return wrap;
}

export function checkFiles(files,limit=60,mb=100) {
  ensure(files.length,"Önce dosya seç.","Choose a file first.");
  ensure(files.length<=limit && files.reduce((s,f)=>s+f.size,0)<=mb*1048576,
    "En fazla "+limit+" dosya ve toplam "+mb+" MB seç.","Choose up to "+limit+" files totaling up to "+mb+" MB.");
}
export async function archive(entries,compress=false) {
  const {zip} = await import("./vendor/zip.mjs");
  const data = Object.create(null);
  for (const [i,[name,blob]] of entries.entries()) {
    // Prefix each name and remove any directory components.
    data[(i+1)+"-"+name.replace(/[/\\:\x00-\x1F]/g,"_")] = new Uint8Array(await blob.arrayBuffer());
  }
  return new Promise((resolve,reject) => zip(data,{level:compress?6:0},(err,out) =>
    err ? reject(err) : resolve(new Blob([out],{type:"application/zip"}))));
}
export async function bitmap(file) {
  ensure(file && !/svg/i.test(file.type),"Bir fotoğraf seç.","Choose a photo.");
  try {
    let image;
    try { image=await createImageBitmap(file); }
    catch (e) {
      if (!/hei[cf]/i.test(file.type) && !/\.hei[cf]$/i.test(file.name)) throw e;
      const {heicTo}=await import("./vendor/heic.mjs");
      image=await heicTo({blob:file,type:"bitmap"});
    }
    if (image.width*image.height>50000000) { image.close(); throw Error(); }
    return image;
  } catch {
    throw new UserError(t("Bu fotoğraf açılamadı. JPG, PNG veya WebP dene (en fazla 50 MP).","Cannot read this photo. Try JPG, PNG or WebP up to 50 MP."));
  }
}
export function encode(canvas,mime="image/png",quality=.9) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== mime) return reject(new UserError(t("Boyutu küçült veya farklı bir biçim seç.","Reduce dimensions or try another format.")));
    resolve(blob);
  },mime,quality));
}
