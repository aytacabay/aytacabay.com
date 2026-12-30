import {el,L,t,button,row,label} from "../tools/ui.js?v=2";
import {owner,rpc} from "./access.js";
import {startExtras} from "./together.js";

const root=document.getElementById("screen"),warning=document.getElementById("warning");
const back=document.getElementById("back");
const local=el("video",{autoplay:true,muted:true,playsInline:true});
const remote=el("video",{autoplay:true,playsInline:true});
const human=(tr,en)=>el("p",{},L(tr,en));
const title=(tr,en)=>el("h1",{},L(tr,en));
const tag=(tr,en)=>el("span",{className:"seal"},L(tr,en));
const show=(...nodes)=>{root.replaceChildren(...nodes);warning.replaceChildren();};
const alertUser=(tr,en)=>warning.replaceChildren(L(tr,en));
const mainButton=(tr,en,f)=>button(L(tr,en),f,true);
const invite=location.hash.slice(1);
if(invite)history.replaceState(null,"",location.pathname+location.search);
const host=!invite;
function language(){
  back.replaceChildren("← ",L("Eğlence","Play"));
  back.href="../tools/games.html?lang="+I18n.lang;
}
language();I18n.onChange(language);

const encoder=new TextEncoder(),decoder=new TextDecoder();
const hex=data=>Array.from(data,x=>x.toString(16).padStart(2,"0")).join("");
const random=n=>crypto.getRandomValues(new Uint8Array(n));
let key,proof,roomId,clientKey,token,inviteUrl;
let stream,pc,channel,sender,screenTrack,stopExtras;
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
  closed=true;inviteUrl=proof=key=null;
  clearTimeout(pollTask);clearTimeout(disconnect);clearTimeout(deadline);clearInterval(countdown);
  if(started)rpc("close",{room_id:roomId,client_key:clientKey},token,true).catch(()=>{});
  stop(stream);screenTrack?.stop();channel?.close();pc?.close();stopExtras?.();
  local.srcObject=remote.srcObject=null;
  root.classList.remove("in-call");
  show(title(tr,en),host&&token?mainButton("Özel Odam","My private room",()=>location.reload()):"");
}
function fail(e){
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
function updatePreview(){
  const video=stream.getVideoTracks()[0];
  local.className=active?"self":"";
  local.hidden=!video?.enabled;
  if(active&&video&&local.isConnected)local.play().catch(()=>{});
}
function setup(){
  const name=el("input",{maxLength:28,autocomplete:"off",dir:"auto"});
  const video=mainButton("Görüntülü","Video",()=>prepare(true));
  const audio=button(L("Yalnızca ses","Voice only"),()=>prepare(false));
  const controls=row(video,audio);
  async function prepare(withVideo){
    if(!host&&!name.value.trim()){name.focus();return;}
    video.disabled=audio.disabled=true;
    warning.replaceChildren();
    try{await capture(withVideo);}catch{
      alertUser("Mikrofon veya kamera açılamadı. Tarayıcı izinlerini kontrol et.","Check your microphone or camera permissions.");
      video.disabled=audio.disabled=false;return;
    }
    if(closed)return;
    const submit=mainButton(host?"Davet oluştur":"Katılma isteği gönder",host?"Create invitation":"Request to join",()=>{
      submit.disabled=again.disabled=true;local.srcObject=null;
      (host?create():join(name.value.trim())).catch(fail);
    });
    const again=button(L("Geri","Back"),()=>{stop(stream);local.srcObject=null;setup();});
    const mic=micButton();
    updatePreview();
    show(tag("Ön izleme","Preview"),title("Hazır mısın?","Ready?"),
      el("div",{className:"view"},el("span",{className:"standby"},L("Yalnızca ses","Voice only")),local),
      human("Onaydan önce karşı tarafa ses veya görüntü gitmez.","No sound or video is sent before approval."),
      row(mic,again),submit);
  }
  show(tag("İkimiz Live","Live for two"),host?title("Özel Odam","My private room"):
    title("Aytaç seni davet etti","Aytaç invited you"),
    host?human("Tek kişilik davet oluştur. Misafirin kodunu doğruladığında görüşme başlar.","Invite one person. Check their code before starting the call."):
    human("Kodu Aytaç ile paylaş. Onay verdiğinde görüşmeniz başlayacak.","Share the code with Aytaç. Your call starts after approval."),
    host?"":label(L("Adın","Your name"),name),controls,
    el("small",{},L("Site görüşmeyi kaydetmez. Bağlantı için Supabase ve Google STUN kullanılır. Karşı taraf IP adresini görebilir. Sayfadan ayrılınca görüşme kapanır.",
    "The site does not record calls. Setup uses Supabase and Google STUN. Your peer may see your IP address. Leaving ends the session.")));
}
function micButton(){
  const audio=stream.getAudioTracks()[0];
  const btn=button("",()=>{audio.enabled=!audio.enabled;draw();});
  function draw(){btn.replaceChildren(audio.enabled?L("Sesi kapat","Mute"):L("Sesi aç","Unmute"));btn.setAttribute("aria-pressed",!audio.enabled);}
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
  inviteUrl=location.origin+location.pathname+"?lang="+I18n.lang+"#"+roomId+"."+secret;
  const link=el("input",{readOnly:true,autocomplete:"off",value:inviteUrl,ariaLabel:t("Davet bağlantısı","Invitation link")});
  const copy=mainButton("Bağlantıyı kopyala","Copy link",async()=>{
    try{await navigator.clipboard.writeText(inviteUrl);copy.replaceChildren(L("Kopyalandı","Copied"));}
    catch{link.select();alertUser("Bağlantıyı seçip kopyala.","Select and copy the link.");}
  });
  const share=navigator.share?button(L("Paylaş","Share"),()=>navigator.share({url:inviteUrl}).catch(()=>{})):null;
  const box=el("div");qr(box,inviteUrl);
  show(expiry(status.seconds),title("Misafirini davet et","Invite your guest"),
    human("Bu bağlantıyı yalnızca görüşeceğin kişiye gönder. İlk katılma isteğinde kilitlenir.",
    "Send this link privately. It locks on the first join request."),box,link,row(copy,share),leave("Daveti iptal et","Cancel invite"));
  poll();
}
async function join(name){
  clientKey=hex(random(32));
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
  const status=await call("join",{ticket:proof,payload:await seal("request",{name,code})});
  started=true;
  show(expiry(status.seconds),title("Onay bekleniyor","Waiting for approval"),
    human("Bu kodu Aytaç’a bildiğin başka bir kanaldan ilet. Sayfayı açık tut.","Send this code to Aytaç through a trusted channel. Keep this page open."),
    el("strong",{className:"code"},code),leave("Vazgeç","Cancel"));
  poll();
}
async function approve(status){
  const {name,code}=await open("request",status.data);
  if(!/^[0-9]{6}$/.test(code)||typeof name!=="string"||closed)throw Error();
  const input=el("input",{inputMode:"numeric",maxLength:6,autocomplete:"off",placeholder:"000000"});
  const accept=mainButton("Onayla ve bağlan","Accept and connect",()=>{
    if(input.value!==code)return alertUser("Kod eşleşmedi. Misafirinden kontrol etmesini iste.","Codes do not match. Check with your guest.");
    negotiate(true).catch(fail);
  });
  accept.disabled=true;input.oninput=()=>accept.disabled=!/^\d{6}$/.test(input.value);
  show(expiry(status.seconds),title("Katılma isteği","Join request"),el("h2",{},name.slice(0,28)),
    human("İsme tek başına güvenme. Misafirinden başka bir kanaldan aldığın kodu gir.","Verify the guest through another channel. Enter their code."),
    label(L("Misafirin kodu","Guest code"),input),row(accept,leave("Reddet ve kapat","Decline and close")));
}

async function poll(){
  if(closed)return;
  try{
    const result=await call("poll");
    failures=0;
    if(result.state!==phase){
      phase=result.state;
      if(host&&phase==="pending")await approve(result);
      if(!host&&phase==="offered")await negotiate(false,result.data).catch(fail);
      if(host&&phase==="answered"){
        const sdp=await open("answer",result.data);
        await pc.setRemoteDescription({type:"answer",sdp});
      }
    }
  }catch(e){
    if(e.message==="denied"||++failures>=3||e.name==="OperationError"||e.name==="SyntaxError")return fail(e);
    phase="";
  }
  if(!closed)pollTask=setTimeout(poll,active?18000:1450);
}
async function gather(){
  if(pc.iceGatheringState==="complete")return;
  await new Promise(resolve=>{
    const timer=setTimeout(done,5000);
    function done(){clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",check);resolve();}
    function check(){if(pc.iceGatheringState==="complete")done();}
    pc.addEventListener("icegatheringstatechange",check);check();
  });
}
function networkError(){
  finish("Doğrudan bağlantı kurulamadı. Başka bir ağda tekrar deneyin.",
    "Direct connection failed. Try another network.");
}
async function negotiate(caller,encrypted){
  if(closed||pc)return;
  clearInterval(countdown);
  show(tag("İkimiz Live","Live for two"),title("Bağlanıyor…","Connecting…"),
    human("İki cihaz arasında şifreli bağlantı kuruluyor.","Setting up an encrypted link between devices."),leave());
  deadline=setTimeout(networkError,40000);
  pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}],bundlePolicy:"max-bundle"});
  pc.onconnectionstatechange=()=>{
    clearTimeout(disconnect);
    if(pc.connectionState==="failed")networkError();
    if(pc.connectionState==="disconnected")disconnect=setTimeout(networkError,14000);
  };
  remote.srcObject=new MediaStream();
  remote.className="audio";
  pc.ontrack=({track})=>{
    if(closed)return;
    remote.srcObject.addTrack(track);
    if(track.kind==="video"){
      const resize=()=>remote.classList.toggle("audio",track.muted||track.readyState==="ended");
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
    clearTimeout(deadline);active=true;inviteUrl=proof=key=null;
    if(host)call("connected").catch(fail);
    connected();
  };
}
function connected(){
  let camera=stream.getVideoTracks()[0];
  const cameraBtn=button("",()=>changeCamera(false));
  const flip=button(L("Kamerayı çevir","Flip camera"),()=>changeCamera(true));
  const screen=button("",shareScreen);
  function refresh(){
    updatePreview();
    cameraBtn.replaceChildren(camera?L("Kamerayı kapat","Camera off"):L("Kamerayı aç","Camera on"));
    flip.hidden=!camera;
    screen.replaceChildren(screenTrack?L("Paylaşımı durdur","Stop sharing"):L("Ekranı paylaş","Share screen"));
    screen.hidden=!navigator.mediaDevices.getDisplayMedia;
  }
  async function changeCamera(switchSide){
    cameraBtn.disabled=flip.disabled=screen.disabled=true;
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
    }finally{cameraBtn.disabled=flip.disabled=screen.disabled=false;refresh();}
  }
  async function shareScreen(){
    if(screen.disabled)return;
    cameraBtn.disabled=flip.disabled=screen.disabled=true;
    try{
      if(screenTrack){
        screenTrack.stop();screenTrack=null;await sender.replaceTrack(camera||null);
      }else{
        const display=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
        if(closed){stop(display);return;}
        screenTrack=display.getVideoTracks()[0];
        screenTrack.onended=()=>{if(screenTrack&&!closed)shareScreen();};
        await sender.replaceTrack(screenTrack);
      }
    }catch{screenTrack?.stop();screenTrack=null;alertUser("Ekran paylaşımı başlatılamadı.","Could not share the screen.");}
    finally{cameraBtn.disabled=flip.disabled=screen.disabled=false;refresh();}
  }
  const audio=mainButton("Karşı tarafın sesini aç","Play incoming audio",()=>remote.play().then(()=>audio.hidden=true).catch(()=>{}));
  audio.hidden=true;
  const sections=el("div",{id:"panels"});
  show(row(tag("Bağlandı · 2/2","Connected · 2/2"),leave()),
    el("div",{className:"view"},el("span",{className:"standby"},L("Sesli görüşme","Voice call")),remote,local),
    audio,row(micButton(),cameraBtn,flip,screen),sections);
  root.classList.add("in-call");local.srcObject=stream;refresh();
  remote.play().catch(()=>audio.hidden=false);
  stopExtras=startExtras(channel,sections,host,alertUser);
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
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.[a-f0-9]{64}$/.test(invite))throw Error("denied");
    roomId=invite.slice(0,36);await credentials(invite.slice(37));
    await call("peek",{ticket:proof});
  }
  setup();
}
init().catch(fail);
