import {categories,entries,validate,matches,today} from "./directory.js";
const t=(tr,en)=>I18n.lang==="tr"?tr:en;
const trigger=document.getElementById("public-links");
trigger.onclick=async()=>{
  trigger.disabled=true;
  try{
    if(!await AytaStore.verifiedSession())throw Error();
    openEditor(await AytaStore.fetchToolSettings());
  }catch{alert(t("Liste alınamadı. Oturumunu ve bağlantını kontrol et.","Could not load links. Check your session and connection."));}
  finally{trigger.disabled=false;}
};

function openEditor(initial){
  let data=initial,sites=entries(data.settings.find(s=>s?.id==="links")?.directory);
  let editing=null, busy=false;
  function el(tag,props,...nodes){
    const e=Object.assign(document.createElement(tag),props);e.append(...nodes);return e;
  }
  const btn=(title,onclick)=>el("button",{type:"button",className:"btn",onclick},title);
  const row=(...children)=>el("div",{className:"row"},...children);
  const label=(text,control)=>el("label",{},text,control);
  const dialog=el("dialog",{id:"directory-dialog"});
  dialog.setAttribute("aria-labelledby","directory-heading");
  const name=el("input",{required:true,maxLength:70}),url=el("input",{required:true,type:"url",maxLength:800,placeholder:"https://example.org"});
  const group=el("select",{},...Object.entries(categories).map(([k,v])=>new Option(t(...v),k)));
  const tr=el("textarea",{required:true,maxLength:260,rows:2}),en=el("textarea",{maxLength:260,rows:2});
  const status=el("p",{role:"status"}),list=el("ul",{}),search=el("input",{type:"search",oninput:render});
  const cancel=btn(t("Vazgeç","Cancel"),reset);
  const publish=el("button",{className:"btn btn-primary",type:"submit"},t("Yayımla","Publish"));
  const form=el("form",{},label(t("Site adı","Site name"),name),label("URL",url),
    label(t("Kategori","Category"),group),label(t("Açıklama · TR","Description · TR"),tr),
    label(t("Açıklama · EN (isteğe bağlı)","Description · EN (optional)"),en),row(publish,cancel));
  const box=el("fieldset",{},form,status,label(t("Listeyi ara","Search links"),search),list);
  function reset(){
    editing=null;form.reset();cancel.hidden=true;
  }
  function render(){
    list.replaceChildren(...sites.filter(s=>matches(s,search.value)).map(s=>{
      const edit=btn(t("Düzenle","Edit"),()=>{
        editing=s;for(const [k,input] of Object.entries({name,url,tr,en,group}))input.value=s[k];
        cancel.hidden=false;status.textContent="";name.focus();dialog.scrollTop=0;
      });
      const remove=btn(t("Kaldır","Remove"),()=>{
        if(confirm(t("Listeden kaldırılsın mı?","Remove from public links?")+"\n"+s.name))save(sites.filter(x=>x!==s),editing===s);
      });
      return el("li",{},row(el("strong",{},s.name),el("small",{},s.added),edit,remove),el("small",{},s.url),el("p",{},t(s.tr,s.en||s.tr)));
    }));
  }
  async function save(next,clear=true){
    if(busy)return;
    const settings=[...data.settings],i=settings.findIndex(s=>s?.id==="links");
    if(i===-1)settings.push({id:"links",directory:next});
    else settings[i]={...settings[i],directory:next};
    if(new Blob([JSON.stringify(settings)]).size>61000){
      status.textContent=t("Liste çok büyük. Birkaç kaydı kısalt veya kaldır.","List too large. Shorten or remove entries.");return;
    }
    busy=box.disabled=true;
    status.textContent=t("Yayımlanıyor…","Publishing…");
    try{
      data=await AytaStore.saveToolSettings(settings,data.revision);
      sites=next;if(clear)reset();search.value="";render();
      status.textContent=t("Liste güncellendi.","Links updated.");
    }catch(err){status.textContent=err.message;}
    finally{busy=box.disabled=false;}
  }
  form.onsubmit=event=>{
    event.preventDefault();
    try{
      const added=editing?.added||today();
      const item=validate({name:name.value,url:url.value,group:group.value,tr:tr.value,en:en.value,added});
      if(sites.some(s=>s!==editing&&s.url===item.url)){status.textContent=t("Bu adres zaten listede.","Link already listed.");return;}
      save(editing?sites.map(s=>s===editing?item:s):[item,...sites]);
    }catch{status.textContent=t("Ad, açıklama ve geçerli bir HTTP veya HTTPS adresi gir.","Enter a name, description and valid HTTP or HTTPS URL.");}
  };
  dialog.append(row(el("h2",{id:"directory-heading"},t("Yararlı Links","Useful links")),btn(t("Kapat ×","Close ×"),()=>{if(!busy)dialog.close();})),
    el("p",{},t("Burada yayımladığın bilgiler herkese açıktır. Özel notlar ayrı tutulur.","Published details are public. Private notes stay separate.")),
    el("a",{href:"tools/?tool=links&lang="+I18n.lang,target:"_blank",rel:"noopener"},t("Sayfayı aç ↗","View links ↗")),box);
  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);reset();render();dialog.showModal();
}
