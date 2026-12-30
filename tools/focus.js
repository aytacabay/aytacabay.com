import {el,L,t,label,button,row,grid,select,check,hint} from "./ui.js?v=2";
import {timer} from "./daily.js?v=3";
import {landscape} from "./scenes.js?v=3";
import {sounds,mixer} from "./soundscape.js?v=3";

const scenes=[
  ["cafe","Çalışma kafesi","Study café","rain",{rain:42,cafe:40}],
  ["rain","Yağmurlu pencere","Rainy window","rain",{rain:60,thunder:54,rumble:22}],
  ["storm","Fırtınalı şehir","City storm","storm",{rain:63,thunder:83,rumble:58,wind:28}],
  ["road","Sahil yolu","Coastal drive","clear",{birds:26,sea:42}],
  ["fire","Şömine","Fireplace","clear",{fire:85}],
  ["snow","Karlı dağ evi","Snowy cabin","snow",{wind:31,fire:68}],
  ["forest","Orman gölü","Forest lake","leaves",{birds:58,brook:43,wind:19}],
  ["aurora","Kuzey ışıkları","Northern lights","clear",{wind:28,brown:24,crickets:14}],
  ["coast","Gün batımında deniz","Sunset shore","clear",{sea:84,wind:18}],
  ["train","Tren yolculuğu","Train ride","fog",{train:62,rain:24}]
];
const weather=[
  ["clear","Efekt yok","No effect"],["rain","Yağmur","Rain"],["storm","Fırtına","Storm"],
  ["snow","Kar","Snow"],["fog","Sis","Fog"],["leaves","Sonbahar yaprakları","Autumn leaves"]
];
const key="aytacabay.focus.v1";
export function mount(ui,id) {
  let tv=id==="ambience",settings={};
  try {settings=JSON.parse(localStorage.getItem(key))||{};}catch{}
  function save(patch){
    settings={...settings,...patch};
    try{localStorage.setItem(key,JSON.stringify(settings));}catch{}
  }
  const canvas=el("canvas",{width:1280,height:720,ariaLabel:t("Hareketli manzara","Animated landscape")});
  const screen=el("div",{className:"scene"},canvas);
  const scene=landscape(canvas);
  const view=select(scenes),sky=select(weather);
  view.value=scenes.some(s=>s[0]===settings.scene)?settings.scene:tv?"fire":"cafe";
  const sleep=select([[0,"Süresiz","Unlimited"],[15,"15 dk","15 min"],[30,"30 dk","30 min"],[60,"1 saat","1 hour"],[120,"2 saat","2 hours"]]);
  const info=el("small",{role:"status"});
  info.className="mix-status";
  const audio=mixer(state=>{
    if(state==="unavailable")play(false);
    const message={
      unavailable:["Sesler yüklenemedi. Yeniden dene.","Could not load sounds. Try again."],
      loading:["Sesler hazırlanıyor…","Loading sounds…"],
      error:["Bazı sesler yüklenemedi.","Some tracks are unavailable."],
      silent:["Ses düzeyini yükselt.","Turn up a sound to listen."]
    }[state];
    info.replaceChildren(...(message?[L(...message)]:[]));
  });
  const range=()=>el("input",{type:"range",min:0,max:100,step:1});
  const master=range(),volume=el("output");
  master.value=settings.volume??80;
  const sliders=sounds.map(()=>range()), levels=sliders.map(()=>el("output"));
  const mixes=settings.mixes||{};
  const link=el("input",{type:"checkbox",checked:settings.link!==false});
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let moving=!reduced.matches && settings.motion!==false;
  let playing=false,timeout,endTime=0,hide,serial=0;
  const listen=button("",()=>play(!playing),true);
  const quick=button("",()=>play(!playing));
  function describe(){
    for(const b of [listen,quick])b.replaceChildren(playing?L("Ⅱ Sesi durdur","Ⅱ Pause sound"):L("▶ Sesi aç","▶ Play sound"));
  }
  function schedule(){
    clearTimeout(timeout);
    endTime=0;
    if(+sleep.value && playing){
      endTime=Date.now()+sleep.value*60000;
      timeout=setTimeout(()=>play(false),sleep.value*60000);
    }
  }
  async function play(enabled){
    if(enabled===playing)return;
    const ticket=++serial;
    playing=enabled;
    describe(); schedule();
    if(!playing){audio.stop();info.replaceChildren();return;}
    try{await audio.play();}
    catch{
      if(ticket!==serial)return;
      play(false);
      info.replaceChildren(L("Ses açılamadı. Tekrar dene.","Unable to play. Try again."));
    }
  }
  function sync(){
    const values={};
    sliders.forEach((s,i)=>{
      levels[i].textContent=s.value+"%";
      values[sounds[i][0]]=+s.value;
    });
    volume.textContent=master.value+"%";
    audio.sync(values,+master.value);
    return values;
  }
  function remember(){
    mixes[view.value]={sky:sky.value,values:sync()};
    save({mixes,scene:view.value,volume:+master.value});
  }
  function draw(){scene.set(view.value,moving,sky.value);}
  function apply(){
    const preset=scenes.find(s=>s[0]===view.value);
    const mix=mixes[view.value];
    sky.value=mix?.sky??preset[3];
    sliders.forEach((s,i)=>s.value=(mix?.values??preset[4])[sounds[i][0]]??0);
    sync();draw();save({scene:view.value});
  }
  view.onchange=apply;
  sky.onchange=()=>{draw();remember();};
  sleep.onchange=schedule;
  for(const slider of [...sliders,master]){
    slider.oninput=sync;slider.onchange=remember;
  }
  const counter=el("div",{className:"stack focus-panel",hidden:tv});
  const clock=timer({fields:counter,screen,settings,save,onRun:running=>{if(link.checked)play(running);}});
  link.onchange=()=>{
    save({link:link.checked});
    if(link.checked && clock.running)play(true);
  };
  counter.append(check(L("Sesleri sayaçla başlat ve durdur","Start and stop sound with the timer"),link));
  const mode=button("",()=>{
    tv=!tv;counter.hidden=tv;
    ui.switchMode(tv?"ambience":"timer");
    clock.paint();modeLabel();
    if(!tv)counter.scrollIntoView({block:"nearest"});
  });
  function modeLabel(){mode.replaceChildren(tv?L("Sayacı göster","Show timer"):L("Ortam TV","Ambient TV"));}
  mode.hidden=!ui.switchMode;
  const motion=button("",()=>{moving=!moving;save({motion:moving});draw();motionLabel();});
  function motionLabel(){motion.replaceChildren(moving?L("Görüntüyü durdur","Pause scene"):L("Hareketi aç","Animate"));}
  reduced.onchange=()=>{moving=!reduced.matches && settings.motion!==false;draw();motionLabel();};
  const exit=button("×",exitScreen);
  exit.className="exit-scene";
  exit.ariaLabel=t("Tam ekrandan çık","Exit full screen");
  I18n.onChange(()=>{
    exit.ariaLabel=t("Tam ekrandan çık","Exit full screen");
    canvas.ariaLabel=t("Hareketli manzara","Animated landscape");
  });
  quick.className="quick-audio";
  screen.append(exit,quick);
  function showExit(){
    screen.classList.remove("hide-ui");
    clearTimeout(hide);
    hide=setTimeout(()=>screen.classList.add("hide-ui"),3200);
  }
  screen.onpointermove=screen.onpointerdown=screen.onfocusin=showExit;
  function exitScreen(){
    if(document.fullscreenElement===screen)document.exitFullscreen().catch(()=>{});
    screen.classList.remove("theatre","hide-ui");
    document.body.classList.remove("cinema");
    clearTimeout(hide);
  }
  const full=button(L("⛶ Tam ekran","⛶ Full screen"),async()=>{
    screen.classList.add("theatre");document.body.classList.add("cinema");showExit();
    try {await screen.requestFullscreen();}catch { /* CSS theater for iOS */ }
  });
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)exitScreen();});
  addEventListener("keydown",event=>{if(event.key==="Escape")exitScreen();});
  document.addEventListener("visibilitychange",()=>{if(endTime && Date.now()>=endTime)play(false);});
  addEventListener("pagehide",()=>{exitScreen();play(false);});
  apply();motionLabel();modeLabel();describe();
  const mix=el("div",{className:"sound-mix"},...sliders.map((s,i)=>label(el("span",{className:"mix-level"},L(...sounds[i].slice(1)),levels[i]),s)));
  const restore=button(L("Sahneyi sıfırla","Reset scene"),()=>{delete mixes[view.value];apply();});
  const controls=row(listen,full,motion,mode);
  controls.classList.add("scene-controls");
  const options=grid(label(L("Manzara","Scene"),view),label(L("Hava efekti","Weather effect"),sky),label(L("Ses süresi","Sleep timer"),sleep));
  options.classList.add("scene-options");
  ui.fields.append(counter,screen,controls,info,options,
    row(el("h2",{},L("Ortam sesleri","Ambient sounds")),restore),
    label(el("span",{className:"mix-level"},L("Genel ses","Master volume"),volume),master),mix,
    hint("Her manzaranın ses ve hava ayarları bu tarayıcıda saklanır. Sayaç için sekmeyi açık tut.",
      "Each scene’s mix and weather are saved in this browser. Keep the tab open for the timer."));
}
