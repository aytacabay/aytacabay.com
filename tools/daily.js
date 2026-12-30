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
export function timer({fields,screen,onRun,settings={},save}) {
  const work=number(settings.work??25,1,180,1),rest=number(settings.rest??5,1,60,1);
  const out=el("div",{className:"focus-time",role:"timer"});
  const progress=el("progress",{max:1,value:0,ariaHidden:"true"});
  const status=el("strong",{role:"status"});
  const floating=el("div",{className:"focus-clock"});
  const overlay=button("",()=>start.click());
  const clockLabel=el("span");
  floating.append(clockLabel,overlay);
  screen.append(floating);
  let nextBreak=false,remaining=0,duration=0,until=0,interval=null,started=false,completed=false;
  const start=button("",()=>{
    if(interval!==null) {
      tick();
      if(interval===null)return;
      halt();
      paint();
      return;
    }
    if (!work.reportValidity() || !rest.reportValidity()) return;
    work.disabled=rest.disabled=started=true;
    status.replaceChildren(nextBreak?L("Mola","Break"):L("Odak","Focus"));
    until=Date.now()+remaining;
    interval=setInterval(tick,250);
    onRun(true);
    paint();
  },true);
  function halt(){
    if(interval===null)return;
    clearInterval(interval);
    interval=null;
    onRun(false);
  }
  function paint(){
    const seconds=Math.ceil(remaining/1000);
    const str=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,"0")).join(":");
    if(out.textContent!==str)out.textContent=str;
    progress.value=duration ? Math.max(0,1-remaining/duration) : 0;
    const action=interval!==null?t("Duraklat","Pause"):started?t("Devam","Resume"):
      nextBreak?t("Molayı başlat","Start break"):t("Başlat","Start");
    if(start.textContent!==action)start.textContent=overlay.textContent=action;
    const caption=(nextBreak?t("Mola","Break"):t("Odak","Focus"))+" · "+str;
    if(clockLabel.textContent!==caption)clockLabel.textContent=caption;
    floating.classList.toggle("compact",fields.hidden);
    floating.hidden=fields.hidden && !started && !completed;
  }
  function tick(){
    if(interval===null)return;
    const previous=Math.ceil(remaining/1000);
    remaining=Math.max(0,until-Date.now());
    if(!remaining){
      halt();
      nextBreak=!nextBreak;
      reset(true);
      status.replaceChildren(nextBreak?L("Mola zamanı!","Break time!"):L("Mola bitti.","Break finished."));
    } else if(Math.ceil(remaining/1000)!==previous)paint();
  }
  function reset(finished=false){
    work.disabled=rest.disabled=started=false;
    completed=finished;
    duration=remaining=((nextBreak?rest:work).valueAsNumber||0)*60000;
    status.replaceChildren(nextBreak?L("Mola","Break"):L("Odak","Focus"));
    paint();
  }
  const resetButton=button(L("Sıfırla","Reset"),()=>{halt();nextBreak=false;reset();});
  fields.append(row(status,out,start,resetButton),progress,
    grid(label(L("Odak (dk)","Focus (min)"),work),label(L("Mola (dk)","Break (min)"),rest)));
  for(const control of [work,rest])control.oninput=()=>{
    if(work.validity.valid&&rest.validity.valid)save({work:+work.value,rest:+rest.value});
    reset();
  };
  document.addEventListener("visibilitychange",tick);
  I18n.onChange(paint);
  reset();
  return {paint,get running(){return interval!==null;}};
}
export function mount(ui,id) {
  ({color:contrast,percent,date:dates})[id](ui);
}
