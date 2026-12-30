import {el,L,t,label,picker,hint,bitmap,checkFiles,encode,row,button,select,download,ensure,pause} from "./ui.js?v=2";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function detect(src) {
  const {width:w,height:h}=src;
  const pixels=src.getContext("2d").getImageData(0,0,w,h).data;
  const corners=[{x:0,y:0},{x:w-1,y:0},{x:w-1,y:h-1},{x:0,y:h-1}];
  const points=corners.map(()=>({d:Infinity}));
  const step=Math.max(1,Math.floor(w/550));
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
    const i=4*(y*w+x);
    if(pixels[i]+pixels[i+1]+pixels[i+2]<540)continue;
    for(let n=0;n<4;n++){
      const d=Math.abs(x-corners[n].x)/w+Math.abs(y-corners[n].y)/h;
      if(d<points[n].d)points[n]={x,y,d};
    }
  }
  return points.every(p=>p.d<.55)?points:corners;
}
async function straighten(src,p,mode) {
  const [a,b,c,d]=p;
  const w=Math.round(Math.max(dist(a,b),dist(c,d))),h=Math.round(Math.max(dist(a,d),dist(b,c)));
  ensure(w>10 && h>10 && p.every((v,i)=>{
    const u=p[(i+1)%4],q=p[(i+2)%4];
    return (u.x-v.x)*(q.y-u.y)-(u.y-v.y)*(q.x-u.x)>0;
  }),"Köşeler kesişmemeli. Sırayla yerleştir.","Place the four corners without crossing.");
  // Project output coordinates onto the quadrilateral in the source.
  const dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x;
  const dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
  const det=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/det,k=(dx1*dy3-dx3*dy1)/det;
  const pixels=src.getContext("2d").getImageData(0,0,src.width,src.height).data;
  const out=el("canvas",{width:w,height:h}),ctx=out.getContext("2d");
  const dest=ctx.createImageData(w,h);
  for(let y=0;y<h;y++){
    if(y%180===0)await pause();
    const v=y/h;
    for(let x=0;x<w;x++){
      const u=x/w,den=g*u+k*v+1;
      const at=q=>Math.round((a[q]+(b[q]*(1+g)-a[q])*u+(d[q]*(1+k)-a[q])*v)/den);
      const i=(at("y")*src.width+at("x"))*4,j=(y*w+x)*4;
      const gray=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
      for(let n=0;n<3;n++)dest.data[j+n]=mode==="bw"?(gray<148?0:255):mode==="gray"?gray:mode==="color"?pixels[i+n]:(pixels[i+n]-127)*1.48+148;
      dest.data[j+3]=255;
    }
  }
  ctx.putImageData(dest,0,0);
  return out;
}
export function mount(ui) {
  const src=el("canvas"),canvas=el("canvas",{className:"canvas-frame",hidden:true});
  const mode=select([["boost","Belge","Enhanced"],["color","Renkli","Color"],["gray","Gri","Grayscale"],["bw","Siyah beyaz","Black and white"]]);
  let points=[],drag=-1;
  function paint() {
    const ctx=canvas.getContext("2d");
    ctx.drawImage(src,0,0);
    ctx.strokeStyle="#ffda54";ctx.fillStyle="#ffda5420";ctx.lineWidth=src.width/200;
    ctx.beginPath();for(const p of points)ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();ctx.stroke();
    for(const p of points){ctx.beginPath();ctx.arc(p.x,p.y,src.width*.024,0,Math.PI*2);ctx.fillStyle="#7368de";ctx.fill();ctx.stroke();}
  }
  const pos=e=>{const r=canvas.getBoundingClientRect();return {x:Math.min(canvas.width-1,Math.max(0,(e.clientX-r.left)*canvas.width/r.width)),y:Math.min(canvas.height-1,Math.max(0,(e.clientY-r.top)*canvas.height/r.height))};};
  canvas.onpointerdown=e=>{
    if(ui.fields.disabled)return;
    const point=pos(e),d=points.map(v=>dist(v,point));
    drag=d.indexOf(Math.min(...d));canvas.setPointerCapture(e.pointerId);ui.reset();
  };
  canvas.onpointermove=e=>{if(drag>=0){points[drag]=pos(e);paint();}};
  canvas.onlostpointercapture=()=>drag=-1;
  const pick=picker("image/*,.heic",L("Belge fotoğrafı çek veya seç","Take or choose a document photo"),async(files,current)=>{
    try{
      points=[];canvas.hidden=true;
      checkFiles(files,1,32);
      const image=await bitmap(files[0]);
      if(!current()){image.close();return;}
      const scale=Math.min(1,2300/Math.max(image.width,image.height));
      canvas.width=src.width=Math.round(image.width*scale);canvas.height=src.height=Math.round(image.height*scale);
      src.getContext("2d",{willReadFrequently:true}).drawImage(image,0,0,src.width,src.height);
      image.close();points=detect(src);paint();canvas.hidden=false;
    } catch(e){if(current())ui.error(e);}
  });
  const capture=el("input",{type:"file",accept:"image/*",hidden:true});
  capture.setAttribute("capture","environment");
  capture.onchange=()=>{
    if(!capture.files.length)return;
    const f=pick.querySelector("input");f.files=capture.files;f.dispatchEvent(new Event("change"));capture.value="";
  };
  ui.fields.append(pick,capture,row(button(L("Kamerayı aç","Open camera"),()=>capture.click()),
    button(L("Köşeleri bul","Detect corners"),()=>{if(points.length){ui.reset();points=detect(src);paint();}})),
    hint("Dört köşeyi sürükleyerek sayfayı hizala.","Drag the four corners to align the page."),canvas,label(L("Filtre","Filter"),mode),
    ui.action(L("Belgeyi düzelt","Scan document"),async()=>{
      ensure(points.length,"Belge seç.","Choose a document.");
      const out=await straighten(src,points,mode.value);
      const jpg=await encode(out,"image/jpeg",.94);
      const {PDFDocument}=await import("./vendor/pdf.mjs");
      const pdf=await PDFDocument.create(),pic=await pdf.embedJpg(await jpg.arrayBuffer());
      const size=pic.scaleToFit(842,842);
      pdf.addPage([size.width,size.height]).drawImage(pic,{x:0,y:0,...size});
      ui.result.append(out,download(new Blob([await pdf.save()],{type:"application/pdf"}),"scan.pdf"),download(jpg,"scan.jpg"));
    }));
}
