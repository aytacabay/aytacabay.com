import {el,L,t,row,grid,select,label,button,check} from "./ui.js?v=2";
import {categories,entries,matches,today} from "../js/directory.js";

export function mount({fields,directory}){
  const sites=entries(directory),key="aytacabay.directory.stars";
  const q=el("input",{type:"search",maxLength:120});
  const cat=select([["","Tümü","All"],...Object.entries(categories).filter(([k])=>sites.some(s=>s.group===k)).map(([k,v])=>[k,...v])]);
  const order=select([["new","En yeni","Newest"],["old","En eski","Oldest"],["az","A → Z"]]);
  const from=el("input",{type:"date"}),to=el("input",{type:"date"});
  const liked=el("input",{type:"checkbox"});
  let stars=new Set();
  try{stars=new Set(JSON.parse(localStorage.getItem(key))||[]);}catch{}
  const result=el("div",{className:"link-results"}), count=el("strong",{role:"status"});
  const clear=button(L("Temizle","Clear"),()=>{
    q.value=from.value=to.value=cat.value="";order.value="new";liked.checked=false;refresh();
  });
  function refresh(){
    const date=new Intl.DateTimeFormat(I18n.lang,{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
    const filtered=sites.filter(s=>(!cat.value||cat.value===s.group)&&(!liked.checked||stars.has(s.url))
      && (!from.value||s.added>=from.value)&&(!to.value||s.added<=to.value)&&matches(s,q.value));
    filtered.sort((a,b)=>order.value==="az"?a.name.localeCompare(b.name,I18n.lang):
      a.added.localeCompare(b.added)*(order.value==="new"?-1:1));
    count.textContent=filtered.length+t(" bağlantı"," links");
    result.replaceChildren(...filtered.map(s=>{
      const starred=stars.has(s.url);
      const fav=button(starred?"★":"☆",()=>{
        if(starredNow)stars.delete(s.url);else stars.add(s.url);
        try{localStorage.setItem(key,JSON.stringify([...stars]));}catch{}
        if(liked.checked)refresh();else update(!starredNow);
      });
      let starredNow=starred;
      function update(on){
        starredNow=on;fav.textContent=on?"★":"☆";fav.setAttribute("aria-pressed",on);
        fav.ariaLabel=t("Favori","Favorite")+" · "+s.name;
      }
      update(starred);
      const link=el("a",{href:s.url,target:"_blank",rel:"noopener noreferrer"},s.name+" ↗");
      const meta=el("small",{},new URL(s.url).hostname.replace(/^www\./,""));
      return el("article",{className:"directory-card "+s.group},
        row(el("b",{},t(...categories[s.group])), fav),
        el("h2",{},link),meta,el("p",{},t(s.tr,s.en||s.tr)),
        el("time",{dateTime:s.added},t("Eklendi · ","Added · ")+date.format(new Date(s.added))));
    }));
    if(!filtered.length)result.append(el("p",{},from.value && to.value && from.value>to.value?
      t("Başlangıç tarihi bitişten sonra olamaz.","The start date must come first."):
      t("Sonuç yok. Filtreleri temizlemeyi dene.","No results. Try clearing filters.")));
  }
  const presets=row(...[[1,"Bugün","Today"],[7,"Son 7 gün","Last 7 days"],[30,"Son 30 gün","Last 30 days"]]
    .map(([days,tr,en])=>button(L(tr,en),()=>{
      to.value=today();
      const start=new Date(to.value);
      start.setUTCDate(start.getUTCDate()+1-days);
      from.value=start.toISOString().slice(0,10);
      refresh();
    })));
  presets.classList.add("date-presets");
  q.oninput=refresh;
  for(const input of [cat,order,from,to,liked])input.onchange=refresh;
  const controls=grid(label(L("Kategori","Category"),cat),label(L("Sırala","Sort by"),order),
    label(L("Eklenme başlangıcı","Added from"),from),label(L("Eklenme bitişi","Added through"),to));
  controls.classList.add("directory-filters");
  fields.append(label(L("Ad, adres veya açıklama ara","Search name, address or description"),q),controls,presets,
    row(count,check(L("Sadece favoriler","Favorites only"),liked),clear),
    el("small",{},L("Bağlantılar yeni sekmede açılır. Favoriler bu tarayıcıda saklanır.","Links open in a new tab. Favorites stay in this browser.")),result);
  I18n.onChange(refresh);refresh();
}
