import {el,t,L,button,row,grid,number,label,select,hint,picker,download,showURL,checkFiles,base,size,ensure,UserError} from "./ui.js?v=2";

function range(value) {
  const slider = el("input",{type:"range",min:0,max:100,value});
  const readout = el("output",{textContent:value+"%"});
  slider.oninput = () => readout.textContent = slider.value+"%";
  return {slider,readout};
}
async function encoder(M,codec) {
  if (codec==="mp3" && !await M.canEncodeAudio(codec)) (await import("./vendor/mp3.mjs")).registerMp3Encoder();
  if (codec==="aac" && !await M.canEncodeAudio(codec)) (await import("./vendor/aac.mjs")).registerAacEncoder();
}
function open(M,file) {
  return new M.Input({source:new M.BlobSource(file),formats:M.ALL_FORMATS.filter(x=>!(x instanceof M.HlsInputFormat))});
}
const unsupported = () => new UserError(t(
  "Tarayıcın bu ses veya video biçimini işleyemedi. Farklı bir çıktı biçimi veya güncel Chrome dene.",
  "Your browser could not process this audio or video format. Try another output format or a recent Chrome version."));

// Mix a few seconds at a time instead of decoding both files into full-length PCM arrays.
async function mix(M,source,channels,duration,signal,close=true,fade=0,progress=()=>{}) {
  const rate = 48000;
  for (let offset=0;offset<duration;offset+=4) {
    signal.throwIfAborted();
    const length = Math.min(4,duration-offset);
    const ctx = new OfflineAudioContext(2,Math.max(1,Math.round(length*rate)),rate);
    for (const {sink,level,start,end} of channels) {
      const from = start+offset;
      if (from>=end) continue;
      const gain = ctx.createGain();
      gain.gain.value = level;
      if (fade>0) {
        const scale=t=>level*Math.max(0,Math.min(1,t/fade,(duration-t)/fade));
        gain.gain.setValueAtTime(scale(offset),0);
        for (const point of [fade,duration-fade,offset+length]) if (point>offset && point<=offset+length)
          gain.gain.linearRampToValueAtTime(scale(point),point-offset);
      }
      gain.connect(ctx.destination);
      for await (const {buffer,timestamp} of sink.buffers(from,Math.min(end,from+length))) {
        signal.throwIfAborted();
        const cut = Math.max(0,from-timestamp);
        if (cut>=buffer.duration) continue;
        const part = ctx.createBufferSource();
        part.buffer = buffer;
        part.connect(gain);
        part.start(Math.max(0,timestamp-from),cut);
      }
    }
    await source.add(await ctx.startRendering());
    progress((offset+length)/duration);
  }
  if (close) source.close();
}

