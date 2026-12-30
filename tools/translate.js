import {L,t,label,row,grid,select,button,hint,copy,el} from "./ui.js?v=2";
export function mount(ui) {
  const langs=[["tr","Türkçe"],["en","English"],["el","Ελληνικά"],["de","Deutsch"],["fr","Français"],["es","Español"],["it","Italiano"],["ru","Русский"],["ar","العربية"],["pt","Português"],["nl","Nederlands"],["uk","Українська"],["ja","日本語"],["ko","한국어"],["zh","中文"]];
  const from=select(langs),to=select(langs);
  from.value=I18n.lang;to.value=from.value==="tr"?"en":"tr";
  const input=el("textarea",{rows:6,maxLength:4000,dir:"auto",spellcheck:false});
  const output=el("textarea",{rows:6,dir:"auto",readOnly:true});
  const availability=el("small");
  let ticket=0;
  const options=()=>({sourceLanguage:from.value,targetLanguage:to.value});
  async function check() {
    output.value="";
    const request=++ticket;
    local.disabled=true;
    const state=from.value===to.value ? "same" : window.Translator ? await Translator.availability(options()).catch(()=>"unavailable"):"unavailable";
    if(request!==ticket)return;
    local.disabled=state==="unavailable"||state==="same";
    availability.replaceChildren(state==="same"?L("İki farklı dil seç.","Select two languages."):local.disabled?
      L("Bu dil çifti için cihaz içi çeviri kullanılamıyor. Aşağıdaki bağlantıyı kullanabilirsin.","Local translation unavailable for this pair. You can use the external option below."):
      state==="available"?L("Cihaz içi çeviri hazır.","On-device translation ready."):L("İlk kullanımda tarayıcı dil paketi indirecek.","Your browser will download a language pack on first use."));
  }
  const local=button(L("Cihazda çevir","Translate locally"),async()=>{
    if(!input.value.trim())return;
    const request=++ticket;
    let service;
    try {
      ui.fields.disabled=true;
      ui.status.replaceChildren(L("Hazırlanıyor…","Preparing…"));
      service=await Translator.create(options());
      const value=await service.translate(input.value);
      if(request===ticket) output.value=value;
      ui.reset();
    } catch {ui.status.replaceChildren(L("Cihaz çevirisi tamamlanamadı.","Local translation failed."));}
    finally { service?.destroy();ui.fields.disabled=false; }
  },true);
  const external=button(L("Google Çeviri’de aç ↗","Open Google Translate ↗"),()=>{
    if(!input.value.trim()) {input.focus();return;}
    const target=new URL("https://translate.google.com/");
    target.search=new URLSearchParams({sl:from.value,tl:to.value,text:input.value,op:"translate"});
    window.open(target,"_blank","noopener,noreferrer");
  });
  const swap=button(L("⇄ Yön değiştir","⇄ Swap"),()=>{
    [from.value,to.value]=[to.value,from.value];
    if (output.value)input.value=output.value;
    check();
  });
  ui.fields.append(grid(label(L("Kaynak","From"),from),label(L("Hedef","To"),to)),swap,
    label(L("Metin","Text"),input),availability,local,label(L("Çeviri","Translation"),output),copy(output),
    hint("Yalnızca aşağıdaki düğmeye dokunursan metin Google’a gönderilir ve yeni sekmede açılır. Özel bilgileri paylaşma.",
    "Only the button below sends your text to Google and opens a new tab. Avoid sensitive information."),external);
  input.oninput=()=>output.value="";
  from.onchange=to.onchange=check;check();
}
