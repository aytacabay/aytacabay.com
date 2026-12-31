import {el,L,t,button,row,label} from "../tools/ui.js?v=2";
import {icon} from "../tools/icons.js?v=2";
import {owner,rpc} from "./access.js";
import {startExtras} from "./together.js?v=5";

const root=document.getElementById("screen"),warning=document.getElementById("warning");
const back=document.getElementById("back");
const local=el("video",{autoplay:true,muted:true,playsInline:true});
const remote=el("video",{autoplay:true,playsInline:true});
const human=(tr,en)=>el("p",{},L(tr,en));
const title=(tr,en)=>el("h1",{},L(tr,en));
const tag=(tr,en)=>el("span",{className:"seal"},L(tr,en));
const show=(...nodes)=>{root.classList.remove("lobby","focused");root.replaceChildren(...nodes);warning.replaceChildren();};
const alertUser=(tr,en)=>warning.replaceChildren(L(tr,en));
const mainButton=(tr,en,f)=>button(L(tr,en),f,true);
// Guests can reload or open the page in Safari until they actually request entry.
// The query identifies the guest flow even if a messaging app drops the fragment.
const guestRoute=new URLSearchParams(location.search).has("join");
const host=!guestRoute&&!location.hash;
const validInvite=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.[a-f0-9]{64}$/;
function inviteLink(fragment){
  const url=new URL("./",location.href);
  url.searchParams.set("lang",I18n.lang);
  url.searchParams.set("join",fragment.slice(0,8));
  url.hash=fragment;
  return url.href;
}
function forgetInvite(){
  if(host||!location.hash)return;
  try{history.replaceState(null,"",location.pathname+"?lang="+I18n.lang+"&join="+(roomId?.slice(0,8)||""));}
  catch{/* A page being unloaded can no longer update its history. */}
}
function missingInvite(){
  const field=el("input",{type:"url",dir:"ltr",autocomplete:"off",placeholder:"https://…"});
  const submit=mainButton("Daveti aç","Open invitation",()=>{
    try{
      const url=new URL(field.value.trim()),fragment=url.hash.slice(1);
      const base=new URL("./",location.href).pathname;
      if(url.origin===location.origin&&[base,base+"index.html"].includes(url.pathname)&&validInvite.test(fragment)){
        history.replaceState(null,"",inviteLink(fragment));
        submit.disabled=true;
        init().catch(fail);return;
      }
    }catch{/* Show the same error for malformed and incomplete links. */}
    alertUser("Davet bağlantısının tamamını kopyala.","Copy the entire invitation link.");
  });
  show(title("Davet bağlantısı eksik","Incomplete invitation"),
    human("QR kodu tekrar okut veya daveti gönderen kişiden tam bağlantıyı alıp buraya yapıştır.",
      "Scan the QR code again or paste the complete link from your host."),
    label(L("Davet bağlantısı","Invitation link"),field),submit);
}
function language(){
  back.replaceChildren("← ",L("Eğlence","Play"));
  back.href="../tools/games.html?lang="+I18n.lang;
}
language();I18n.onChange(language);

const encoder=new TextEncoder(),decoder=new TextDecoder();
const hex=data=>Array.from(data,x=>x.toString(16).padStart(2,"0")).join("");
const random=n=>crypto.getRandomValues(new Uint8Array(n));
let key,proof,roomId,clientKey,token;
let stream,pc,channel,sender,screenTrack,stopExtras,videoCheck,releaseDisplay;
let closed=false,started=false,active=false,phase="",pollTask,countdown,deadline,disconnect,expiredAt;
let cameraFacing="user",failures=0,refreshAt=0;
const stop=tracks=>tracks?.getTracks().forEach(track=>track.stop());