export function mount(ui,id) {
  const isAudio = id==="audio", edit = id==="edit";
  const player = el(isAudio?"audio":"video",{controls:true,playsInline:true,hidden:true,preload:"metadata"});
  const info = el("small",{hidden:true});
  const start = number(0,0,86400), end = number("",0,86400);
  end.required = false;
  const format = select(isAudio ? [["mp3","MP3"],["wav","WAV"],["m4a","M4A · AAC"],["ogg","OGG · Opus"]] :
    [["mp4","MP4 · H.264"],["webm","WebM · VP8"]]);
  const quality = select(isAudio ? [["128","128 kbps"],["192","192 kbps"],["256","256 kbps"]] :
    [["0.55","Küçük dosya","Smaller file"],["1","Dengeli","Balanced"],["2","Yüksek","High"]]);
  quality.selectedIndex = 1;
  format.onchange = () => quality.disabled = format.value==="wav";
  const resolution = select([["480","480p"],["720","720p"],["1080","1080p"],["0","Özgün","Original"]]);
  resolution.value = edit?"0":"720";
  const original = range(100), music = range(60);
  const rotate=select([[0,"0°"],[90,"90°"],[180,"180°"],[270,"270°"]]);
  const framing=select([["0","Tam kare","Full frame"],["1","1∶1"],["1.7777778","16∶9"],["0.5625","9∶16"],["0.8","4∶5"]]);
  const flip=el("input",{type:"checkbox"});
  const fade=number(0,0,10,.1);
  const skip = number(0,0,86400);
  const songPlayer = el("audio",{controls:true,hidden:true,preload:"metadata"});
  let file, song;
  const choose = picker(isAudio ? "audio/*,video/*":"video/*",isAudio ? L("Ses veya video","Audio or video"):L("Video","Video"),([f])=>{
    file=f;
    start.value=0;
    end.value="";
    player.hidden = info.hidden = true;
    player.onloadedmetadata = () => {
      player.hidden = false;
      info.hidden = false;
      info.textContent = (player.videoWidth ? player.videoWidth+" × "+player.videoHeight+" · " : "")+
        (Number.isFinite(player.duration)?player.duration.toFixed(2)+" s":"");
    };
    player.onerror = () => {
      info.hidden=false;
      info.replaceChildren(L("Önizleme desteklenmiyor. Dönüştürmeyi deneyebilirsin.","Preview unavailable. You can still try converting."));
    };
    showURL(player,f);
  });
  const volume = (caption,v)=>label(el("span",{},caption," · ",v.readout),v.slider);
  ui.fields.append(choose,player,info,grid(label(L("Çıktı","Output"),format),
    isAudio?null:label(L("Çözünürlük","Resolution"),resolution),label(L("Kalite","Quality"),quality)));
  if (edit || isAudio) {
    const mark = (field,name)=>button(name,()=>{
      if (!player.readyState) return;
      field.value=player.currentTime.toFixed(2);
      ui.reset();
    });
    const marks=row(mark(start,L("Buradan başlat","Set start here")),mark(end,L("Burada bitir","Set end here")));
    marks.hidden=true;
    player.addEventListener("loadedmetadata",()=>{ marks.hidden=false; });
    player.addEventListener("emptied",()=>{ marks.hidden=true; });
    ui.fields.append(marks,grid(label(L("Başlangıç (sn)","Start (s)"),start),label(L("Bitiş (sn)","End (s)"),end)),
      hint("Bitişi boş bırakırsan dosyanın sonuna kadar alınır.","Leave the end blank to use the rest of the file."));
    start.onchange = () => { if (player.readyState) player.currentTime=+start.value; };
  }
  if (edit) {
    ui.fields.append(grid(label(L("Ortadan kırp","Center crop"),framing),label(L("Döndür","Rotate"),rotate)),
      el("label",{className:"tick"},flip,L("Yatay çevir","Mirror horizontally")),label(L("Ses giriş ve çıkış geçişi (sn)","Audio fade in and out (s)"),fade));
    original.slider.max=180;
    original.slider.addEventListener("input",()=>{ player.volume=Math.min(1,+original.slider.value/100); });
    music.slider.addEventListener("input",()=>{ songPlayer.volume=+music.slider.value/100; });
    const mixFields = grid(volume(L("Eklenen müzik","Added music"),music),label(L("Müziği başlat (sn)","Music source offset (s)"),skip));
    mixFields.hidden=true;
    const track = picker("audio/*",L("Müzik ekle (isteğe bağlı)","Add music (optional)"),([f])=>{
      song=f;
      skip.value=0;
      songPlayer.hidden = mixFields.hidden = !f;
      songPlayer.volume=+music.slider.value/100;
      showURL(songPlayer,f);
      if (!f) songPlayer.load();
    },false,true);
    ui.fields.append(volume(L("Video sesi","Original audio"),original),track,songPlayer,mixFields);
  }
  ui.fields.append(hint("En fazla 200 MB. Biçimler cihaz ve tarayıcı desteğine bağlıdır. İlk kullanımda kodlayıcı yüklenebilir.",
    "Up to 200 MB. Formats depend on your device and browser. An encoder may load on first use."),
    ui.action(edit ? L("Videoyu oluştur","Export video") : L("Dönüştür","Convert"),run,true));

  async function run(signal) {
    checkFiles([file,song].filter(Boolean),2,200);
    ensure(file,"Önce dosya seç.","Choose a file first.");
    player.pause();
    songPlayer.pause();
    const M = await import("./vendor/mediabunny.min.mjs");
    const input=open(M,file);
    let extra, conversion, output;
    const abort = () => { if (conversion?.state==="executing") conversion.cancel().catch(()=>{}); };
    signal.addEventListener("abort",abort,{once:true});
    try {
      const [v,a,total] = await Promise.all([input.getPrimaryVideoTrack(),input.getPrimaryAudioTrack(),input.computeDuration()]);
      ensure(isAudio ? a : v,"Gerekli ses veya video kanalı bulunamadı.","Required audio or video track not found.");
      const from=+start.value, to=end.value ? Math.min(+end.value,total) : total;
      ensure(from<to && (!end.value || +end.value<=total+.1),"Başlangıç ve bitişi dosya süresine göre kontrol et.","Check the start and end against the file duration.");
      const duration=to-from;
      const ext=format.value, mp4=ext==="mp4";
      const Format = {mp4:M.Mp4OutputFormat,webm:M.WebMOutputFormat,mp3:M.Mp3OutputFormat,
        m4a:M.Mp4OutputFormat,wav:M.WavOutputFormat,ogg:M.OggOutputFormat}[ext];
      const codec = {mp4:"aac",webm:"opus",m4a:"aac",mp3:"mp3",ogg:"opus",wav:"pcm-s16"}[ext];
      const volume = +original.slider.value/100;
      const manual = Boolean(song || (a && volume>0 && (volume!==1 || +fade.value>0)));
      const sound = Boolean(a && volume>0);
      if (!isAudio) ensure(await M.canEncodeVideo(mp4?"avc":"vp8"),
        "Bu cihaz seçili video biçimini yazamıyor. Diğer biçimi dene.",
        "This device cannot encode the selected video format. Try the other format.");
      if (sound || song) await encoder(M,codec);
      const target = new M.BufferTarget();
      output = new M.Output({format:new Format(),target});
      const video={discard:isAudio};
      let estimate=0;
      if (!isAudio) {
        let [w,h]=await Promise.all([v.getDisplayWidth(),v.getDisplayHeight()]);
        video.rotate=+rotate.value;
        video.flip=flip.checked;
        video.allowTransformationMetadata=false;
        if (+rotate.value%180) [w,h]=[h,w];
        const ratio=+framing.value;
        if(ratio) {
          const width=Math.max(2,2*Math.floor(Math.min(w,h*ratio)/2)),height=Math.max(2,2*Math.floor(Math.min(h,w/ratio)/2));
          video.crop={left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height};
          w=width;h=height;
        }
        const short=Math.min(w,h);
        const edge=Math.min(+resolution.value||short,short);
        const rate=Math.round(Math.max(300000,1600000*(edge/720)**1.65)*Number(quality.value));
        Object.assign(video,{codec:mp4?"avc":"vp8",bitrate:rate,forceTranscode:true});
        if (edge<short) video[w<h?"width":"height"]=edge;
        estimate = rate;
      }
      const rate = isAudio ? Number(quality.value)*1000 : 128000;
      estimate += ext==="wav" ? 1536000 : rate;
      ensure(estimate*duration/8 < 250*1048576,
        "Tahmini çıktı çok büyük. Süreyi veya kaliteyi azalt.","Estimated output too large. Reduce length or quality.");
      const audio = manual || !sound ? {discard:true} :
        ext==="wav" ? {codec,numberOfChannels:2,sampleRate:48000} : {codec,bitrate:rate,numberOfChannels:2,sampleRate:48000,forceTranscode:true};
      const channels=[];
      if (manual) {
        if (sound) channels.push({sink:new M.AudioBufferSink(a),level:volume,start:from,end:to});
        if (song) {
          extra=open(M,song);
          const track=await extra.getPrimaryAudioTrack();
          const songEnd=await extra.computeDuration();
          ensure(track && songEnd>+skip.value,"Eklenen ses ve başlangıç zamanını kontrol et.","Check the added track and offset.");
          channels.push({sink:new M.AudioBufferSink(track),level:+music.slider.value/100,start:+skip.value,end:songEnd});
        }
      }
      signal.throwIfAborted();
      conversion=await M.Conversion.init({input,output,tracks:"primary",video,audio,tags:manual ? undefined : {},
        trim:{start:from,end:to},composable:manual,showWarnings:false});
      if (!conversion.isValid || (!isAudio && !conversion.utilizedTracks.includes(v)) ||
        (sound && !manual && !conversion.utilizedTracks.includes(a))) throw unsupported();
      conversion.onProgress = p=>ui.progress(p);
      signal.throwIfAborted();
      if (manual) {
        const source = new M.AudioBufferSource({codec,bitrate:rate});
        output.addAudioTrack(source);
        await output.start();
        await Promise.all([conversion.execute(),mix(M,source,channels,duration,signal,true,Math.min(+fade.value,duration/2))]);
        await output.finalize();
      } else await conversion.execute();
      signal.throwIfAborted();
      const type = isAudio ? "audio/"+({m4a:"mp4",mp3:"mpeg"}[ext]||ext) : "video/"+ext;
      const blob=new Blob([target.buffer],{type});
      const preview=el(isAudio?"audio":"video",{controls:true,playsInline:true,preload:"metadata"});
      preview.onerror=()=>{ preview.hidden=true; };
      showURL(preview,blob);
      ui.result.append(preview,download(blob,base(file)+"-out."+ext),hint(
        "Kaynak "+size(file.size)+" · Çıktı "+size(blob.size),
        "Source "+size(file.size)+" · Output "+size(blob.size)));
    } catch (error) {
      abort();
      if (output?.state==="started") await output.cancel().catch(()=>{});
      throw error instanceof UserError ? error : unsupported();
    } finally {
      signal.removeEventListener("abort",abort);
      input.dispose();
      extra?.dispose();
    }
  }
}

export {encoder, open, mix, unsupported};
