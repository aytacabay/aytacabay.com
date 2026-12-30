import {el,t,L,label,copy,picker,checkFiles,ensure,bitmap,encode,download} from "./ui.js?v=2";

export function mount(ui,id) {
  if (id==="qr") {
    const text=el("textarea",{rows:4,maxLength:1800,spellcheck:false});
    ui.fields.append(label(L("Metin veya bağlantı","Text or link"),text),
      ui.action(L("QR kod oluştur","Generate QR code"),async()=>{
        const bytes=new TextEncoder().encode(text.value);
        ensure(bytes.length>0 && bytes.length<=1800,"1–1800 bayt metin gir.","Enter 1–1800 bytes of text.");
        const {qrcode}=await import("./vendor/qr.mjs");
        qrcode.stringToBytes=s=>Array.from(new TextEncoder().encode(s));
        const code=qrcode(0,"M");
        code.addData(text.value,"Byte");
        code.make();
        const n=code.getModuleCount();
        const cell=Math.floor(1100/(n+8));
        const canvas=el("canvas",{width:cell*(n+8),height:cell*(n+8)});
        const ctx=canvas.getContext("2d");
        ctx.fillStyle="white";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle="black";
        for (let r=0;r<n;r++) for(let c=0;c<n;c++) if(code.isDark(r,c)) ctx.fillRect((c+4)*cell,(r+4)*cell,cell,cell);
        ui.result.append(canvas,download(await encode(canvas),"qr.png"));
      }));
  } else {
    let files=[];
    ui.fields.append(picker("image/*",L("QR kod görseli","QR image"),list=>files=list),
      ui.action(L("Kodu oku","Read code"),async()=>{
        checkFiles(files,1,25);
        const {default:scan}=await import("./vendor/reader.mjs");
        const img=await bitmap(files[0]);
        const scale=Math.min(1,1800/Math.max(img.width,img.height));
        const c=el("canvas",{width:Math.max(1,Math.round(img.width*scale)),height:Math.max(1,Math.round(img.height*scale))});
        const ctx=c.getContext("2d");
        ctx.drawImage(img,0,0,c.width,c.height);
        img.close();
        const result=scan(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
        ensure(result,"QR kod bulunamadı. Daha net bir görsel seç.","No QR code found. Choose a clearer image.");
        const field=el("textarea",{value:result.data,readOnly:true,rows:4});
        ui.result.append(label(L("İçerik","Content"),field),copy(field));
      }));
  }
}
