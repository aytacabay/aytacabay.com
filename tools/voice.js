import {el,L,t,label,row,grid,select,button,hint,showURL,download} from "./ui.js?v=2";

function recorder(ui) {
  let stream,rec,timer,chunks=[],elapsed=0,since=0,bytes=0;
  const clock=el("div",{className:"metric"},"00:00");
  const release=()=>{clearInterval(timer);stream?.getTracks().forEach(track=>track.stop());stream=null;};
  const now=()=>elapsed+(rec?.state==="recording"?Date.now()-since:0);
  const update=()=>{
    const s=Math.floor(now()/1000);
    clock.textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
    if (s>=3600 || bytes>=100*1048576) stop.click();
  };
  const start=button(L("● Kaydet","● Record"),async()=>{
    start.disabled=true;
    ui.reset();
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mimeType=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(x=>MediaRecorder.isTypeSupported(x));
      rec=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
      chunks=[];elapsed=bytes=0;since=Date.now();
      rec.ondataavailable=({data})=>{ if(data.size){chunks.push(data);bytes+=data.size;} };
      rec.onerror=()=>{release();ui.status.replaceChildren(L("Kayıt kesildi.","Recording interrupted."));};
      rec.onstop=()=>{
        release();
        pause.disabled=stop.disabled=true;
        start.disabled=false;
        if(!chunks.length){ui.status.replaceChildren(L("Kayıt alınamadı.","No recording captured."));return;}
        const type=rec.mimeType||chunks[0].type;
        const blob=new Blob(chunks,{type});
        const ext=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm";
        const audio=el("audio",{controls:true});
        showURL(audio,blob);
        ui.result.append(audio,download(blob,"recording-"+Date.now()+"."+ext));
        chunks=[];
      };
      rec.start(500);
      pause.disabled=stop.disabled=false;
      pause.replaceChildren(L("Duraklat","Pause"));
      update();timer=setInterval(update,300);
    } catch {release();start.disabled=false;ui.status.replaceChildren(L("Mikrofon iznini ve cihaz desteğini kontrol et.","Check microphone permission and device support."));}
  },true);
  const pause=button(L("Duraklat","Pause"),()=>{
    if(rec.state==="paused"){since=Date.now();rec.resume();pause.replaceChildren(L("Duraklat","Pause"));}
    else if(rec.state==="recording"){elapsed=now();rec.pause();pause.replaceChildren(L("Devam","Resume"));}
  });
  const stop=button(L("■ Bitir","■ Stop"),()=>{
    if(rec && rec.state!=="inactive"){elapsed=now();rec.stop();updateClock();}
    pause.disabled=stop.disabled=true;
  });
  function updateClock(){clearInterval(timer);const s=Math.floor(elapsed/1000);clock.textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,"0")).join(":");}
  pause.disabled=stop.disabled=true;
  ui.fields.append(clock,row(start,pause,stop),hint("Kayıt sırasında sekmeyi açık tut. En fazla 60 dakika veya 100 MB. Yeni kayıttan önce dosyayı indir.",
    "Keep this tab open. Up to 60 minutes or 100 MB. Download before starting a new recording."));
  addEventListener("pagehide",()=>{stop.click();release();});
}

function speak(ui) {
  if(!window.speechSynthesis){ui.fields.append(hint("Tarayıcı sesli okumayı desteklemiyor.","Speech synthesis is unavailable."));return;}
  const synth=window.speechSynthesis;
  const text=el("textarea",{rows:6,maxLength:20000});
  const voices=select([]);
  const rate=el("input",{type:"range",min:.5,max:2,step:.1,value:1});
  const pitch=el("input",{type:"range",min:.5,max:2,step:.1,value:1});
  let list=[],generation=0,utterance;
  function refresh(){
    const old=list[voices.value]?.voiceURI;
    list=synth.getVoices().filter(v=>v.localService).sort((a,b)=>a.lang.localeCompare(b.lang));
    voices.replaceChildren(...list.map((v,i)=>new Option(v.lang+" · "+v.name,i)));
    voices.selectedIndex=Math.max(0,old?list.findIndex(v=>v.voiceURI===old):list.findIndex(v=>v.lang.startsWith(I18n.lang)));
    if (!list.length) voices.add(new Option(t("Yerel ses bulunamadı","No local voice found"),""));
  }
  refresh();synth.addEventListener("voiceschanged",refresh);
  const end=()=>{generation++;synth.cancel();ui.reset();};
  const start=button(L("▶ Oku","▶ Read"),()=>{
    end();
    const voice=list[voices.value];
    if(!voice || !text.value.trim()) {ui.status.replaceChildren(L("Metin gir ve cihazda yüklü bir ses seç.","Enter text and choose an installed voice."));return;}
    const current=generation;
    const parts=text.value.match(/[\s\S]{1,180}(?:[.!?\s]+|$)|[\s\S]{1,180}/gu)||[];
    function read(i){
      if(current!==generation)return;
      if(i===parts.length){ui.status.replaceChildren(L("Bitti","Done"));return;}
      utterance=new SpeechSynthesisUtterance(parts[i]);
      Object.assign(utterance,{lang:voice.lang,voice,rate:+rate.value,pitch:+pitch.value});
      utterance.onend=()=>read(i+1);
      utterance.onerror=()=>{ if(current===generation)ui.status.replaceChildren(L("Başka bir ses dene.","Try another voice.")); };
      ui.status.textContent=(i+1)+" / "+parts.length;
      synth.speak(utterance);
    }
    synth.resume(); read(0);
  },true);
  ui.fields.append(label(L("Metin","Text"),text),label(L("Cihaz sesleri","Device voices"),voices),
    grid(label(L("Hız","Speed"),rate),label(L("Perde","Pitch"),pitch)),
    row(start,button(L("Duraklat / devam","Pause / resume"),()=>synth.paused?synth.resume():synth.pause()),button(L("Durdur","Stop"),end)),
    hint("Sesler işletim sistemine bağlıdır. Gerekirse cihaz ayarlarından yeni ses indir.","Voices depend on your system. You can install more in device settings."));
  addEventListener("pagehide",end);
}
export function mount(ui,id) { (id==="record"?recorder:speak)(ui); }
