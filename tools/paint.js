import {el,L,t,grid,row,label,picker,button,bitmap,encode,download,checkFiles} from "./ui.js?v=2";

export function mount(ui) {
  const canvas=el("canvas",{width:1100,height:690,className:"drawing",ariaLabel:t("Çizim alanı","Drawing canvas")});
  const ctx=canvas.getContext("2d");
  const color=el("input",{type:"color",value:"#22212b"});
  const width=el("input",{type:"range",min:1,max:90,value:7});
  const undo=button(L("Geri al","Undo"),()=>{
    if (history.length) ctx.putImageData(history.pop(),0,0);
    undo.disabled=!history.length;
    ui.reset();
  });
  const history=[];
  function remember() {
    if (history.length>=8) history.shift();
    history.push(ctx.getImageData(0,0,canvas.width,canvas.height));
    undo.disabled=false;
  }
  function blank() {
    ctx.fillStyle="white";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ui.reset();
  }
  blank(); undo.disabled=true;
  const pickerEl=picker("image/*",L("Fotoğraf aç (isteğe bağlı)","Open photo (optional)"),async(files,current)=>{
    try {
      checkFiles(files,1,25);
      const image=await bitmap(files[0]);
      if (current()) {
        const scale=Math.min(1,1200/Math.max(image.width,image.height));
        canvas.width=Math.max(1,Math.round(image.width*scale));
        canvas.height=Math.max(1,Math.round(image.height*scale));
        blank();
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        history.length=0; undo.disabled=true;
      }
      image.close();
    } catch(e) { if(current()) ui.error(e); }
  });
  let pointer,prev,erase=false;
  function point(e) {
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left-2)*canvas.width/canvas.clientWidth,(e.clientY-rect.top-2)*canvas.height/canvas.clientHeight];
  }
  function stroke(e) {
    const pos=point(e);
    ctx.lineWidth=+width.value;
    ctx.lineCap="round";
    ctx.strokeStyle=erase?"white":color.value;
    ctx.beginPath();
    ctx.moveTo(...prev);
    ctx.lineTo(...pos);
    ctx.stroke();
    prev=pos;
  }
  canvas.onpointerdown=e=>{
    if (pointer!=null || ui.fields.disabled || e.button!==0) return;
    remember(); ui.reset();
    canvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    prev=point(e);
    stroke(e);
  };
  canvas.onpointermove=e=>{ if (e.pointerId===pointer) stroke(e); };
  canvas.onlostpointercapture=e=>{ if (pointer===e.pointerId) pointer=null; };
  const eraser=button(L("Silgi","Eraser"),()=>{
    erase=!erase;
    eraser.setAttribute("aria-pressed",erase);
  });
  eraser.setAttribute("aria-pressed",false);
  color.oninput=()=>{ erase=false; eraser.setAttribute("aria-pressed",false); };
  ui.fields.append(pickerEl,grid(label(L("Renk","Color"),color),label(L("Kalınlık","Width"),width)),canvas,
    row(undo,eraser,button(L("Temizle","Clear"),()=>{ remember(); blank(); })),
    ui.action(L("PNG hazırla","Export PNG"),async()=>ui.result.append(download(await encode(canvas),"paint.png"))));
}
