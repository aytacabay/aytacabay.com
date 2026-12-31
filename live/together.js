import {el,L,button,row,label} from "../tools/ui.js?v=2";
import {who,never,words,actions} from "../tools/prompts.js";

const btn=(tr,en,fn)=>button(L(tr,en),fn);
const note=(tr,en)=>el("p",{},L(tr,en));
const input=(type,props)=>el("input",{type,...props});
const pick=(list,i)=>Number.isInteger(i)&&i>=0&&i<list.length;
const MB=1024*1024;

export function startExtras(dc,root,host,warn,onVideoSource){
  const tabs=row(),pages={},buttons={};
  let chosen="chat",alive=true;
  const next=Object.create(null);
  next.videoSource=source=>{
    if(["front","rear","screen","off"].includes(source))onVideoSource(source);
  };
  function send(type,data){
    if(!alive||dc.readyState!=="open"||dc.bufferedAmount>MB)return false;
    dc.send(JSON.stringify({type,data}));return true;
  }
  function tab(key,tr,en){
    const panel=el("section",{hidden:true});
    const badge=el("span",{hidden:true}," •");
    const b=button(el("span",{},L(tr,en),badge),()=>select(key));
    function select(key){
      chosen=key;
      for(const id in pages){
        pages[id].hidden=id!==key;
        buttons[id].b.setAttribute("aria-pressed",id===key);
      }
      badge.hidden=true;
    }
    buttons[key]={b,badge};tabs.append(b);pages[key]=panel;root.append(panel);
    return panel;
  }
  function notify(key){if(chosen!==key)buttons[key].badge.hidden=false;}
  root.append(tabs);
  const chat=tab("chat","Sohbet","Chat"),game=tab("game","Oyun","Play"),art=tab("art","Çizim","Draw"),
    sound=tab("sound","Ortam","Sounds"),movie=tab("movie","Birlikte izle","Watch"),files=tab("files","Dosya","File");
  buttons.chat.b.click();
  const log=el("div",{className:"chat",role:"log"});
  const message=input("text",{maxLength:1000,autocomplete:"off",ariaLabel:"Chat"});
  const form=el("form",{},message,el("button",{type:"submit",className:"btn btn-primary"},L("Gönder","Send")));
  function line(value,mine){
    if(typeof value!=="string"||value.length>1000||!value.trim())return;
    log.append(el("div",{className:mine?"mine":"",dir:"auto"},value));
    if(log.children.length>80)log.firstChild.remove();
    log.scrollTop=log.scrollHeight;
    if(!mine)notify("chat");
  }
  form.onsubmit=e=>{
    e.preventDefault();const value=message.value.trim();
    if(value&&send("chat",value)){line(value,true);message.value="";message.focus();}
  };
  next.chat=text=>line(text,false);
  chat.append(log,form,el("small",{},L("Son 80 mesaj bu sekmede kalır. Görüşme bitince silinir.","Last 80 messages stay in this tab until the call ends.")));

  const decks=[who,never,[...words,...actions]];
  let round,number=0,queue=[],lastType=-1;
  const playArea=el("section");
  function deal(kind){
    if(lastType!==kind||!queue.length)queue=decks[kind].map((_,i)=>i);
    lastType=kind;
    const idx=queue.splice(Math.floor(Math.random()*queue.length),1)[0];
    const data={kind,idx,n:++number};
    if(send("deal",data))begin(data);
  }
  function begin(data){
    const {kind,idx,n}=data;
    if(!pick(decks,kind)||!pick(decks[kind],idx)||!Number.isSafeInteger(n)||n<1)return;
    const question=el("h2",{},L(...decks[kind][idx]));
    round={n,kind,question};
    if(kind===2){
      const actor=(n%2===1)===host;
      playArea.replaceChildren(actor?question:note("Partnerinin ne anlattığını tahmin et.","Guess what your partner is acting out."),
        actor?note("Konuşmadan canlandır.","Act without speaking."):"",
        btn("Bildi!","Guessed!",()=>{if(send("solved",n))solved(n);}));
    }else{
      const options=kind===0?[["Aytaç","Aytaç"],["Misafir","Guest"]]:[["Yaptım","I have"],["Yapmadım","I haven’t"]];
      round.options=options;
      playArea.replaceChildren(question,row(...options.map(([tr,en],i)=>btn(tr,en,()=>{
        if(send("vote",{n,i})){round.mine=i;reveal();}
      }))));
    }
    notify("game");
  }
  function solved(n){
    if(round?.n===n&&round?.kind===2)playArea.replaceChildren(round.question,el("strong",{},"✓"));
  }
  function reveal(){
    if(round.mine==null)return;
    if(round.peer==null){
      playArea.replaceChildren(round.question,note("Partnerini bekliyorsun…","Waiting for your partner…"));return;
    }
    const choice=i=>L(...round.options[i]);
    playArea.replaceChildren(round.question,
      el("p",{},L("Sen · ","You · "),choice(round.mine)),
      el("p",{},L("Partnerin · ","Partner · "),choice(round.peer)));
    notify("game");
  }
  next.deal=data=>{if(!host&&data)begin(data);};
  next.vote=data=>{
    if(!round?.options||round.peer!=null||round.n!==data?.n||!pick(round.options,data.i))return;
    round.peer=data.i;reveal();
  };
  next.solved=solved;
  if(host)game.append(row(btn("Kim Daha Çok?","Who’s More Likely?",()=>deal(0)),
    btn("Hiç Yapmadım","Never Have I Ever",()=>deal(1)),btn("Sessiz Sinema","Charades",()=>deal(2))));
  else playArea.append(note("Aytaç bir oyun seçtiğinde kartın burada açılacak.","Your card appears when Aytaç picks a game."));
  game.append(playArea);

  const canvas=el("canvas",{width:900,height:500}),ctx=canvas.getContext("2d");
  const palette=["#242039","#dd365d","#177466","#295cdb"];
  const colors=row();let color=0,previous=null,pointer=null;
  palette.forEach((c,i)=>{
    const b=el("button",{type:"button",className:"swatch",ariaLabel:String(i+1)});
    b.style.backgroundColor=c;
    b.onclick=()=>{color=i;Array.from(colors.children).forEach((v,j)=>v.setAttribute("aria-pressed",j===i));};
    colors.append(b);
  });
  colors.firstChild.click();
  function stroke(seg){
    if(!Array.isArray(seg)||seg.length!==5||!pick(palette,seg[4])||
      !seg.every(v=>Number.isFinite(v)&&v>=0&&v<=900))return;
    ctx.strokeStyle=palette[seg[4]];ctx.lineWidth=6;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(seg[0],seg[1]);ctx.lineTo(seg[2],seg[3]);ctx.stroke();
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return [Math.min(900,Math.max(0,Math.round((e.clientX-r.left)*900/r.width))),
      Math.min(500,Math.max(0,Math.round((e.clientY-r.top)*500/r.height)))];
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null)return;
    canvas.setPointerCapture(pointer=e.pointerId);previous=point(e);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer)return;
    const to=point(e),seg=[...previous,...to,color];previous=to;
    if(send("draw",seg))stroke(seg);
  };
  canvas.onlostpointercapture=()=>pointer=null;
  next.draw=seg=>{stroke(seg);notify("art");};
  next.clear=()=>ctx.clearRect(0,0,900,500);
  art.append(canvas,row(colors,btn("Temizle","Clear",()=>{if(send("clear"))next.clear();})));

  const sounds=["rain","thunder","cafe","birds","fire"],audio=el("audio",{loop:true,volume:.18});
  const permission=input("checkbox",{});
  let soundId=-1;
  const tracks=row();
  function play(i){
    if(i!==-1&&!pick(sounds,i))return;
    soundId=i;audio.pause();
    Array.from(tracks.children).forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
    if(permission.checked&&i>=0){
      audio.src="../tools/ambience/"+sounds[i]+".mp3";
      audio.play().catch(()=>warn("Sesi açmak için ortama dokun.","Tap a sound to play it."));
    }
  }
  permission.onchange=()=>play(soundId);
  [["Yağmur","Rain"],["Gök gürültüsü","Thunder"],["Kafe","Café"],["Kuşlar","Birds"],["Şömine","Fire"]].forEach(([tr,en],i)=>
    tracks.append(btn(tr,en,()=>{permission.checked=true;play(i);send("sound",i);})));
  next.sound=i=>{play(i);notify("sound");};
  const volume=input("range",{min:0,max:100,value:18});
  volume.oninput=()=>audio.volume=+volume.value/100;
  sound.append(el("label",{className:"tick"},permission,L("Ortak sesi dinle","Listen to shared ambience")),tracks,
    label(L("Ses düzeyin","Your volume"),volume),btn("Durdur","Stop",()=>{play(-1);send("sound",-1);}));

  const player=el("video",{controls:true,playsInline:true});
  const source=input("file",{accept:"video/*"});
  let url;
  source.onchange=()=>{
    if(url)URL.revokeObjectURL(url);
    if(source.files.length)player.src=url=URL.createObjectURL(source.files[0]);
  };
  movie.append(note("İkiniz de aynı videoyu cihazınızdan açın. Dosya gönderilmez. Oynatma konumunu Aytaç eşitler.",
    "Open the same video locally. It isn’t sent. Aytaç syncs playback."),source,player);
  function sync(){
    if(player.readyState>0)send("sync",{time:player.currentTime,paused:player.paused});
  }
  if(host){
    player.onplay=player.onpause=player.onseeked=sync;
    movie.append(btn("Şimdi eşitle","Sync now",sync));
  }else{
    const follow=input("checkbox",{});
    movie.append(el("label",{className:"tick"},follow,L("Oynatmayı eşitle","Follow playback")));
    next.sync=data=>{
      notify("movie");
      if(!follow.checked||!Number.isFinite(data?.time)||!player.duration)return;
      player.currentTime=Math.max(0,Math.min(player.duration,data.time));
      if(data.paused)player.pause();
      else player.play().catch(()=>warn("Videoyu oynatmak için dokun.","Tap play on the video."));
    };
  }

  const picker=input("file",{}),progress=el("p",{role:"status"}),received=el("div");
  let download,transfer;
  const upload=btn("Dosyayı gönder","Send file",async()=>{
    const file=picker.files[0];
    if(!file||!file.size||file.size>8*MB)return warn("1 bayt ile 8 MB arasında bir dosya seç.","Choose a file up to 8 MB.");
    upload.disabled=true;
    try{
      if(!send("file",{name:file.name.slice(0,120),size:file.size}))throw Error();
      for(let pos=0;pos<file.size;pos+=16384){
        while(alive&&dc.bufferedAmount>256*1024)await new Promise(r=>setTimeout(r,30));
        if(!alive)return;
        dc.send(await file.slice(pos,pos+16384).arrayBuffer());
        progress.textContent=Math.min(100,Math.round((pos+16384)*100/file.size))+"%";
      }
    }catch{progress.replaceChildren(L("Gönderilemedi","Could not send"));}
    finally{upload.disabled=false;}
  });
  files.append(note("En fazla 8 MB. Yalnızca güvendiğin dosyaları indir.","Up to 8 MB. Only download files you trust."),picker,upload,progress,received);
  next.file=data=>{
    transfer=null;
    if(typeof data?.name!=="string"||!Number.isSafeInteger(data.size)||data.size<1||data.size>8*MB)return;
    transfer={name:data.name.slice(0,120).replace(/[^\p{L}\p{N}._ -]/gu,"_"),left:data.size,chunks:[]};
  };
  function bytes(chunk){
    if(!transfer||chunk.byteLength>16384||!chunk.byteLength||transfer.left<chunk.byteLength||transfer.chunks.length>=512){
      transfer=null;return;
    }
    transfer.chunks.push(chunk);transfer.left-=chunk.byteLength;
    if(transfer.left)return;
    if(download)URL.revokeObjectURL(download);
    download=URL.createObjectURL(new Blob(transfer.chunks,{type:"application/octet-stream"}));
    received.replaceChildren(el("a",{href:download,download:transfer.name||"file"},L("İndir · ","Download · "),transfer.name));
    transfer=null;notify("files");
  }
  dc.onmessage=({data})=>{
    if(!alive)return;
    if(data instanceof ArrayBuffer)return bytes(data);
    if(typeof data!=="string"||data.length>8192)return;
    try{
      const msg=JSON.parse(data);
      if(typeof msg.type==="string"&&Object.hasOwn(next,msg.type))next[msg.type](msg.data);
    }catch{/* Ignore invalid messages. */}
  };
  return ()=>{
    alive=false;dc.onmessage=null;transfer=null;audio.pause();player.pause();
    if(url)URL.revokeObjectURL(url);
    if(download)URL.revokeObjectURL(download);
  };
}
