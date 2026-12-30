// Use the site's calendar day for both publishing and filtering across time zones.
export function today(){
  const format=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Famagusta"});
  return format.format(new Date());
}

export const categories={
  design:["Tasarım","Design"], build:["Yazılım","Development"], study:["Öğrenme","Learning"],
  utility:["Günlük işler","Utilities"], fun:["Eğlence","Fun"], other:["Diğer","Other"]
};
const initial=[
 ["Excalidraw","excalidraw.com","design","Bir fikri çiz, akış şeması hazırla ve beyaz tahtayı paylaş.","Sketch ideas, draw flows and share a whiteboard."],
 ["Photopea","www.photopea.com","design","PSD dosyalarını aç ve görsellerini katmanlarla düzenle.","Open PSD files and edit photos in layers."],
 ["Squoosh","squoosh.app","utility","Görseli sıkıştırırken önceki ve sonraki kaliteyi karşılaştır.","Compare image quality before and after compression."],
 ["Lucide","lucide.dev","build","Uygulaman için çizgi ikonları ara, boyutunu ve rengini ayarla.","Find line icons for apps and adjust their size and color."],
 ["Penpot","penpot.app","design","Ekibinle arayüz tasarla ve etkileşimli prototipler oluştur.","Design interfaces and build interactive prototypes with your team."],
 ["Google Fonts","fonts.google.com","design","Metnini farklı yazı tipleriyle dene ve karakter desteğini kontrol et.","Preview typefaces with your own text and check character support."],
 ["Can I use","caniuse.com","build","Bir web özelliğinin hangi tarayıcılarda çalıştığını kontrol et.","Check browser support for a web feature."],
 ["MDN Web Docs","developer.mozilla.org","build","HTML, CSS ve JavaScript örneklerini incele.","Explore HTML, CSS and JavaScript examples."],
 ["freeCodeCamp","www.freecodecamp.org","study","Uygulamalı alıştırmalarla kod yazmayı öğren.","Learn programming through hands-on practice."],
 ["Khan Academy","www.khanacademy.org","study","Matematik ve fen konularını kendi hızında çalış.","Study math and science at your own pace."],
 ["Desmos","www.desmos.com/calculator","study","Denklemleri çiz ve değişkenlerin grafiği nasıl etkilediğini gör.","Plot equations and see how variables change the graph."],
 ["OpenStreetMap","www.openstreetmap.org","utility","Topluluğun hazırladığı haritada yolları ve yerleri keşfet.","Explore streets and places on a community-built map."]
].map(([name,host,group,tr,en])=>({name,url:new URL("https://"+host).href,group,tr,en,added:"2026-12-30"}));

export function validate(item){
  const {name,url,group,tr,en,added}=item;
  if(!Object.hasOwn(categories,group) || ![name,url,tr,en,added].every(v=>typeof v==="string")
     || !name.trim() || !tr.trim() || name.length>70 || tr.length>260 || en.length>260
     || !/^\d{4}-\d\d-\d\d$/.test(added) || isNaN(Date.parse(added)))throw Error();
  const target=new URL(url);
  if(!["https:","http:"].includes(target.protocol)||target.username||target.password||target.href.length>800)throw Error();
  return {name:name.trim(),url:target.href,group,tr:tr.trim(),en:en.trim(),added};
}
export function entries(list=initial){
  return list.flatMap(item=>{try{return [validate(item)];}catch{return [];}});
}
export const fold=s=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
export const matches=(s,query)=>fold(query).trim().split(/\s+/).every(word=>fold([s.name,s.url,s.tr,s.en,...categories[s.group]].join(" ")).includes(word));
