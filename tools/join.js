import {el,t,L,label,grid,number,hint,picker,select,download,showURL,checkFiles,ensure,pause} from "./ui.js?v=2";
import {mix,encoder,open,unsupported} from "./media.js?v=2";

async function makeGif(ui,M,item,begin,length,width,fps,speed,signal) {
  const {GIFEncoder,quantize,applyPalette}=await import("./vendor/gif.mjs");
  const {v,duration}=item;
  const scale=width/Math.max(await v.getDisplayWidth(),await v.getDisplayHeight());
  const w=Math.max(2,Math.round(await v.getDisplayWidth()*scale));
  const h=Math.max(2,Math.round(await v.getDisplayHeight()*scale));
  const sink=new M.CanvasSink(v,{width:w,height:h,fit:"contain",poolSize:2});
  const gif=GIFEncoder();
  const context=el("canvas",{width:w,height:h}).getContext("2d",{willReadFrequently:true});
  const first=Math.max(0,await v.getFirstTimestamp());
  const end=Math.min(duration,begin+length);
  ensure(end>begin && begin<duration,"Başlangıç süresini kontrol et.","Check the start time.");
  const times=Array.from({length:Math.ceil((end-begin)*fps)},(_,i)=>Math.max(first,begin+i/fps));
  let index=0;
  for await(const frame of sink.canvasesAtTimestamps(times)){
    signal.throwIfAborted();
    if(!frame)continue;
    context.drawImage(frame.canvas,0,0);
    const pixels=context.getImageData(0,0,w,h).data;
    const palette=quantize(pixels,128);
    gif.writeFrame(applyPalette(pixels,palette),w,h,{palette,delay:Math.round(1000/fps/speed),repeat:0});
    ui.progress(++index/times.length);
    await pause();
  }
  ensure(index>0,"Video karesi bulunamadı.","No frames found.");
  gif.finish();
  return new Blob([gif.bytes()],{type:"image/gif"});
}

async function join(ui,M,items,ext,signal) {
  const video=ext==="mp4"||ext==="webm";
  const mp4=ext==="mp4";
  const audioCodec=({mp4:"aac",webm:"opus",wav:"pcm-s16",mp3:"mp3"})[ext];
  const format=({mp4:M.Mp4OutputFormat,webm:M.WebMOutputFormat,wav:M.WavOutputFormat,mp3:M.Mp3OutputFormat})[ext];
  const total=items.reduce((sum,c)=>sum+c.duration,0);
  ensure(total<=(video?600:ext==="wav"?900:3600),"Daha kısa dosyalar seç.","Choose shorter files.");
  const sound=items.some(c=>c.a);
  if(sound)await encoder(M,audioCodec);
  const target=new M.BufferTarget();
  const output=new M.Output({format:new format(),target});
  const audio=sound?new M.AudioBufferSource(audioCodec==="pcm-s16"?{codec:audioCodec}:{codec:audioCodec,bitrate:160000}):null;
  let frames,canvas;
  if(video){
    const first=items[0].v;
    const w=await first.getDisplayWidth(),h=await first.getDisplayHeight();
    const scale=Math.min(1,1280/Math.max(w,h),720/Math.min(w,h));
    canvas=el("canvas",{width:Math.max(2,2*Math.round(w*scale/2)),height:Math.max(2,2*Math.round(h*scale/2))});
    frames=new M.CanvasSource(canvas,{codec:mp4?"avc":"vp8",bitrate:2300000});
    output.addVideoTrack(frames,{frameRate:24});
  }
  if(audio) output.addAudioTrack(audio);
  let offset=0;
  async function draw({v,duration}){
    const start=Math.max(0,await v.getFirstTimestamp());
    const sink=new M.CanvasSink(v,{width:canvas.width,height:canvas.height,fit:"contain",poolSize:3});
    const times=Array.from({length:Math.ceil(duration*24)},(_,i)=>Math.max(start,i/24));
    let index=0;
    const ctx=canvas.getContext("2d",{alpha:false});
    for await(const frame of sink.canvasesAtTimestamps(times)){
      signal.throwIfAborted();
      const p=index++/24;
      if(frame)ctx.drawImage(frame.canvas,0,0);
      await frames.add(offset+p,Math.min(1/24,duration-p));
      ui.progress((offset+p)/total);
    }
  }
  try{
    await output.start();
    for(const clip of items){
      signal.throwIfAborted();
      const channels=clip.a?[{sink:new M.AudioBufferSink(clip.a),level:1,start:0,end:clip.duration}]:[];
      await Promise.all([video?draw(clip):null,audio?mix(M,audio,channels,clip.duration,signal,false,0,
        p=>{if(!video)ui.progress((offset+p*clip.duration)/total);}):null]);
      offset+=clip.duration;
    }
    frames?.close();audio?.close();
    await output.finalize();
    return new Blob([target.buffer],{type:video?"video/"+ext:ext==="wav"?"audio/wav":"audio/mpeg"});
  } catch(e) { if(output.state==="started")await output.cancel().catch(()=>{});throw e; }
}

