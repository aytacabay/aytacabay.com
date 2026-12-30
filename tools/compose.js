import {el,L,label,grid,select,number,picker,ensure,checkFiles,encode,download,archive,bitmap,base,hint} from "./ui.js?v=2";

export function cover(ctx,img,x,y,w,h,contain=false) {
  const ratio=(contain?Math.min:Math.max)(w/img.width,h/img.height);
  const a=img.width*ratio,b=img.height*ratio;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);ctx.restore();
}
export function mount(ui,id) {
  const collage=id==="collage";
  const bg=el("input",{type:"color",value:"#ffffff"});
  const text=el("input",{placeholder:"©",maxLength:100});
  const alpha=el("input",{type:"range",min:10,max:100,value:70});
  const width=number(24,5,85,1);
  const shape=select([["1","1∶1"],["0.8","4∶5"],["1.77778","16∶9"],["0.5625","9∶16"]]);
  const columns=select([[2,"2"],[3,"3"],[1,"1"],[4,"4"]]);
  const gap=number(14,0,50,1);
  const place=select([["br","Sağ alt","Bottom right"],["bl","Sol alt","Bottom left"],["c","Orta","Center"],["tl","Sol üst","Top left"],["tr","Sağ üst","Top right"]]);
  let files=[],logoFile;
  ui.fields.append(picker("image/*,.heic",L("Fotoğraflar","Photos"),list=>files=list,true,true));
  if(collage)ui.fields.append(grid(label(L("Oran","Ratio"),shape),label(L("Sütun","Columns"),columns),label(L("Boşluk","Gutter"),gap),label(L("Zemin","Background"),bg)));
  else ui.fields.append(label(L("Filigran yazısı","Watermark text"),text),
    picker("image/*",L("Yazı yerine logo (isteğe bağlı)","Logo instead of text (optional)"),([f])=>logoFile=f,false,true),
    grid(label(L("Konum","Position"),place),label(L("Metin rengi","Text color"),bg),label(L("Genişlik (%)","Width (%)"),width),label(L("Opaklık","Opacity"),alpha)));
  ui.fields.append(hint("En fazla 16 fotoğraf, toplam 80 MB.","Up to 16 photos, 80 MB combined."),
    ui.action(collage?L("Kolaj hazırla","Create collage"):L("Uygula","Apply"),async signal=>{
      checkFiles(files,16,80);
      ensure(collage?files.length>1:logoFile||text.value.trim(),collage?"En az iki fotoğraf seç.":"Yazı gir veya logo seç.",collage?"Select two or more images.":"Enter text or choose a logo.");
      const logo=logoFile?await bitmap(logoFile):null;
      const entries=[];
      const canvas=el("canvas");
      const ctx=canvas.getContext("2d");
      const cols=Math.min(files.length,+columns.value),rows=Math.ceil(files.length/cols);
      if(collage){
        canvas.width=Math.round(2048*Math.min(1,+shape.value));
        canvas.height=Math.round(canvas.width/+shape.value);
        ctx.fillStyle=bg.value;ctx.fillRect(0,0,canvas.width,canvas.height);
      }
      try {
        for(const [i,f] of files.entries()){
          signal.throwIfAborted();
          const img=await bitmap(f);
          try {
            if(collage){
              const j=Math.floor(i/cols),spaces=Math.min(cols,files.length-j*cols);
              const g=+gap.value,w=(canvas.width-g)/spaces,h=(canvas.height-g)/rows;
              cover(ctx,img,g+i%cols*w,g+j*h,w-g,h-g);
            } else {
              const k=Math.min(1,3200/Math.max(img.width,img.height));
              const w=canvas.width=Math.round(img.width*k),h=canvas.height=Math.round(img.height*k);
              ctx.fillStyle="white";ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
              const [a,b]=place.value;
              const rw=w*(+width.value)/100;
              const rh=logo?Math.min(h*.8,rw*logo.height/logo.width):Math.min(h*.2,rw/Math.max(1,text.value.length*.52));
              const bw=logo?rh*logo.width/logo.height:rw;
              const x=b==="l"?w*.04:b==="r"?w*.96-bw:(w-bw)/2,y=a==="b"?h*.94-rh:a==="t"?h*.06:(h-rh)/2;
              ctx.globalAlpha=alpha.value/100;
              if(logo)ctx.drawImage(logo,x,y,bw,rh);
              else{ctx.fillStyle=bg.value;ctx.shadowColor="#0009";ctx.shadowBlur=6;ctx.textBaseline="middle";ctx.textAlign="center";ctx.font="bold "+rh+"px sans-serif";ctx.fillText(text.value,x+bw/2,y+rh/2,bw);}
              entries.push([base(f)+"-mark.jpg",await encode(canvas,"image/jpeg",.92)]);
            }
          } finally {img.close();}
          ui.progress((i+1)/files.length);
        }
      } finally {logo?.close();}
      ui.result.append(canvas);
      if(collage)ui.result.append(download(await encode(canvas,"image/jpeg",.94),"collage.jpg"));
      else {
        if(entries.length>1)ui.result.append(download(await archive(entries),"watermarked.zip"));
        entries.forEach(([name,data])=>ui.result.append(download(data,name)));
      }
    },true));
}