async function credentials(secret){
  const raw=Uint8Array.from(secret.match(/../g),n=>parseInt(n,16));
  key=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
  proof=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode("invite:"+roomId+":"+secret))));
}
// The fragment key never enters the API. Authenticate phase and room along with the message.
const params=(type,iv)=>({name:"AES-GCM",iv,additionalData:encoder.encode(roomId+":"+type)});
async function seal(type,data){
  const iv=random(12);
  const bytes=await crypto.subtle.encrypt(params(type,iv),key,encoder.encode(JSON.stringify(data)));
  return btoa(String.fromCharCode(...iv,...new Uint8Array(bytes)));
}
async function open(type,data){
  const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0));
  return JSON.parse(decoder.decode(await crypto.subtle.decrypt(params(type,bytes.slice(0,12)),key,bytes.slice(12))));
}

async function call(op,values={}){
  if(closed)throw Error("closed");
  if(host&&Date.now()>refreshAt){
    const session=await AytaStore.verifiedSession();
    if(!session)throw Error("denied");
    token=session.access_token;refreshAt=Date.now()+240000;
  }
  const args={room_id:roomId,client_key:clientKey,...values};
  let reply;
  try{reply=await rpc(op,args,token);}
  catch(error){
    if(!host||error.message!=="room 401"||closed)throw error;
    const session=await AytaStore.verifiedSession();
    if(!session||closed)throw Error("denied");
    token=session.access_token;refreshAt=Date.now()+240000;
    reply=await rpc(op,args,token);
  }
  if(closed){
    if(op==="create"||op==="join")rpc("close",{room_id:roomId,client_key:clientKey},token,true).catch(()=>{});
    throw Error("closed");
  }
  if(reply.state==="closed"||reply.state==="denied")throw Error("denied");
  return reply;
}
function finish(tr="Görüşme sona erdi.",en="The call has ended."){
  if(closed)return;
  closed=true;proof=key=null;
  clearTimeout(videoCheck);
  forgetInvite();
  clearTimeout(pollTask);clearTimeout(disconnect);clearTimeout(deadline);clearInterval(countdown);
  if(started)rpc("close",{room_id:roomId,client_key:clientKey},token,true).catch(()=>{});
  stop(stream);releaseDisplay?.();channel?.close();pc?.close();stopExtras?.();
  local.srcObject=remote.srcObject=null;
  root.classList.remove("in-call");
  show(title(tr,en),host&&token?mainButton("Özel Odam","My private room",()=>location.reload()):"");
}
function fail(e){
  if(e?.message==="denied"&&!host&&!started){
    finish("Davet artık geçerli değil","Invitation unavailable");
    root.append(human("Davet kullanılmış, süresi dolmuş veya oda kapatılmış olabilir. İstek gönderdiysen ilk sekmeye dön. Aksi halde yeni bir davet iste.",
      "The invitation may be used, expired or closed. If you already requested entry, return to that tab. Otherwise ask for a new invitation."));
    return;
  }
  if(e?.message==="denied"&&started&&!pc){
    return host?finish("Davet sona erdi.","Invitation ended."):
      finish("Görüşme başlamadan oda kapandı.","The room closed before the call started.");
  }
  if(e?.message==="denied")return finish("Oda kapalı veya davet geçersiz.","Room closed or invalid invitation.");
  finish("Bağlantı kurulamadı. Yeni bir davetle tekrar dene.","Could not connect. Try a new invitation.");
}
function leave(tr="Görüşmeyi bitir",en="End call"){
  const btn=button(L(tr,en),()=>finish());btn.classList.add("stop");return btn;
}
addEventListener("pagehide",()=>finish());
back.onclick=e=>{if(started&&!closed&&!confirm(t("Görüşme kapatılsın mı?","End this session?")))e.preventDefault();};
addEventListener("pageshow",event=>{if(event.persisted)location.reload();});

