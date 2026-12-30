import {L,t,el,button,hint,row} from "./ui.js?v=2";
const panel=document.getElementById("install");
let prompt;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();prompt=event;});
const info=el("details",{},el("summary",{},L("Ana ekrana ekle","Add to home screen")),
  hint("iPhone’da Safari’nin Paylaş menüsünden Ana Ekrana Ekle’yi seç. Android’de tarayıcı menüsünden uygulamayı yükle.",
    "On iPhone, use Safari’s Share menu and tap Add to Home Screen. On Android use Install app in the browser menu."));
const offline=el("small",{role:"status"});
const get=button(L("Çevrimdışı indir","Download offline"),async()=>{
  get.disabled=true;
  const report=msg=>offline.textContent=msg;
  try {
    const reg=await navigator.serviceWorker.ready;
    const channel=new MessageChannel();
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(reject,240000);
      channel.port1.onmessage=({data})=>{
        if (data.progress) { report(data.progress); return; }
        clearTimeout(timer);
        if(data.ok) resolve(); else reject();
      };
      reg.active.postMessage("download",[channel.port2]);
    });
    report(t("Araçlar çevrimdışı hazır.","Tools ready offline."));
  } catch {
    report(t("İndirme tamamlanamadı. Bağlantını ve boş alanı kontrol et.","Check network and free space, then retry."));
  } finally { get.disabled=false; }
});
info.addEventListener("toggle",async()=>{
  if (info.open && prompt) { await prompt.prompt(); prompt=null; }
});
panel.append(row(info,get),hint("Çevrimdışı paket yaklaşık 30 MB. Güncel kurlar ve dış bağlantılar internet ister.",
  "Offline pack is about 30 MB. Fresh rates and external links require a connection."),offline);
get.disabled=true;
if("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready)
    .then(()=>get.disabled=false).catch(()=>offline.replaceChildren(L("Çevrimdışı mod açılamadı.","Offline mode unavailable.")));
} else get.hidden=true;
