import {el,L,button,row,label} from "../tools/ui.js?v=2";

function parseLink(raw){
  if(typeof raw!=="string"||raw.length>3072)return;
  try{
    const url=new URL(raw.trim());
    if(url.protocol!=="https:"||url.username||url.password||url.href.length>3072)return;
    if(url.origin===location.origin&&url.pathname.startsWith("/live/"))return;
    if(/(^|\.)(localhost|local)\.?$|^\[|^\d+\.\d+\.\d+\.\d+\.?$/i.test(url.hostname))return;
    return url;
  }catch{return;}
}

export function startWatch(panel,host,send,next,notify,tabButton){
  const field=el("input",{type:"url",placeholder:"https://…",autocomplete:"off",maxLength:3072,dir:"ltr"});
  const linkCard=el("div",{className:"watch-link",hidden:true});
  const message=el("small",{role:"status"}),error=el("small",{role:"alert"});
  const file=el("input",{type:"file",accept:"video/*"});
  const follow=el("input",{type:"checkbox"});
  const player=el("video",{controls:true,playsInline:true,preload:"metadata",hidden:true});
  const syncNow=button(L("Şimdi eşitle","Sync now"),()=>sync(true));
  const stop=button(L("Videoyu kapat","Close video"),()=>clear(true));
  const controls=row(host?syncNow:el("label",{className:"tick"},follow,L("Oynatmayı eşitle","Follow playback")),stop);
  controls.hidden=true;
  let active="",blob="",last=0,applying=false,closed=false;
  function info(tr,en){message.replaceChildren(L(tr,en));}
  function sync(force){
    if(!host||!active||player.readyState<1||!Number.isFinite(player.currentTime))return;
    const now=performance.now();
    if(!force&&(player.paused||now-last<5000))return;
    if(send("sync",{id:active,time:player.currentTime,paused:player.paused||player.ended,rate:player.playbackRate}))last=now;
  }
  function clear(announce){
    if(announce&&host&&active&&!player.paused){player.pause();sync(true);}
    active="";applying=false;
    player.pause();player.removeAttribute("src");player.load();
    if(blob)URL.revokeObjectURL(blob);
    blob="";file.value="";follow.checked=false;
    controls.hidden=player.hidden=true;message.replaceChildren();
  }
  function open(source,id){
    clear(true);
    active=id;
    if(id==="file")blob=URL.createObjectURL(source);
    player.src=blob||source;
    controls.hidden=player.hidden=false;
    info("Video yükleniyor…","Loading video…");
  }
  function offer(url,id,own){
    // No remote URL is loaded until the recipient explicitly opens it.
    const direct=/\.(mp4|webm|mov|m4v|ogv|m3u8)$/i.test(url.pathname);
    const external=el("a",{href:url.href,target:"_blank",rel:"noopener noreferrer",dir:"auto"},L("Sitede aç ↗","Open site ↗"));
    const load=button(L("Oynatıcıda aç","Open in player"),()=>open(url.href,id),direct);
    linkCard.hidden=false;
    linkCard.replaceChildren(el("strong",{},own?L("Paylaştığın bağlantı","Your shared link"):L("Gelen bağlantı","Shared with you")),
      el("bdi",{dir:"ltr"},url.host),row(...(direct?[load,external]:[external,load])),
      el("small",{},direct?L("Eşitlemek için ikiniz de oynatıcıda açın.","Both of you should open this in the player to sync."):
        L("Film sayfasını sitede aç. Doğrudan video bağlantılarını oynatıcıda deneyebilirsin.",
        "Open movie pages on the site. Try the player for direct video links.")));
  }
  const share=button(L("Bağlantıyı paylaş","Share link"),()=>{
    const url=parseLink(field.value);
    if(!url){error.replaceChildren(L("Geçerli bir HTTPS video veya site bağlantısı gir.","Enter a valid HTTPS video or website link."));return;}
    const id=crypto.randomUUID();
    if(!send("watchLink",{url:url.href,id})){
      error.replaceChildren(L("Paylaşılamadı. Tekrar dene.","Could not share. Try again."));return;
    }
    error.replaceChildren();offer(url,id,true);field.value="";
  },true);
  field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)share.click();};
  next.watchLink=data=>{
    const url=parseLink(data?.url);
    if(!url||typeof data.id!=="string"||!/^[-a-f0-9]{36}$/.test(data.id))return;
    offer(url,data.id,false);notify();
  };
  file.onchange=()=>{if(file.files.length)open(file.files[0],"file");};
  player.onerror=()=>{
    if(!closed&&active)info("Video açılamadı. Dosya biçimini kontrol et veya film sayfasını sitede açıp sekmeyi paylaş.",
      "Could not load this video. Check the format or open the site and share the tab.");
  };
  player.onloadedmetadata=()=>{
    if(!active)return;
    if(host){info("Oynat, duraklat veya ileri sar. Partnerin eşitlemeyi açtığında seni takip eder.",
      "Play, pause or seek. Your partner can follow by enabling sync.");sync(true);}
    else if(follow.checked)send("watchReady",active);
    else info("Aytaç’ın oynatma konumunu takip etmek için eşitlemeyi aç.","Enable sync to follow Aytaç’s playback.");
  };
  if(host){
    for(const event of ["play","pause","seeked","ratechange","ended"])player.addEventListener(event,()=>sync(true));
    player.ontimeupdate=()=>sync(false);
    next.watchReady=id=>{if(active&&active===id)sync(true);};
  }else{
    follow.onchange=()=>{
      if(follow.checked){
        info("Aytaç’ın aynı videoyu açması bekleniyor…","Waiting for Aytaç to open the same video…");
        send("watchReady",active);
      }else message.replaceChildren();
    };
    next.sync=data=>{
      if(!follow.checked||!active||data?.id!==active||player.readyState<1||
        !Number.isFinite(data.time)||data.time<0||typeof data.paused!=="boolean"||
        !Number.isFinite(data.rate)||data.rate<.25||data.rate>4)return;
      const duration=player.duration;
      if(Number.isFinite(duration)&&Math.abs(player.currentTime-data.time)>(data.paused ? .1 : .85))
        player.currentTime=Math.min(duration,data.time);
      if(player.playbackRate!==data.rate)player.playbackRate=data.rate;
      info("Eşitleme açık","Following playback");
      if(data.paused){player.pause();return;}
      if(player.paused&&!applying){
        applying=true;
        const id=active;
        player.play().catch(e=>{
          if(id===active&&follow.checked&&e.name!=="AbortError")info("Devam etmek için videodaki oynat düğmesine dokun.","Tap play on the video to continue.");
        }).finally(()=>{applying=false;});
      }
    };
  }
  panel.append(el("h2",{},L("Birlikte izle","Watch together")),
    label(L("Video veya film sayfası bağlantısı","Video or movie page URL"),field),share,error,linkCard,
    player,controls,message,
    el("details",{className:"watch-source"},el("summary",{},L("Cihazdan video seç","Choose a local video")),
      el("p",{},L("İkiniz de aynı dosyayı seçin. Dosya karşıya gönderilmez.","Choose the same file on both devices. The file stays local.")),file),
    tabButton?el("div",{className:"watch-tab"},tabButton,el("small",{},L(
      "Paylaşma iznin olan videoyu başka bir sekmede aç. O sekmeyi seç ve sekme sesini de işaretle. Paylaşım boyunca karşı taraf kameran yerine sekmeyi görür.",
      "Open a video you may share in another tab. Select the tab and include its audio. It replaces your camera while sharing."))):
      el("small",{},L("Bu tarayıcı sekme paylaşımını desteklemiyor. Doğrudan video bağlantısı veya yerel dosya kullan.",
        "Tab sharing is unavailable in this browser. Use a direct video link or local file.")));
  return ()=>{closed=true;clear(false);};
}
