import {el,L,t,label,grid,row,select,hint,number,check,picker,checkFiles,ensure,bitmap,encode,download,archive,showURL,size,base} from "./ui.js?v=2";

function render(image,width,height,crop,angle,white) {
  ensure(width>0 && height>0 && width*height<=16777216 && Math.max(width,height)<=8192,
    "Çıktıyı 16 MP ve her kenarı 8192 piksel altında tut.","Keep the output under 16 MP and 8192 pixels per side.");
  const canvas = el("canvas",{width,height});
  const ctx=canvas.getContext("2d");
  if (white) { ctx.fillStyle="#fff"; ctx.fillRect(0,0,width,height); }
  ctx.imageSmoothingQuality="high";
  ctx.translate(width/2,height/2);
  ctx.rotate(angle*Math.PI/180);
  const [w,h] = angle%180 ? [height,width] : [width,height];
  ctx.drawImage(image,...crop,-w/2,-h/2,w,h);
  return canvas;
}

export function mount(ui,id) {
  const resize=id==="resize", compress=id==="compress";
  const fmt=select([["jpeg","JPG"],["webp","WebP"],["png","PNG"]]);
  const webp = el("canvas",{width:1,height:1}).toDataURL("image/webp").startsWith("data:image/webp");
  if (!webp) fmt.querySelector('[value="webp"]').remove();
  if (id==="heic") fmt.value="jpeg";
  if (compress && webp) fmt.value="webp";
  const quality=el("input",{type:"range",min:10,max:100,value:compress?76:92});
  const percent=el("output",{textContent:quality.value+"%"});
  quality.oninput=()=>percent.textContent=quality.value+"%";
  const qualityField=label(el("span",{},L("Kalite","Quality")," · ",percent),quality);
  fmt.onchange=() => qualityField.hidden=fmt.value==="png";
  const edge=select([["0","Özgün","Original"],["2560","2560 px"],["1920","1920 px"],["1280","1280 px"],["800","800 px"]]);
  if (compress) edge.value="1920";
  const preview=el("img",{hidden:true,alt:""});
  const dimensions=el("small");
  const width=number("",1,8192,1),height=number("",1,8192,1),lock=el("input",{type:"checkbox",checked:true});
  const rotation=select([[0,"0°"],[90,"90°"],[180,"180°"],[270,"270°"]]);
  const x=number(0,0,50000,1),y=number(0,0,50000,1),cw=number("",1,50000,1),ch=number("",1,50000,1);
  const cropFields=grid(label(L("Sol (px)","Left (px)"),x),label(L("Üst (px)","Top (px)"),y),
    label(L("Alan eni","Crop width"),cw),label(L("Alan boyu","Crop height"),ch));
  const options = el("div",{hidden:true,className:"resize-options"},
    el("details",{},el("summary",{},L("Kırpma alanı","Crop area")),cropFields),
    grid(label(L("Genişlik (px)","Width (px)"),width),label(L("Yükseklik (px)","Height (px)"),height),label(L("Döndür","Rotate"),rotation)),
    check(L("En boy oranını koru","Keep aspect ratio"),lock));
  let files=[],source,frame;
  const canvas=el("canvas",{hidden:true});
  function crop() {
    ensure(+x.value + +cw.value <= source.width && +y.value + +ch.value <= source.height,
      "Kırpma alanı fotoğraf sınırlarını aşıyor.","The crop goes outside the photo.");
    return [+x.value,+y.value,+cw.value,+ch.value];
  }
  function update(event) {
    if (!source) return;
    if (lock.checked) {
      const ratio=rotation.value%180 ? ch.value/cw.value : cw.value/ch.value;
      if (event?.target===height) width.value=Math.max(1,Math.round(height.value*ratio));
      else height.value=Math.max(1,Math.round(width.value/ratio));
    }
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if (!source || !width.value || !height.value) return;
      try {
        const scale=Math.min(1,720/Math.max(+width.value,+height.value));
        const c=render(source,Math.max(1,Math.round(width.value*scale)),Math.max(1,Math.round(height.value*scale)),crop(),+rotation.value,false);
        canvas.width=c.width;
        canvas.height=c.height;
        canvas.getContext("2d").drawImage(c,0,0);
        canvas.hidden=false;
      } catch (e) { canvas.hidden=true; ui.error(e); }
    });
  }
  options.oninput=event=>{
    if (event.target===rotation || cropFields.contains(event.target)) {
      width.value=rotation.value%180 ? ch.value : cw.value;
      height.value=rotation.value%180 ? cw.value : ch.value;
    }
    update(event);
  };
  const pick=picker(id==="heic"?".heic,.heif,image/heic,image/heif":"image/*,.heic,.heif",id==="heic"?"HEIC / HEIF":resize?L("Fotoğraf","Photo"):L("Fotoğraflar","Photos"),async (list,current)=>{
    source?.close();
    files=[]; source=null;
    options.hidden=canvas.hidden=preview.hidden=true;
    dimensions.textContent="";
    showURL(preview,null);
    try {
      checkFiles(list,30,100);
      if (resize) {
        const image=await bitmap(list[0]);
        if (!current()) { image.close(); return; }
        source=image;
        cw.value=source.width; ch.value=source.height;
        x.value=y.value=rotation.value=0;
        width.value=source.width; height.value=source.height;
        if (source.width*source.height>16777216) {
          const scale=Math.sqrt(16000000/(source.width*source.height));
          width.value=Math.round(source.width*scale); height.value=Math.round(source.height*scale);
        }
        options.hidden=false;
        dimensions.textContent=source.width+" × "+source.height+" px";
        update();
      } else {
        preview.hidden=id==="heic" || /hei[cf]/i.test(list[0].name);
        showURL(preview,list[0]);
      }
      files=list;
    } catch (err) { if (current()) ui.error(err); }
  },!resize);
  ui.fields.append(pick,resize?canvas:preview);
  if (resize) ui.fields.append(dimensions,options);
  ui.fields.append(grid(label(L("Biçim","Format"),fmt),!resize ? label(L("Uzun kenar sınırı","Longest edge"),edge):null,qualityField),
    hint("JPG şeffaf alanları beyaz yapar. Animasyonlarda tek kare alınır.","JPG flattens transparency to white. Animated images export one frame."),
    ui.action(resize?L("Uygula","Apply"):compress?L("Sıkıştır","Compress"):L("Dönüştür","Convert"),async signal=>{
      checkFiles(files,30,100);
      const entries=[];
      const ext=fmt.value==="jpeg"?"jpg":fmt.value;
      for (const [i,file] of files.entries()) {
        signal.throwIfAborted();
        const img=resize?source:await bitmap(file);
        try {
          const scale=Math.min(1,(+edge.value||Infinity)/Math.max(img.width,img.height));
          const w=resize?+width.value:Math.max(1,Math.round(img.width*scale));
          const h=resize?+height.value:Math.max(1,Math.round(img.height*scale));
          const out=render(img,w,h,resize?crop():[0,0,img.width,img.height],+rotation.value,fmt.value==="jpeg");
          const blob=await encode(out,"image/"+fmt.value,quality.value/100);
          out.width=out.height=1;
          entries.push([base(file)+"-"+w+"x"+h+"."+ext,blob]);
          ensure(entries.reduce((s,e)=>s+e[1].size,0)<=120*1048576,"Daha az dosya seç.","Choose fewer files.");
        } finally { if (!resize) img.close(); }
        ui.progress((i+1)/files.length);
      }
      const before=files.reduce((s,f)=>s+f.size,0),after=entries.reduce((s,e)=>s+e[1].size,0);
      ui.result.append(el("strong",{},size(before)+" → "+size(after)+" ("+(after>=before?"+":"")+Math.round(100*(after-before)/before)+"%)"));
      if (entries.length>1) ui.result.append(download(await archive(entries),"images.zip"));
      else {
        const output=el("img",{alt:t("Sonuç","Result")});
        showURL(output,entries[0][1]);
        ui.result.append(output);
      }
      for (const [name,blob] of entries) ui.result.append(download(blob,name));
    },!resize));
}
