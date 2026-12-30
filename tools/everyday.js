import {el,t,L,row,grid,select,number,label,button,hint,copy,download,check} from "./ui.js?v=2";

function random(n) {
  const values=new Uint32Array(1);
  const ceiling=Math.floor(2**32/n)*n;
  do crypto.getRandomValues(values); while (values[0]>=ceiling);
  return values[0]%n;
}
function password(ui) {
  const sets=["ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz","0123456789","!@#$%^&*()-_=+[]{}:,.?~"];
  const labels=[L("Büyük harf","Uppercase"),L("Küçük harf","Lowercase"),L("Rakam","Digits"),L("Sembol","Symbols")];
  const options=sets.map(()=>el("input",{type:"checkbox",checked:true}));
  const length=number(20,8,128,1);
  const symbols=el("input",{value:sets[3],maxLength:64,autocomplete:"off",spellcheck:false});
  const similar=el("input",{type:"checkbox"});
  const once=el("input",{type:"checkbox"});
  const output=el("input",{className:"code",readOnly:true,autocomplete:"off",ariaLabel:t("Parola","Password")});
  function generate() {
    output.value="";
    if (!length.reportValidity()) return;
    const groups=sets.map((s,i)=>[...new Set(i===3?symbols.value.replace(/[\s\p{L}\p{N}]/gu,""):s)]
      .filter(ch=>!similar.checked||!"1ilI0Oo|".includes(ch))).filter((g,i)=>options[i].checked);
    if (!groups.length || groups.some(g=>!g.length)) {
      ui.status.replaceChildren(L("Bir grup seç ve seçili sembolleri kontrol et.","Pick a group and check your selected symbols."));return;
    }
    const pool=groups.flat();
    if (once.checked && pool.length<+length.value) {
      ui.status.replaceChildren(L("Tekrarsız parola için karakter sayısı yetersiz.","Not enough unique characters for that length."));return;
    }
    const chars=groups.map(g=>g[random(g.length)]);
    while (chars.length<+length.value) {
      const remaining=once.checked?pool.filter(c=>!chars.includes(c)):pool;
      chars.push(remaining[random(remaining.length)]);
    }
    for (let i=chars.length-1;i>0;i--) {
      const j=random(i+1);
      [chars[i],chars[j]]=[chars[j],chars[i]];
    }
    ui.reset();
    output.value=chars.join("");
  }
  ui.fields.append(label(L("Uzunluk (8–128)","Length (8–128)"),length),grid(...labels.map((v,i)=>check(v,options[i]))),
    label(L("İzin verilen semboller","Allowed symbols"),symbols),
    check(L("Benzer karakterleri çıkar","Exclude lookalikes"),similar),check(L("Karakter tekrarı olmasın","No repeated characters"),once),
    button(L("Yeni parola","New password"),generate,true),output,copy(output),
    hint("Seçilen her gruptan en az bir karakter kullanılır. Parolalar kaydedilmez.","Includes every selected group. Passwords are never saved."));
  ui.fields.oninput=e=>{ if(e.target!==output)output.value=""; symbols.disabled=!options[3].checked; };
  window.addEventListener("pagehide",()=>output.value="");
  generate();
}
function uuid(ui) {
  const count=number(1,1,1000,1);
  const upper=el("input",{type:"checkbox"});
  const out=el("textarea",{rows:5,readOnly:true,className:"code",ariaLabel:"UUID"});
  function generate(){
    if(!count.reportValidity())return;
    const text=Array.from({length:Number(count.value)},()=>crypto.randomUUID()).join("\n");
    out.value=upper.checked?text.toUpperCase():text;
    ui.reset();
    ui.result.append(download(new Blob([out.value],{type:"text/plain"}),"uuid.txt"));
  }
  ui.fields.append(grid(label(L("Adet","Quantity"),count),check(L("Büyük harf","Uppercase"),upper)),
    button(L("Oluştur","Generate"),generate,true),out,copy(out));
  ui.fields.oninput=()=>out.value="";
  generate();
}
function whatsapp(ui) {
  const phone=el("input",{type:"tel",placeholder:"+90 5XX XXX XX XX",maxLength:28,autocomplete:"off"});
  const text=el("textarea",{rows:4,maxLength:900});
  const open=button(L("WhatsApp’ta aç ↗","Open in WhatsApp ↗"),()=>{
    ui.reset();
    const num=phone.value.replace(/[\s()-]/g,"").replace(/^(\+|00)/,"");
    if(!/^[1-9]\d{6,14}$/.test(num)){
      ui.status.replaceChildren(L("Ülke koduyla geçerli numara gir.","Use a valid number with a country code."));return;
    }
    const url=new URL("https://wa.me/"+num);
    if(text.value.trim())url.searchParams.set("text",text.value);
    window.open(url,"_blank","noopener,noreferrer");
  },true);
  ui.fields.append(label(L("Ülke koduyla telefon","Phone with country code"),phone),
    label(L("Mesaj (isteğe bağlı)","Message (optional)"),text),open,
    hint("Düğme numara ve taslakla WhatsApp’ı açar. Gönderme kararını sen verirsin.",
    "This opens WhatsApp with the number and draft. You choose whether to send."));
}
function currency(ui) {
  const amount=number(100,0,1e12);
  const from=select([]),to=select([]);
  const out=el("div",{className:"metric",role:"status"});
  const list=el("div",{className:"rate-list"});
  const date=el("small");
  const key="aytacabay.rates.v1";
  let data,stale=true;
  const valid=d=>d?.base==="EUR" && /^\d{4}-\d\d-\d\d$/.test(d.date) && ["TRY","USD","GBP"].every(k=>d.rates?.[k]>0);
  function paint() {
    if(!data)return;
    const rates={...data.rates,EUR:1};
    const fmt=n=>n.toLocaleString(I18n.lang,{maximumFractionDigits:5});
    const factor=rates[to.value]/rates[from.value];
    out.textContent=amount.validity.valid?fmt(amount.valueAsNumber*factor)+" "+to.value:"—";
    date.replaceChildren(L(data.date+" · Frankfurter / ECB"+(stale?" · Son kayıt":""),data.date+" · Frankfurter / ECB"+(stale?" · Saved rates":"")));
    list.replaceChildren(...["USD","EUR","GBP","TRY","CHF","CAD","JPY","AUD"].filter(v=>v!==from.value && rates[v])
      .map(code=>el("div",{className:"paper"},"1 "+from.value+" = ",el("strong",{},fmt(rates[code]/rates[from.value])+" "+code))));
  }
  function load(d) {
    data=d;
    const codes=["TRY","GBP","EUR","USD",...Object.keys(d.rates).filter(k=>/^[A-Z]{3}$/.test(k)&&!["TRY","GBP","EUR","USD"].includes(k)).sort()];
    for(const input of [from,to]){
      const old=input.value;
      input.replaceChildren(...codes.map(k=>new Option(k,k)));
      input.value=codes.includes(old)?old:input===from?"GBP":"TRY";
    }
    paint();
  }
  async function fetchRates(){
    reload.disabled=true;
    ui.status.replaceChildren(L("Kurlar alınıyor…","Getting rates…"));
    try {
      const res=await fetch("https://api.frankfurter.dev/v1/latest",{cache:"no-store",signal:AbortSignal.timeout(9000)});
      const next=await res.json();
      if(!res.ok || !valid(next))throw Error();
      stale=false;load(next);
      try { localStorage.setItem(key,JSON.stringify(next)); } catch {}
      ui.status.replaceChildren();
    } catch { ui.status.replaceChildren(data ? L("Güncelleme başarısız. Kayıtlı tarihin kurları gösteriliyor.","Update failed. Showing saved rates for the date above."):
      L("Kur verisi alınamadı. Bağlantını kontrol et.","Rates unavailable. Check your connection.")); }
    finally { reload.disabled=false; }
  }
  const reload=button(L("Kurları yenile","Refresh rates"),fetchRates);
  const swap=button(L("⇄ Yön değiştir","⇄ Swap"),()=>{ [from.value,to.value]=[to.value,from.value];paint(); });
  ui.fields.append(grid(label(L("Tutar","Amount"),amount),label(L("Kaynak","From"),from),label(L("Hedef","To"),to)),out,
    row(swap,reload),date,list,hint("Referans kurlar iş günlerinde güncellenir. Banka alış ve satış kurları değişebilir.",
      "Reference rates update on business days. Bank buy and sell rates may differ."));
  try { const saved=JSON.parse(localStorage.getItem(key));if(valid(saved))load(saved); } catch {}
  ui.fields.oninput=paint;
  I18n.onChange(paint);
  fetchRates();
}
export function mount(ui,id) { ({password,uuid,currency,whatsapp})[id](ui); }
