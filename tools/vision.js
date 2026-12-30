import {el,t,L,label,select,button,copy,row,hint,picker,checkFiles,bitmap,encode,download,base,showURL,ensure} from "./ui.js?v=2";
const path=file=>new URL("./vendor/vision/"+file,import.meta.url).href;

async function remove(canvas,signal) {
  const temp=el("canvas",{width:320,height:320});
  const ctx=temp.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(canvas,0,0,320,320);
  const pixels=ctx.getImageData(0,0,320,320);
  const worker=new Worker(path("bg.js"));
  try {
    const mask=await new Promise((resolve,reject)=>{
      worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.alpha);
      worker.onerror=reject;
      signal.addEventListener("abort",()=>reject(signal.reason),{once:true});
      worker.postMessage(pixels.data);
    });
    for(let i=0;i<mask.length;i++) pixels.data[i*4+3]=mask[i];
    ctx.putImageData(pixels,0,0);
    const dest=canvas.getContext("2d");
    dest.globalCompositeOperation="destination-in";
    dest.imageSmoothingQuality="high";
    dest.drawImage(temp,0,0,canvas.width,canvas.height);
  } finally { worker.terminate(); }
}
async function recognize(ui,canvas,language,signal) {
  const {default:Tesseract}=await import("./vendor/vision/ocr.mjs");
  const create=Tesseract.createWorker(language,1,{
    workerPath:path("worker.min.js"),corePath:path("tesseract-core-lstm.js"),
    workerBlobURL:false,langPath:path(""),cacheMethod:"none",
    logger:msg=>{ if (!signal.aborted && msg.status==="recognizing text")ui.progress(msg.progress); },
    errorHandler:()=>{}
  });
  const abort=new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(signal.reason),{once:true}));
  let worker;
  try {
    worker=await Promise.race([create,abort]);
    const {data}=await Promise.race([worker.recognize(canvas),abort]);
    return data.text.trim();
  } finally {
    if(worker) await worker.terminate();
    else create.then(w=>w.terminate(),()=>{});
  }
}
export function mount(ui,id) {
  const ocr=id==="ocr";
  const lang=select([["tur+eng","Türkçe + English"],["tur","Türkçe"],["eng","English"]]);
  let files=[];
  const image=el("img",{hidden:true,alt:""});
  const pick=picker("image/*,.heic,.heif",L("Görsel seç","Choose image"),list=>{
    files=list;
    image.hidden=/\.hei[cf]$/i.test(list[0].name);
    showURL(image,list[0]);
  });
  ui.fields.append(pick,image,ocr?label(L("Metin dili","Text language"),lang):
    hint("Belirgin bir ana nesne en iyi sonucu verir. Çıktı en fazla 3200 px.","A clear foreground subject works best. Output up to 3200 px."),
    hint("İlk işlemde cihazına model indirilir. Görselin gönderilmez.","The first run downloads a model. Your image stays on your device."),
    ui.action(ocr?L("Yazıyı tanı","Recognize text"):L("Arka planı kaldır","Remove background"),async signal=>{
      checkFiles(files,1,32);
      const img=await bitmap(files[0]);
      const scale=Math.min(1,(ocr?2400:3200)/Math.max(img.width,img.height));
      const canvas=el("canvas",{width:Math.max(1,Math.round(img.width*scale)),height:Math.max(1,Math.round(img.height*scale))});
      const ctx=canvas.getContext("2d");
      if (ocr) {ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);}
      ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
      signal.throwIfAborted();
      if (ocr) {
        const value=await recognize(ui,canvas,lang.value,signal);
        ensure(value,"Yazı bulunamadı. Daha net bir görsel dene.","No text found. Try a clearer image.");
        const output=el("textarea",{value,rows:9});
        ui.result.append(label(L("Metni seç ve düzenle","Select and edit text"),output),
          row(button(L("Tümünü seç","Select all"),()=>output.select()),copy(output)),
          download(new Blob([value],{type:"text/plain;charset=utf-8"}),base(files[0])+".txt"));
      } else {
        await remove(canvas,signal);
        canvas.className="transparency";
        ui.result.append(canvas,download(await encode(canvas),base(files[0])+"-cutout.png"));
      }
    },true));
}