async function capture(video){
  const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},
    video:video?{facingMode:"user",width:{ideal:960},height:{ideal:540}}:false});
  if(closed){stop(media);return;}
  stream=media;
  local.muted=true;local.srcObject=stream;
}
const isFront=track=>track?.readyState==="live"&&(track.getSettings().facingMode||cameraFacing)==="user";
function updatePreview(){
  if(closed)return;
  const video=stream.getVideoTracks()[0];
  local.classList.toggle("self",active);
  local.classList.toggle("mirror",isFront(video));
  local.hidden=!video?.enabled||video.readyState==="ended";
  if(!local.hidden&&local.isConnected)local.play().catch(()=>{});
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden||closed)return;
  if(stream)updatePreview();
  if(active&&remote.paused)playIncoming();
});
const cleanText=(text,limit)=>text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,"").trim().slice(0,limit);
function setup(initialName="",initialNote="",withVideo=true){
  const name=el("input",{maxLength:28,autocomplete:"off",dir:"auto",value:initialName});
  const note=el("input",{maxLength:80,autocomplete:"off",dir:"auto",value:initialNote});
  const video=el("input",{type:"radio",name:"mode",value:"video",checked:withVideo});
  const audio=el("input",{type:"radio",name:"mode",value:"voice",checked:!withVideo});
  const modes=el("fieldset",{className:"call-modes"},
    el("legend",{},L("Görüşme türü","Call type")),
    el("div",{},el("label",{},video,icon("film",20),L("Görüntülü","Video")),
      el("label",{},audio,icon("mic",20),L("Yalnızca ses","Voice only"))));
  const proceed=mainButton("Devam","Continue",prepare);
  proceed.classList.add("continue");
  proceed.append(icon("arrow",20));
  async function prepare(){
    if(proceed.disabled)return;
    const guestName=cleanText(name.value,28);
    if(!host&&!guestName){
      alertUser("Önce adını yaz.","Enter your name first.");name.focus();return;
    }
    name.disabled=modes.disabled=proceed.disabled=true;
    warning.replaceChildren();
    try{await capture(video.checked);}catch{
      if(closed)return;
      if(video.checked)alertUser("Kamera veya mikrofon açılamadı. İzinleri kontrol et ya da yalnızca sesle devam et.","Check camera and microphone access or try voice only.");
      else alertUser("Mikrofon açılamadı. Tarayıcı izinlerini kontrol et.","Check your microphone permission.");
      name.disabled=modes.disabled=proceed.disabled=false;return;
    }
    if(closed)return;
    const submit=mainButton(host?"Davet oluştur":"Görüşmeye katıl",host?"Create invitation":"Join call",()=>{
      submit.disabled=again.disabled=true;
      submit.replaceChildren(L("Lütfen bekle…","Please wait…"));
      (host?create():join(guestName,cleanText(note.value,80))).catch(fail);
    });
    const again=button(L("Geri","Back"),()=>{stop(stream);local.srcObject=null;setup(name.value,note.value,video.checked);});
    const view=el("div",{className:"view"},el("span",{className:"standby"},L("Yalnızca ses","Voice only")),local);
    show(el("div",{className:"preview"},view,row(micButton(),cameraButton())),
      el("div",{className:"steps",id:"steps"}));
    root.classList.add("lobby");
    steps(host?tag("Özel Odam","My private room"):roomBadge(),title("Görüşme ön izlemesi","Call preview"),
      host?human("Misafirini kabul edene kadar sesin ve görüntün paylaşılmaz.","Your audio and video stay private until you accept your guest."):
        human("Aytaç kabul ettiğinde görüşme başlar. O zamana kadar sesin ve görüntün paylaşılmaz.","The call starts when Aytaç accepts. Your audio and video stay private until then."),
      host?"":label(L("Aytaç’a mesaj (isteğe bağlı)","Message for Aytaç (optional)"),note),
      row(again,submit));
    updatePreview();
  }
  show(host?tag("İkimiz Live","Live for two"):roomBadge(),host?title("Özel Odam","My private room"):
    title("Aytaç seni davet etti","Aytaç invited you"),
    host?human("Görüşme türünü seç. Ön izlemeden sonra davetini paylaşabilirsin.","Choose a call type. You can share your invitation after the preview."):
    human("Adını yaz ve görüşme türünü seç. Devam edince ön izleme açılır.","Enter your name and choose a call type. Tap Continue to preview the call."),
    host?"":label(L("Adın","Your name"),name),modes,proceed,
    el("small",{},L("Site görüşmeyi kaydetmez. Bağlantı için Supabase ve Google STUN kullanılır. Karşı taraf IP adresini görebilir. Sayfadan ayrılınca görüşme kapanır.",
    "The site does not record calls. Setup uses Supabase and Google STUN. Your peer may see your IP address. Leaving ends the session.")));
}
function roomBadge(){
  const id=roomId.slice(0,8).toUpperCase();
  return tag("Oda · "+id,"Room · "+id);
}
function steps(...nodes){
  root.classList.remove("focused");
  document.getElementById("steps").replaceChildren(...nodes);
  warning.replaceChildren();
}
function cameraButton(){
  let camera=stream.getVideoTracks()[0];
  const btn=button("",async()=>{
    btn.disabled=true;
    try{
      if(camera&&camera.readyState==="live"){
        camera.stop();stream.removeTrack(camera);camera=null;
      }else{
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:960},height:{ideal:540}}});
        if(closed||active||pc||!btn.isConnected){stop(media);return;}
        if(camera)stream.removeTrack(camera);
        camera=media.getVideoTracks()[0];stream.addTrack(camera);
      }
      local.srcObject=stream;warning.replaceChildren();
    }catch{alertUser("Kamera açılamadı. Kamera iznini kontrol et.","Check your camera permission.");}
    finally{btn.disabled=!!pc;draw();}
  });
  btn.id="preview-camera";
  function draw(){
    const on=camera?.readyState==="live";
    btn.replaceChildren(on?L("Kamerayı kapat","Camera off"):L("Kamerayı aç","Camera on"));
    if(on)camera.onended=draw;
    updatePreview();
  }
  draw();return btn;
}
function micButton(){
  const audio=stream.getAudioTracks()[0];
  const btn=button("",()=>{audio.enabled=!audio.enabled;draw();});
  function draw(){btn.replaceChildren(audio.enabled?L("Mikrofonu kapat","Mute mic"):L("Mikrofonu aç","Unmute mic"));btn.setAttribute("aria-pressed",!audio.enabled);}
  draw();return btn;
}
function expiry(seconds){
  if(!expiredAt)expiredAt=Date.now()+seconds*1000;
  clearInterval(countdown);
  const span=el("strong",{className:"seal"});
  function tick(){
    const n=Math.max(0,Math.ceil((expiredAt-Date.now())/1000));
    span.textContent=Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
    if(n===0)finish("Davetin süresi doldu.","Invitation expired.");
  }
  tick();countdown=setInterval(tick,1000);return span;
}
async function qr(target,url){
  try{
    const {qrcode}=await import("../tools/vendor/qr.mjs");
    const code=qrcode(0,"M");code.addData(url);code.make();
    const size=code.getModuleCount(),width=(size+8)*6;
    const canvas=el("canvas",{width,height:width,className:"qr"});
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="white";ctx.fillRect(0,0,width,width);ctx.fillStyle="black";
    for(let i=0;i<size;i++)for(let j=0;j<size;j++)if(code.isDark(i,j))ctx.fillRect((j+4)*6,(i+4)*6,6,6);
    target.append(canvas);
  }catch{/* The link also works without QR support. */}
}
async function create(){
  roomId=crypto.randomUUID();
  const secret=hex(random(32));await credentials(secret);
  const status=await call("create",{ticket:proof});
  if(status.state==="busy")return finish("Zaten açık bir odan var.","You already have an open room.");
  started=true;
  const inviteUrl=inviteLink(roomId+"."+secret);
  const link=el("input",{readOnly:true,dir:"ltr",autocomplete:"off",value:inviteUrl,ariaLabel:t("Davet bağlantısı","Invitation link")});
  link.onclick=()=>link.select();
  const copy=mainButton("Bağlantıyı kopyala","Copy link",async()=>{
    try{await navigator.clipboard.writeText(link.value);copy.replaceChildren(L("Kopyalandı","Copied"));}
    catch{link.focus();link.select();alertUser("Bağlantıyı seçip kopyala.","Select and copy the link.");}
  });
  const share=navigator.share?button(L("Paylaş","Share"),()=>navigator.share({url:link.value}).catch(e=>{
    if(e.name!=="AbortError")alertUser("Bağlantıyı kopyalayarak paylaş.","Copy the link to share it.");
  })):null;
  const box=el("div",{className:"qr-box"});qr(box,link.value);
  const details=el("div",{className:"details"},
    human("Bağlantıyı özelden gönder veya misafirine QR kodu okut. Bu sekmeyi açık tut. Katılma isteği burada görünecek.",
      "Send the link privately or let your guest scan the QR code. Keep this tab open to see their request."),
    box,link,row(copy,share));
  const toggle=button("",()=>{
    details.hidden=!details.hidden;
    root.classList.toggle("focused",details.hidden);
    redraw();
    root.scrollIntoView({block:"nearest"});
  });
  function redraw(){
    toggle.replaceChildren(details.hidden?L("Daveti göster","Show invitation"):L("Kameraya dön","Back to camera"));
    toggle.setAttribute("aria-expanded",String(!details.hidden));
  }
  redraw();
  steps(row(roomBadge(),expiry(status.seconds)),title("Misafir bekleniyor","Waiting for guest"),
    details,row(toggle,leave("Daveti iptal et","Cancel invite")));
  poll();
}
function verification(code){
  return el("details",{className:"verification"},
    el("summary",{},L("Güvenlik kodu (isteğe bağlı)","Security code (optional)")),
    el("strong",{className:"code",dir:"ltr"},code),
    human("Emin değilsen görüşmeden önce bu kodu güvendiğin başka bir kanaldan karşılaştır.",
      "If in doubt, compare this code through another trusted channel before the call."));
}
async function join(name,note){
  clientKey=hex(random(32));
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
  const status=await call("join",{ticket:proof,payload:await seal("request",{name,code,note})});
  started=true;
  forgetInvite();
  steps(row(roomBadge(),expiry(status.seconds)),title("Aytaç’ın onayı bekleniyor","Waiting for Aytaç to accept"),
    human("Bu sayfayı açık tut. Aytaç kabul ettiğinde görüşme otomatik başlayacak.",
      "Keep this page open. The call will start automatically when Aytaç accepts."),
    verification(code),leave("Vazgeç","Cancel"));
  poll();
}
async function approve(status){
  const {name,code,note=""}=await open("request",status.data);
  if(typeof code!=="string"||!/^\d{6}$/.test(code)||typeof name!=="string"||!cleanText(name,28)||typeof note!=="string"||closed)throw Error();
  const message=cleanText(note,80);
  const accept=mainButton("Kabul et ve başlat","Accept and start",()=>negotiate(true).catch(fail));
  steps(row(roomBadge(),expiry(status.seconds)),title("Katılma isteği","Join request"),
    el("div",{className:"request"},el("h2",{dir:"auto"},cleanText(name,28)),
      message?el("p",{dir:"auto"},message):null),
    human("Bu adı misafirin yazdı. Davet ettiğin kişiyse görüşmeyi başlat.",
      "Your guest entered this name. Start the call if this is the person you invited."),
    verification(code),row(accept,leave("Reddet ve kapat","Decline and close")));
  const heading=document.querySelector("#steps h1");
  heading.tabIndex=-1;
  heading.focus();
}

