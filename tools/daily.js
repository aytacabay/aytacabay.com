import {el,L,t,label,row,grid,number,hint,button} from "./ui.js?v=2";

function contrast({fields}) {
  const bg=el("input",{type:"color",value:"#ffda54"});
  const fg=el("input",{type:"color",value:"#22212b"});
  const preview=el("canvas",{width:600,height:130});
  const data=el("div",{className:"metric"});
  const details=el("div");
  function rgb(value) { return value.slice(1).match(/../g).map(v=>parseInt(v,16)); }
  function light(value) {
    const [r,g,b]=rgb(value).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function render() {
    const ctx=preview.getContext("2d");
    ctx.fillStyle=bg.value;
    ctx.fillRect(0,0,600,130);
    ctx.fillStyle=fg.value;
    ctx.textAlign="center";
    ctx.font="bold 60px system-ui";
    ctx.fillText("Aa Bb 123",300,86);
    const [a,b]=[light(fg.value),light(bg.value)].sort((x,y)=>y-x);
    const ratio=(a+.05)/(b+.05);
    data.textContent=ratio.toFixed(2)+"∶1 · "+(ratio>=7?"AAA":ratio>=4.5?"AA":t("Düşük","Low"));
    details.replaceChildren(...[fg,bg].map(n=>el("p",{},n.value.toUpperCase()+" · rgb("+rgb(n.value).join(", ")+")")));
  }
  fields.append(grid(label(L("Yazı","Text"),fg),label(L("Arka plan","Background"),bg)),preview,details,data,
    hint("Normal metin için AA eşiği 4,5 ve AAA eşiği 7.","Normal text thresholds are 4.5 for AA and 7 for AAA."));
  fields.oninput=render; I18n.onChange(render); render();
}
function percent({fields}) {
  const a=number(100,-1e12,1e12),p=number(20,0,1e6),b=number(120,-1e12,1e12);
  const out=el("div",{className:"metric"});
  const change=el("div",{className:"metric"});
  function render() {
    const fmt=n=>n.toLocaleString(I18n.lang,{maximumFractionDigits:5});
    const v=a.valueAsNumber, amount=v*p.valueAsNumber/100;
    out.replaceChildren();
    if (a.validity.valid && p.validity.valid) {
      for (const [k,value] of [[t("Tutar","Amount"),amount],[t("İndirimli","Discounted"),v-amount],[t("Artışlı","Increased"),v+amount]]) {
        out.append(el("p",{},k+" · "+fmt(value)));
      }
    } else out.textContent="—";
    change.textContent=(a.validity.valid && b.validity.valid && v!==0) ?
      fmt((b.valueAsNumber-v)*100/Math.abs(v))+"%" : t("Başlangıç sıfır olamaz.","Initial value must be nonzero.");
  }
  fields.append(grid(label(L("Başlangıç","Initial value"),a),label(L("Yüzde (%)","Percentage (%)"),p)),out,
    el("h2",{},L("Yüzde değişimi","Percentage change")),label(L("Yeni değer","New value"),b),change);
  fields.oninput=render; I18n.onChange(render); render();
}
function dates({fields}) {
  const now=new Date();
  const date=d=>el("input",{type:"date",value:new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()+d)).toISOString().slice(0,10)});
  const a=date(0),b=date(7),out=el("div",{className:"metric"});
  function render() {
    const days=Math.abs(a.valueAsNumber-b.valueAsNumber)/86400000;
    const week=Math.floor(days/7);
    out.replaceChildren(Number.isFinite(days) ? L(days+" gün · "+week+" hafta "+days%7+" gün",
      days+(days===1?" day":" days")+" · "+week+(week===1?" week ":" weeks ")+days%7+(days%7===1?" day":" days")):"—");
  }
  fields.append(grid(label(L("İlk tarih","First date"),a),label(L("İkinci tarih","Second date"),b)),out);
  fields.oninput=render;
  render();
}
export function timer({fields}) {
  const work=number(25,1,180,1),rest=number(5,1,60,1);
  const out=el("div",{className:"metric"});
  const status=el("strong",{role:"status"});
  let nextBreak=false,seconds=1500,until,interval;
  const start=button(L("Başlat","Start"),()=>{
    if (interval) {
      clearInterval(interval); interval=null;
      start.replaceChildren(L("Devam","Resume"));
      return;
    }
    if (!work.reportValidity() || !rest.reportValidity()) return;
    work.disabled=rest.disabled=true;
    until=Date.now()+seconds*1000;
    start.replaceChildren(L("Duraklat","Pause"));
    interval=setInterval(tick,250);
    tick();
  },true);
  function paint() {
    out.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
  }
  function tick() {
    seconds=Math.max(0,Math.ceil((until-Date.now())/1000));
    if (seconds===0) {
      clearInterval(interval);
      interval=null;
      nextBreak=!nextBreak;
      reset();
      status.replaceChildren(nextBreak?L("Süre doldu. Mola zamanı!","Time’s up. Take a break!"):L("Mola bitti.","Break finished."));
    }
    paint();
  }
  function reset() {
    work.disabled=rest.disabled=false;
    seconds=((nextBreak ? rest : work).valueAsNumber||0)*60;
    start.replaceChildren(nextBreak?L("Molayı başlat","Start break"):L("Başlat","Start"));
    status.replaceChildren(nextBreak?L("Mola","Break"):L("Odak","Focus"));
    paint();
  }
  fields.append(grid(label(L("Odak (dk)","Focus (min)"),work),label(L("Mola (dk)","Break (min)"),rest)),status,out,
    row(start,button(L("Sıfırla","Reset"),()=>{ clearInterval(interval); interval=null; nextBreak=false; reset(); })),
    hint("Sayacı kullanırken bu sekmeyi açık tut.","Keep this tab open while using the timer."));
  fields.oninput=reset;
  reset();
}
export function mount(ui,id) {
  ({color:contrast,percent,date:dates,timer})[id](ui);
}