export function mount(ui,id) {
  const gif=id==="gif",audio=id==="join-audio";
  const format=select(audio?[["mp3","MP3"],["wav","WAV"]]:[["mp4","MP4"],["webm","WebM"]]);
  const start=number(0,0,86400),seconds=number(3,.1,12),width=select([[480,"480 px"],[320,"320 px"],[640,"640 px"]]);
  const fps=select([[10,"10 fps"],[6,"6 fps"],[15,"15 fps"]]);
  const speed=select([[1,"1×"],[.5,"0.5×"],[1.5,"1.5×"],[2,"2×"]]);
  const preview=el("video",{controls:true,playsInline:true,hidden:true,preload:"metadata"});
  let files=[];
  ui.fields.append(picker(audio?"audio/*":"video/*",gif?L("Video seç","Choose video"):L("En az iki dosya seç","Choose two or more files"),list=>{
    files=list;
    if(gif){ showURL(preview,list[0]);preview.hidden=false; }
  },!gif,!gif));
  if(gif) {
    ui.fields.append(preview,grid(label(L("Başlangıç (sn)","Start (s)"),start),label(L("Süre (sn)","Length (s)"),seconds)),
      grid(label(L("Boyut","Size"),width),label(L("Kare hızı","Frame rate"),fps),label(L("Hız","Speed"),speed)));
    start.onchange=()=>{ if(preview.readyState)preview.currentTime=+start.value; };
  } else ui.fields.append(label(L("Çıktı","Output"),format),audio?
    hint("En fazla 12 dosya ve 200 MB. MP3 için 60, WAV için 15 dakika.","Up to 12 files and 200 MB. MP3 up to 60 minutes, WAV up to 15."):
    hint("İlk klibin oranı korunur. 24 fps, en fazla 720p, 12 klip, 10 dakika ve 200 MB.","Uses the first clip’s ratio. 24 fps, up to 720p, 12 clips, 10 minutes and 200 MB."));
  ui.fields.append(ui.action(gif?L("GIF oluştur","Create GIF"):L("Birleştir","Join"),async signal=>{
    checkFiles(files,12,200);
    ensure(gif||files.length>1,"En az iki dosya seç.","Choose at least two files.");
    const M=await import("./vendor/mediabunny.min.mjs");
    const inputs=files.map(f=>open(M,f));
    const items=[];
    try{
      preview.pause();
      for(const input of inputs){
        signal.throwIfAborted();
        const v=await input.getPrimaryVideoTrack(),a=await input.getPrimaryAudioTrack(),duration=await input.computeDuration();
        if(!(audio?a:v)||!Number.isFinite(duration)||duration<=0)throw unsupported();
        items.push({v,a,duration});
      }
      const blob=gif?await makeGif(ui,M,items[0],+start.value,+seconds.value,+width.value,+fps.value,+speed.value,signal):
        await join(ui,M,items,format.value,signal);
      const media=el(gif?"img":audio?"audio":"video",gif?{alt:"GIF"}:{controls:true,playsInline:true});
      showURL(media,blob);
      ui.result.append(media,download(blob,gif?"clip.gif":"joined."+format.value));
    } finally {inputs.forEach(i=>i.dispose());}
  },true));
}