async function poll(){
  if(closed)return;
  try{
    const result=await call("poll");
    if(result.state!==phase){
      if(host&&result.state==="pending")await approve(result);
      if(!host&&result.state==="offered")await negotiate(false,result.data).catch(fail);
      if(host&&result.state==="answered"){
        const sdp=await open("answer",result.data);
        await pc.setRemoteDescription({type:"answer",sdp});
      }
      phase=result.state;
    }
    failures=0;
  }catch(e){
    if(e.message==="denied"||++failures>=3||e.name==="OperationError"||e.name==="SyntaxError")return fail(e);
  }
  if(!closed)pollTask=setTimeout(poll,active?18000:1450);
}
async function gather(){
  if(pc.iceGatheringState==="complete")return;
  await new Promise(resolve=>{
    const timer=setTimeout(done,8500);
    function done(){clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",check);resolve();}
    function check(){if(pc.iceGatheringState==="complete")done();}
    pc.addEventListener("icegatheringstatechange",check);check();
  });
}
function networkError(){
  if(closed)return;
  finish(active?"Bağlantı kesildi.":"Aynı odadasınız ancak cihazlar bağlanamadı.",
    active?"Connection lost.":"You matched, but the devices could not connect.");
  root.append(human("Başka bir ağda yeni bir davetle tekrar deneyin.","Try a new invitation on a different network."));
}
async function negotiate(caller,encrypted){
  if(closed||pc)return;
  clearInterval(countdown);
  document.getElementById("preview-camera").disabled=true;
  steps(roomBadge(),title("Bağlanıyor…","Connecting…"),
    human("Aynı odadasınız. İki cihaz arasında şifreli bağlantı kuruluyor.","You’re in the same room. Setting up an encrypted link between devices."),leave());
  deadline=setTimeout(networkError,40000);
  pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}],bundlePolicy:"max-bundle"});
  pc.onconnectionstatechange=()=>{
    clearTimeout(disconnect);
    if(pc.connectionState==="failed")networkError();
    if(pc.connectionState==="disconnected")disconnect=setTimeout(networkError,14000);
  };
  const inbound=new MediaStream();
  remote.className="audio";
  pc.ontrack=({track})=>{
    if(closed)return;
    inbound.addTrack(track);
    if(track.kind==="video"){
      const resize=()=>{
        clearTimeout(videoCheck);
        const off=track.muted||track.readyState==="ended";
        remote.classList.toggle("audio",off);
        // Some WebKit versions keep the audio-only layout when a camera starts late.
        if(!off)videoCheck=setTimeout(()=>{
          if(!closed&&active&&!remote.videoWidth){
            remote.srcObject=new MediaStream(inbound.getTracks());
            playIncoming();
          }
        },1400);
      };
      track.onmute=track.onunmute=track.onended=resize;resize();
    }
  };
  if(caller){
    pc.addTrack(stream.getAudioTracks()[0],stream);
    sender=pc.addTransceiver(stream.getVideoTracks()[0]||"video",{direction:"sendrecv",streams:[stream]}).sender;
    bind(pc.createDataChannel("private"));
  }else{
    pc.ondatachannel=e=>{if(channel)e.channel.close();else bind(e.channel);};
    const sdp=await open("offer",encrypted);
    await pc.setRemoteDescription({type:"offer",sdp});
    for(const tr of pc.getTransceivers()){
      const kind=tr.receiver.track.kind;
      tr.direction="sendrecv";
      await tr.sender.replaceTrack(stream.getTracks().find(v=>v.kind===kind)||null);
      if(kind==="video")sender=tr.sender;
    }
  }
  await pc.setLocalDescription(caller?await pc.createOffer():await pc.createAnswer());
  await gather();
  const type=caller?"offer":"answer";
  await call(type,{payload:await seal(type,pc.localDescription.sdp)});
}
function bind(dc){
  channel=dc;dc.binaryType="arraybuffer";
  dc.onclose=()=>finish();dc.onerror=networkError;
  dc.onopen=()=>{
    if(closed)return;
    clearTimeout(deadline);active=true;proof=key=null;
    if(host)call("connected").catch(fail);
    connected();
  };
}
function playIncoming(){
  const retry=document.getElementById("play-incoming");
  remote.play().then(()=>{if(retry)retry.hidden=true;}).catch(()=>{if(retry)retry.hidden=false;});
}
function connected(){
  let camera=stream.getVideoTracks()[0];
  const cameraBtn=button("",()=>changeCamera(false));
  const flip=button(L("Kamerayı çevir","Flip camera"),()=>changeCamera(true));
  const screen=button("",()=>shareScreen(false));
  const tabButton=navigator.mediaDevices.getDisplayMedia?button("",()=>shareScreen(true)):null;
  const mic=stream.getAudioTracks()[0];
  const audioSender=pc.getSenders().find(s=>s.track===mic);
  function busy(value){
    cameraBtn.disabled=flip.disabled=screen.disabled=value;
    if(tabButton)tabButton.disabled=value;
  }
  function refresh(){
    if(closed)return;
    updatePreview();
    // WebRTC doesn't preserve facingMode on the receiver's video track.
    const source=screenTrack?"screen":!camera?"off":isFront(camera)?"front":"rear";
    if(channel.readyState==="open")channel.send(JSON.stringify({type:"videoSource",data:source}));
    cameraBtn.replaceChildren(camera?L("Kamerayı kapat","Camera off"):L("Kamerayı aç","Camera on"));
    flip.hidden=!camera;
    screen.replaceChildren(screenTrack?L("Paylaşımı durdur","Stop sharing"):L("Ekranı paylaş","Share screen"));
    screen.hidden=!tabButton;
    if(tabButton)tabButton.replaceChildren(screenTrack?L("Paylaşımı durdur","Stop sharing"):L("Sekmeyi sesli paylaş","Share tab with audio"));
  }
  async function changeCamera(switchSide){
    busy(true);
    let next;
    try{
      const facing=switchSide?(cameraFacing==="user"?"environment":"user"):cameraFacing;
      if(!camera||switchSide){
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:switchSide?{exact:facing}:facing}});
        next=media.getVideoTracks()[0];
        if(closed){stop(media);return;}
      }
      if(!screenTrack)await sender.replaceTrack(next||null);
      if(camera){camera.stop();stream.removeTrack(camera);}
      camera=next;
      if(camera){stream.addTrack(camera);cameraFacing=facing;}
    }catch{
      next?.stop();alertUser("Kamera değiştirilemedi.","Could not change camera.");
    }finally{
      busy(false);refresh();
      // The browser may have stopped tab capture while a camera prompt was open.
      if(!closed&&screenTrack?.readyState==="ended")shareScreen(false);
    }
  }
  async function restoreCamera(){
    releaseDisplay?.();
    if(closed)return;
    const restore=[sender.replaceTrack(camera||null)];
    if(audioSender&&audioSender.track!==mic)restore.push(audioSender.replaceTrack(mic));
    await Promise.all(restore);
  }
  async function shareScreen(tab){
    if(screen.disabled||closed)return;
    busy(true);
    warning.replaceChildren();
    try{
      if(screenTrack){await restoreCamera();return;}
      const display=await navigator.mediaDevices.getDisplayMedia(tab?
        {video:{displaySurface:"browser"},audio:true,selfBrowserSurface:"exclude",systemAudio:"exclude",surfaceSwitching:"exclude"}:
        {video:true,audio:false});
      if(closed){stop(display);return;}
      const video=display.getVideoTracks()[0],audio=display.getAudioTracks()[0];
      const surface=video?.getSettings().displaySurface;
      if(!video||(tab&&surface&&surface!=="browser")){
        stop(display);
        alertUser("Yalnızca videonun açık olduğu tarayıcı sekmesini seç.","Select just the browser tab playing the video.");
        return;
      }
      let ctx,mixed;
      screenTrack=video;
      releaseDisplay=()=>{
        video.onended=null;
        stop(display);mixed?.stop();ctx?.close().catch(()=>{});
        screenTrack=releaseDisplay=null;
      };
      // Only a local click can capture a tab. Normal screen sharing stays video-only.
      if(tab&&audio&&audioSender){
        ctx=new AudioContext();
        await ctx.resume();
        if(closed)return;
        const output=ctx.createMediaStreamDestination();
        const tabGain=ctx.createGain();tabGain.gain.value=.65;
        ctx.createMediaStreamSource(new MediaStream([audio])).connect(tabGain).connect(output);
        ctx.createMediaStreamSource(new MediaStream([mic])).connect(output);
        mixed=output.stream.getAudioTracks()[0];
        await audioSender.replaceTrack(mixed);
      }else if(tab){
        alertUser("Sekme sesi alınamadı. Görüntü paylaşılıyor. Ses için paylaşımı durdurup sekme sesi seçeneğini işaretle.",
          "The tab is sharing video only. Stop and select tab audio to share sound if available.");
      }
      if(closed)return;
      video.onended=()=>{if(screenTrack===video&&!closed)shareScreen(false);};
      await sender.replaceTrack(video);
    }catch(error){
      if(!closed){
        await restoreCamera().catch(()=>{});
        if(error.name!=="AbortError")alertUser("Paylaşım başlatılamadı. Tarayıcı izinlerini kontrol et.","Could not start sharing. Check your browser permissions.");
      }
    }finally{
      busy(false);refresh();
      if(!closed&&screenTrack?.readyState==="ended")shareScreen(false);
    }
  }
  const audio=mainButton("Görüşmeyi oynat","Play call",playIncoming);
  audio.id="play-incoming";
  audio.hidden=true;
  const sections=el("div",{id:"panels"});
  show(row(roomBadge(),tag("Bağlandı · 2/2","Connected · 2/2"),leave()),
    el("div",{className:"view"},el("span",{className:"standby"},L("Sesli görüşme","Voice call")),remote,local),
    audio,row(micButton(),cameraBtn,flip,screen),sections);
  root.classList.add("in-call");local.srcObject=stream;
  stopExtras=startExtras(channel,sections,host,alertUser,source=>{
    remote.classList.toggle("mirror",source==="front");
  },tabButton);
  refresh();
  remote.srcObject=new MediaStream(pc.getReceivers().map(r=>r.track));
  playIncoming();
}
async function init(){
  if(window.self!==window.top||!window.isSecureContext||!navigator.mediaDevices||!window.RTCPeerConnection)
    return finish("Desteklenen bir tarayıcıda aç.","Open in a supported browser.");
  if(host){
    const admin=await owner();
    if(!admin)return finish("Bu sayfaya erişilemiyor.","Page unavailable.");
    token=admin.session.access_token;refreshAt=Date.now()+240000;
    if(admin.state.state!=="closed"){
      const cancel=mainButton("Odayı kapat","Close room",async()=>{
        cancel.disabled=true;
        try{await rpc("revoke",{room_id:admin.state.id},token);location.reload();}
        catch{cancel.disabled=false;alertUser("Tekrar dene.","Try again.");}
      });
      show(title("Açık bir odan var","You have an open room"),human("Yeni davet için önce mevcut odayı kapat.","Close it before creating another invitation."),cancel);
      return;
    }
  }else{
    const invite=location.hash.slice(1);
    if(!validInvite.test(invite))return missingInvite();
    roomId=invite.slice(0,36);await credentials(invite.slice(37));
    await call("peek",{ticket:proof});
  }
  if(!closed)setup();
}
init().catch(fail);
