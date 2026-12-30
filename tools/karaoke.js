import {el,L,t,label,row,grid,check,button,hint} from "./ui.js?v=2";
import {expand} from "./stage.js";

function parse(text){
  const timed=[],plain=[];
  for(const line of text.split(/\r?\n/)){
    const pattern=/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g;
    const words=line.replace(pattern,"").trim();
    if(!words || /^\[\w+:.*\]$/.test(words))continue;
    plain.push(words);
    for(const [,m,s,f] of line.matchAll(pattern)){
      timed.push({time:+m*60+Number(s)+Number("0."+(f||"0")),words});
    }
  }
  return timed.length?timed.sort((a,b)=>a.time-b.time):plain.map(words=>({words}));
}
export function mount({fields}){
  const file=el("input",{type:"file",accept:"audio/*,.mp3,.m4a,.wav,.ogg,.flac"});
  const lyrics=el("input",{type:"file",accept:".txt,.lrc,text/plain"});
  const name=el("small"),input=el("textarea",{rows:4,maxLength:100000,spellcheck:false});
  const player=el("audio",{controls:true,preload:"metadata"});
  const stage=el("div",{className:"sing-stage"});
  const words=el("h2"),next=el("p"),badge=el("strong"),feedback=el("small",{role:"status"});
  const duet=el("input",{type:"checkbox"}),reduce=el("input",{type:"checkbox"});
  const micLevel=el("input",{type:"range",min:0,max:150,value:90});
  const speed=el("input",{type:"range",min:70,max:130,value:100,step:5});
  const speedText=el("output",{textContent:"1.00×"});
  const takes=el("div",{className:"stack"});
  let lines=[],index=0,timed=false,ctx,source,dry,side,voice,stream,recorder,bus,limit,request=0;
  const back=button(L("← Önceki","← Previous"),()=>move(-1));
  const forward=button(L("Sonraki →","Next →"),()=>move(1));
  const write=button(L("Satırı işaretle","Mark line"),mark);
  const save=button(L("LRC indir","Save LRC"),download);
  const record=button("",capture,true);
  const supported=!!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.AudioContext);
  const notify=(...args)=>feedback.replaceChildren(...(args.length?[L(...args)]:[]));
  function paint(){
    words.textContent=lines[index]?.words || (lines.length?"♪":t("Sözlerini ekle","Add your lyrics"));
    next.textContent=lines[index+1]?.words||"";
    badge.textContent=(duet.checked && index>=0?t("Solist ","Singer ")+(1+index%2)+" · ":"")+(lines.length?(index+1)+" / "+lines.length:"Karaoke");
    stage.classList.toggle("second-voice",duet.checked && index%2===1);
    back.disabled=index<=0;forward.disabled=index+1>=lines.length;
    save.disabled=!lines.length || !lines.every(l=>l.time!=null);
    write.disabled=!lines.length||!player.src||timed;
  }
  function follow(force=false){
    if(!timed)return;
    let lo=0,hi=lines.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(lines[mid].time<=player.currentTime+.02)lo=mid+1;else hi=mid;
    }
    if(index!==lo-1||force){index=lo-1;paint();}
  }
  function read(){
    lines=parse(input.value);index=0;timed=lines[0]?.time!=null;
    if(timed)follow(true);else paint();
  }
  function move(d){
    index= Math.min(lines.length-1,Math.max(0,index+d));
    if(timed&&player.src)player.currentTime=lines[index].time;
    paint();
  }
  function mark(){
    const now=Math.floor(player.currentTime*100);
    if(index>0 && (lines[index-1].time==null || now<=Math.round(lines[index-1].time*100))){
      notify("Satırları ilk satırdan başlayarak sırayla işaretle.","Mark each line in order, starting with the first.");return;
    }
    lines[index].time=now/100;
    if(index<lines.length-1){move(1);notify();}
    else{
      timed=true;follow(true);
      notify("Sözler eşleşti. LRC dosyanı indirebilirsin.","Lyrics synced. You can save the LRC file.");
    }
  }
  function download(){
    const pad=n=>String(n).padStart(2,"0");
    const text=lines.map(({time,words})=>{
      const ticks=Math.round(time*100);
      return "["+pad(Math.floor(ticks/6000))+":"+pad(Math.floor(ticks/100)%60)+"."+pad(ticks%100)+"]"+words;
    }).join("\n");
    const href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
    el("a",{href,download:"karaoke.lrc"}).click();setTimeout(()=>URL.revokeObjectURL(href),5000);
  }
  file.onchange=()=>{
    const song=file.files[0];if(!song)return;
    player.pause();
    if(player.src)URL.revokeObjectURL(player.src);
    name.textContent=song.name;
    player.src=URL.createObjectURL(song);player.defaultPlaybackRate=speed.value/100;
    notify();read();recordLabel();
  };
  lyrics.onchange=async()=>{
    const f=lyrics.files[0];if(!f)return;
    if(f.size>100000){notify("Söz dosyası en fazla 100 KB olabilir.","Lyrics file limit is 100 KB.");return;}
    try{input.value=await f.text();read();notify();}catch{notify("Dosya okunamadı.","Could not read file.");}
  };
  input.oninput=read;
  speed.oninput=()=>{
    player.defaultPlaybackRate=player.playbackRate=speed.value/100;
    speedText.textContent=player.playbackRate.toFixed(2)+"×";
  };
  player.ontimeupdate=()=>follow();
  player.onseeked=()=>follow();
  duet.onchange=paint;
  I18n.onChange(paint);
  player.onerror=()=>{stop();notify("Ses açılamadı. Desteklenen bir dosya seç.","Can't play audio. Choose a supported file.");};
  function graph(){
    if(!ctx){
      ctx=new AudioContext();
      source=ctx.createMediaElementSource(player);
      dry=ctx.createGain();side=ctx.createGain();side.gain.value=0;
      const split=ctx.createChannelSplitter(2),invert=ctx.createGain();
      invert.gain.value=-1;
      source.connect(dry);source.connect(split);
      split.connect(side,0);split.connect(invert,1);invert.connect(side);
      dry.connect(ctx.destination);side.connect(ctx.destination);
    }
    return ctx.resume();
  }
  player.onplay=()=>ctx?.resume().catch(()=>{});
  reduce.onchange=async()=>{
    try{
      await graph();
      dry.gain.setTargetAtTime(reduce.checked ? .18:1,ctx.currentTime,.03);
      side.gain.setTargetAtTime(reduce.checked ? .58:0,ctx.currentTime,.03);
    }catch{reduce.checked=false;notify("Bu tarayıcıda vokal azaltılamadı.","Vocal reduction unavailable.");}
  };
  micLevel.oninput=()=>{if(voice)voice.gain.value=micLevel.value/100;};
  function recordLabel(){
    record.replaceChildren(recorder?L("■ Kaydı bitir","■ Finish take"):L("● Performansı kaydet","● Record take"));
    record.disabled=!supported||!player.src;
  }
  function release(){
    clearTimeout(limit);
    stream?.getTracks().forEach(track=>track.stop());stream=null;
    if(bus){dry.disconnect(bus);side.disconnect(bus);voice?.disconnect();bus.stream.getTracks().forEach(t=>t.stop());bus=null;voice=null;}
    file.disabled=false;
  }
  function stop(){
    ++request;
    if(recorder?.state==="recording"){recorder.stop();player.pause();}
    release();
    if(!recorder)recordLabel();
  }
  player.onended=stop;
  player.onpause=()=>{if(recorder?.state==="recording")stop();};
  async function capture(){
    if(recorder){stop();return;}
    const ticket=++request;
    record.disabled=file.disabled=true;notify("Mikrofon izni bekleniyor…","Waiting for microphone permission…");
    try{
      await graph();
      if(ticket!==request)return;
      const mic=await navigator.mediaDevices.getUserMedia({audio:true});
      if(ticket!==request){mic.getTracks().forEach(track=>track.stop());return;}
      stream=mic;
      bus=ctx.createMediaStreamDestination();
      dry.connect(bus);side.connect(bus);
      voice=ctx.createGain();micLevel.oninput();
      ctx.createMediaStreamSource(mic).connect(voice).connect(bus);
      const chunks=[],take=new MediaRecorder(bus.stream);
      take.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      take.onstop=()=>{
        release();recorder=null;recordLabel();
        if(!chunks.length){notify("Kayıt alınamadı.","No recording captured.");return;}
        const mime=chunks[0].type||take.mimeType;
        const blob=new Blob(chunks,{type:mime}),href=URL.createObjectURL(blob);
        const ext=mime.includes("mp4")?"mp4":mime.includes("ogg")?"ogg":"webm";
        const clip=el("div",{className:"stack"},el("audio",{controls:true,src:href}),
          row(el("a",{className:"btn save",href,download:"karaoke-"+Date.now()+"."+ext},L("Kaydı indir","Save take")),
          button(L("Kaldır","Remove"),()=>{clip.querySelector("audio").pause();clip.remove();URL.revokeObjectURL(href);})));
        takes.prepend(clip);
        notify("Kaydın hazır. Sayfadan ayrılmadan önce indir.","Take ready. Save it before leaving.");
      };
      mic.getAudioTracks()[0].onended=stop;
      take.onerror=stop;
      if(player.ended)player.currentTime=0;
      take.start(1000);recorder=take;
      limit=setTimeout(stop,600000);
      recordLabel();notify("● Kayıt sürüyor","● Recording");
      await player.play();
    }catch{
      if(ticket!==request)return;
      stop();notify("Mikrofon iznini ve dosyayı kontrol et.","Check microphone access and your track.");
    }
  }
  addEventListener("pagehide",()=>{stop();player.pause();ctx?.suspend().catch(()=>{});});
  const picker=(control,tr,en,extra)=>el("label",{className:"drop"},control,el("strong",{},L(tr,en)),extra);
  stage.append(badge,words,next,player,row(back,forward,write),row(record,expand(stage)),feedback);
  fields.append(grid(picker(file,"Altyapı seç","Choose audio",name),picker(lyrics,"Söz dosyası seç","Choose lyrics","LRC / TXT")),
    label(L("Şarkı sözleri · Her satıra bir dize","Lyrics · One line at a time"),input),
    row(check(L("Düet","Duet"),duet),check(L("Vokali azalt","Reduce vocals"),reduce),save),
    stage,takes,grid(label(el("span",{},L("Hız ","Speed "),speedText),speed),label(L("Mikrofon seviyesi","Mic level"),micLevel)),
    hint("LRC sözleri otomatik ilerler. Düz metinde her dize başladığında Satırı işaretle’ye dokun. Düette satırlar iki solist arasında değişir.",
      "LRC lyrics advance automatically. With plain text, tap Mark line as each line starts. Duets alternate singers by line."),
    hint("Vokal azaltma stereo kaydın ortasındaki sesleri kısar. Sonuç kayda göre değişir. Kayıt için kulaklık tak. Duraklatınca veya 10 dakika sonunda kayıt biter. Dosyalar cihazında kalır.",
      "Vocal reduction lowers centered sounds in stereo tracks. Results vary. Wear headphones to record. Pausing or reaching 10 minutes ends the take. Files stay on this device."));
  if(!supported)notify("Tarayıcın kaydı desteklemiyor.","Recording is unavailable in this browser.");
  recordLabel();paint();
}
