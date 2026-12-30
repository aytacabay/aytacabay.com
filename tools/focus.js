import {el,L,t,label,button,row,grid,select,hint} from "./ui.js?v=2";
import {timer} from "./daily.js?v=2";
import {landscape} from "./scenes.js";

const sounds=[["rain","Yağmur","Rain"],["thunder","Gök gürültüsü","Thunder"],["birds","Kuşlar","Birds"],["fire","Şömine","Fire"],["cafe","Kafe","Café"]];
const presets={cafe:[42,0,0,0,40],fire:[0,0,0,85,0],rain:[68,28,0,0,0],road:[0,0,26,0,0]};
export function mount(ui,id) {
  const tv=id==="ambience";
  const canvas=el("canvas",{width:1280,height:720,ariaLabel:t("Hareketli manzara","Animated landscape")});
  const scenes=select([["cafe","Çalışma kafesi","Study café"],["rain","Yağmurlu pencere","Rainy window"],["road","Sahil yolu","Coastal drive"],["fire","Şömine","Fireplace"]]);
  scenes.value=tv?"fire":"cafe";
  const sliders=sounds.map(()=>el("input",{type:"range",min:0,max:100}));
  let ctx,playing=false,muted=false,timeout,endTime,token=0;
  let moving=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nodes=new Map();
  const levels=sliders.map(()=>el("output"));
  const scene=landscape(canvas);
  const info=el("small",{role:"status"});
  const countdown=el("div",{className:"stack"});
  const screen=el("div",{className:"scene"},canvas);
  const sleep=select([[0,"Süresiz","Unlimited"],[15,"15 dk","15 min"],[30,"30 dk","30 min"],[60,"1 saat","1 hour"],[120,"2 saat","2 hours"]]);
  const sync=()=>{
    sliders.forEach((s,i)=>{
      levels[i].textContent=s.value+"%";
      const ch=nodes.get(i);
      if(ch)ch.gain.gain.setTargetAtTime(muted?0:+s.value/100,ctx.currentTime,.08);
    });
    scene.set(scenes.value,moving);
  };
  const apply=()=>{sliders.forEach((s,i)=>s.value=presets[scenes.value][i]);sync();};
  scenes.onchange=apply;
  sliders.forEach(s=>s.oninput=sync);
  async function load(i) {
    if(nodes.has(i))return;
    const url=new URL("./ambience/"+sounds[i][0]+".mp3",import.meta.url);
    const res=await fetch(url);
    if(!res.ok)throw Error();
    const buffer=await ctx.decodeAudioData(await res.arrayBuffer());
    if(nodes.has(i))return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;
    gain.gain.value=0;
    source.connect(gain);gain.connect(ctx.destination);
    source.start();
    nodes.set(i,{source,gain});sync();
  }
  const listen=button("",async()=>{
    if(playing){stop();return;}
    const task=++token;
    listen.disabled=true;
    try {
      if(!ctx)ctx=new AudioContext();
      await ctx.resume();
      muted=false;playing=true;sync();
      info.replaceChildren(L("Sesler hazırlanıyor…","Loading sounds…"));
      const results=await Promise.allSettled(sounds.map((_,i)=>load(i)));
      if(task!==token)return;
      if(!nodes.size)throw Error();
      info.replaceChildren(...(results.some(r=>r.status==="rejected")?[L("Bazı sesler yüklenemedi.","Some tracks are unavailable.")]:[]));
      listen.replaceChildren(L("Ⅱ Sesi durdur","Ⅱ Pause sound"));
      schedule();
    } catch {stop();info.replaceChildren(L("Ses açılamadı. Bağlantını kontrol et.","Audio unavailable. Check your connection."));}
    finally {listen.disabled=false;}
  },true);
  function stop(){
    ++token;
    playing=false;muted=true;sync();
    ctx?.suspend().catch(()=>{});
    clearTimeout(timeout);
    listen.replaceChildren(L("▶ Sesi aç","▶ Play sound"));
  }
  function schedule(){
    clearTimeout(timeout);endTime=0;
    if(+sleep.value && playing){endTime=Date.now()+sleep.value*60000;timeout=setTimeout(stop,sleep.value*60000);}
  }
  sleep.onchange=schedule;
  const motion=button("",()=>{ moving=!moving;sync();motionLabel(); });
  function motionLabel(){motion.replaceChildren(moving?L("Görüntüyü durdur","Pause scene"):L("Hareketi aç","Animate"));}
  const exit=button("×",exitScreen);
  exit.className="exit-scene";
  exit.ariaLabel=t("Tam ekrandan çık","Exit full screen");
  screen.append(exit);
  let hide;
  function showExit(){
    screen.classList.remove("hide-ui");
    clearTimeout(hide);
    hide=setTimeout(()=>screen.classList.add("hide-ui"),2500);
  }
  screen.onpointermove=screen.onpointerdown=showExit;
  function exitScreen(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    screen.classList.remove("theatre");
    document.body.classList.remove("cinema");
  }
  const full=button(L("⛶ Tam ekran","⛶ Full screen"),async()=>{
    screen.classList.add("theatre");document.body.classList.add("cinema");showExit();
    try {await screen.requestFullscreen();}catch { /* CSS theater for iOS */ }
  });
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)exitScreen();});
  addEventListener("keydown",event=>{if(event.key==="Escape")exitScreen();});
  document.addEventListener("visibilitychange",()=>{if(endTime && Date.now()>=endTime)stop();});
  addEventListener("pagehide",stop);
  apply();motionLabel();stop();
  ui.fields.append(screen,row(listen,full,motion),grid(label(L("Manzara","Scene"),scenes),label(L("Sesi kapat","Sleep timer"),sleep)));
  if(!tv){timer({fields:countdown});ui.fields.append(countdown);}
  const mixer=el("div",{className:"sound-mix"},...sliders.map((s,i)=>label(el("span",{},L(...sounds[i].slice(1))," · ",levels[i]),s)));
  ui.fields.append(el("h2",{},L("Ortam sesleri","Ambient sounds")),mixer,info,
    hint("Sesi başlat, ardından tam ekrana geç. Çıkmak için ekrana dokunup × düğmesine veya Esc tuşuna bas.",
      "Start sound, then enter full screen. Tap to show the exit button or press Esc."),
    el("a",{className:"btn",href:"?tool="+(tv?"timer":"ambience")+"&lang="+I18n.lang},tv?L("Odak sayacına geç","Switch to timer"):L("Sayaçsız ortam","Ambient mode")));
}
