import {el,L,t,workspace,button,hint} from "./ui.js?v=2";
import {icon} from "./icons.js?v=2";

const root = document.querySelector("#tools");
const hub=root.dataset.hub==="games";
const categories={
  party:["Parti","Party"],couple:["Çiftler","Couples"],table:["Masa oyunları","Tabletop"],arcade:["Beceri","Arcade"]
};
const genre={who:"couple",dare:"couple",know:"couple",never:"couple",match:"couple",together:"couple",
  pisti:"table",pairs:"table",mystery:"table",clouds:"arcade",rally:"arcade",sunrun:"arcade",hockey:"arcade"};
const covers={mime:"🎬",forehead:"🤔",forbidden:"🤫",who:"💞",dare:"🎲",know:"💌",sketch:"🎨",five:"⏱️",
  never:"🙈",pisti:"🃏",mystery:"🔎",hockey:"🥅",clouds:"☁️",rally:"🏓",sunrun:"☀️",pairs:"🍒",match:"⚡",together:"💬",karaoke:"🎙️"};
const params = new URLSearchParams(location.search);
const id = params.get("tool");
const lounge=()=> "games.html?lang="+I18n.lang;
const link = key => (hub?"./":"")+"?lang="+I18n.lang+(key ? "&tool="+key : "");
const groupName = group => t(...Toolbox.groups[group]);
const title = tool => tool[I18n.lang];
const summary = tool => I18n.lang === "tr" ? tool.infoTr : tool.infoEn;
const privacy = () => el("div",{className:"privacy"},icon("lock",18),
  L("Ücretsiz ve üyeliksiz. Dosyaların cihazında kalır.","Free, no account needed. Files stay on your device."));
function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem("aytacabay.tools."+key));
    if (Array.isArray(value)) return value;
  } catch {}
  return [];
}
function save(key,value) {
  try { localStorage.setItem("aytacabay.tools."+key,JSON.stringify(value)); } catch {}
}
let favorites = read("favorites"), recent = read("recent"), filter = Object.hasOwn(Toolbox.groups,params.get("group")) ? params.get("group") : "all", query = "";
let tools = [], active, refresh;
const engines = {
  mime:"night",pisti:"night",who:"night",forehead:"night",forbidden:"night",dare:"night",know:"night",sketch:"night",five:"night",never:"night",hockey:"night",mystery:"night",
  links:"links", clouds:"duo", rally:"duo", pairs:"party", match:"party", karaoke:"karaoke",
  notes:"notes", studio:"studio", photo:"photo", erase:"vision", heic:"images",
  watermark:"compose", collage:"compose", document:"document", ocr:"vision",
  gif:"join", record:"voice", "join-audio":"join", "join-video":"join",
  currency:"everyday", whatsapp:"everyday", uuid:"everyday", password:"everyday",
  speak:"voice", translate:"translate", sunrun:"sunrun", together:"together",
  compress:"images", resize:"images", convert:"images", paint:"paint",
  video:"media", edit:"media", audio:"media",
  merge:"files", pages:"files", "photo-pdf":"files", zip:"files",
  note:"text", clean:"text", json:"text", qr:"codes", scan:"codes",
  color:"daily", percent:"daily", date:"daily", timer:"focus", ambience:"focus"
};
function badge(tool) {
  return el("span",{className:"badge "+tool.group},icon(tool.icon,27));
}
function star(tool) {
  const b = el("button",{className:"star",type:"button"},icon("star"));
  function update() {
    b.setAttribute("aria-pressed",favorites.includes(tool.id));
    b.title = b.ariaLabel = t("Favori","Favorite")+" · "+title(tool);
  }
  b.onclick = () => {
    favorites = favorites.includes(tool.id) ? favorites.filter(f=>f!==tool.id) : [...favorites,tool.id];
    save("favorites",favorites);
    update();
    if (filter === "stars") refresh();
  };
  update();
  return b;
}
function header() {
  const nav = document.querySelectorAll("header a");
  nav[0].href = "../"+link();
  nav[1].href = "../hakkimda.html"+link();
  nav[2].href = link();
  nav[3].href = lounge();
  const gamePage=hub||active?.group==="games";
  nav[gamePage?2:3].removeAttribute("aria-current");
  nav[gamePage?3:2].setAttribute("aria-current","page");
  document.title = (active ? title(active)+" · " : "") + I18n.t(gamePage?"Eğlence · Aytaç Abay":"Araçlar · Aytaç Abay");
  document.querySelector('meta[name="description"]').content = active ? summary(active) : hub?t("Çiftler ve arkadaşlar için oyunlar.","Games for couples and friends."):
    t("Tarayıcında çalışan ücretsiz görsel, video, ses, PDF ve metin araçları.","Free image, video, audio, PDF and text tools in your browser.");
}
function fold(s) {
  return s.toLowerCase().replaceAll("ı","i").normalize("NFD").replace(/\p{M}/gu,"").trim();
}
function catalog() {
  const tags=hub?categories:Toolbox.groups;
  let current=[];
  const gameHero=()=>el("section",{className:"game-hero"},
    el("div",{},el("h1",{},t("Eğlence","Play")),
      el("p",{},t("Bir ekran, iki oyuncu. İlk turu kim başlatıyor?","One screen, two players. Who’s going first?")),
      button(L("Bize oyun seç","Pick a game"),()=>{
        const games=current.filter(x=>x.id!=="sunrun");
        if(games.length)location.href=link(games[Math.floor(Math.random()*games.length)].id);
      },true)),
    el("div",{className:"fan","aria-hidden":"true"},...["♣","♥","♠"].map(v=>el("i",{},v))));
  function matchesFilter(tool){
    return filter==="all" || (hub?(genre[tool.id]||"party"):tool.group)===filter ||
      (filter==="stars" && favorites.includes(tool.id)) || (filter==="recent" && recent.includes(tool.id));
  }
  const hero = hub?gameHero():el("section",{className:"hero"},
    el("div",{},el("h1",{},L("Araçlar","Tools")),privacy(),
      tools.some(item=>item.id==="links")?el("a",{href:link("links"),className:"link-shortcut"},icon("globe",19),title(tools.find(item=>item.id==="links"))," ↗"):null),
    el("img",{src:"box.svg",alt:"",width:280}));
  const search = el("input",{type:"search",value:query,autocomplete:"off",maxLength:100,
    ariaLabel:hub?t("Oyun ara","Search games"):t("Araç ara","Search tools"),placeholder:hub?t("Oyun ara…","Search games…"):t("Araç ara…  Fotoğraf, PDF","Search tools…  Photo, PDF")});
  const filters = el("div",{className:"filters"});
  const cards = el("section",{className:"cards"});
  const count = el("span",{role:"status",className:"count"});
  const options = {all:["Tümü","All"],...tags,stars:["Favoriler","Favorites"],recent:["Son kullanılanlar","Recent"]};
  for (const [key,label] of Object.entries(options)) {
    if (!hub && key==="games") continue;
    if (!hub && Toolbox.groups[key] && !tools.some(tool=>tool.group===key)) continue;
    const b = button(t(...label),()=>{ filter = key; const url=new URL(location.href); url.searchParams.set("group",key); history.replaceState(null,"",url); refresh(); });
    if (key==="stars" || key==="recent") b.prepend(icon(key==="stars"?"star":"clock",17));
    b.dataset.key = key;
    filters.append(b);
  }
  refresh = () => {
    for (const b of filters.children) b.setAttribute("aria-pressed",filter===b.dataset.key);
    const words = fold(query).split(/\s+/);
    const items = tools.filter(tool=>{
      if ((tool.group==="games")!==hub) return false;
      const category = matchesFilter(tool);
      const key = fold([tool.tr,tool.en,tool.infoTr,tool.infoEn,tool.id,...(hub?tags[genre[tool.id]||"party"]:Toolbox.groups[tool.group])].join(" "));
      return category && words.every(w=>key.includes(w));
    });
    if (filter==="recent") items.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
    cards.replaceChildren();
    current=items;
    if(hub)hero.querySelector("button").disabled=!items.some(x=>x.id!=="sunrun");
    count.textContent = items.length+(hub?t(" oyun",items.length===1?" game":" games"):t(" araç",items.length===1?" tool":" tools"));
    for (const tool of items) {
      const card = el("a",{className:"card",href:link(tool.id)},
        hub?el("div",{className:"cover "+(genre[tool.id]||"party")},el("span",{},t(...tags[genre[tool.id]||"party"])),el("i",{},covers[tool.id]||"🎮")):
        el("div",{className:"card-top"},badge(tool),tool.featured ? el("small",{},t("Öne çıkan","Featured")) : null),
        el("h2",{},title(tool)),el("p",{},summary(tool)),icon("arrow",21));
      cards.append(el("article",{},card,star(tool)));
    }
    if (!items.length) cards.append(el("div",{className:"empty"},
      el("h2",{},filter==="stars" && !query ? t("Favori eklemek için yıldıza dokun.","Tap a star to add a favorite.") :
        filter==="recent" && !query ? hub?t("Son oynadıkların burada görünecek.","Recent games appear here."):t("Açtığın araçlar burada görünecek.","Tools you open will appear here.") :
        hub?t("Oyun bulunamadı.","No games found."):t("Araç bulunamadı.","No tools found.")),
      button(hub?L("Tüm oyunlar","All games"):L("Tüm araçlar","All tools"),()=>{ search.value=query=""; filters.firstElementChild.click(); search.focus(); })));
  };
  search.oninput = () => { query=search.value; refresh(); };
  root.replaceChildren(hero,el("div",{className:"search"},icon("search",25),search,count),filters,cards);
  refresh();
}
function heading() {
  const games=active.group==="games";
  const back = el("a",{className:"back",href:games?lounge():link()},games?t("← Oyunlar","← Games"):t("← Tüm araçlar","← All tools"));
  return el("div",{className:"tool-heading"},back,
    el("div",{className:"card-top"},badge(active),el("h1",{},title(active)),star(active)),
    el("p",{},summary(active)));
}
async function openTool() {
  const host = el("div",{className:"desk"});
  root.className="work";
  root.dataset.tool=active?.id||"";
  if (!active) {
    root.replaceChildren(el("h1",{},L("Bu araç yayında değil.","Tool unavailable.")),
      el("a",{className:"btn",href:link()},L("Tüm araçlar","All tools")));
    return;
  }
  root.replaceChildren(heading(),host,privacy());
  host.append(hint("Yükleniyor…","Loading…"));
  try {
    const engine=engines[active.id];
    const module = await import("./"+engine+".js?v="+(engine==="focus"?"4":engine==="daily"?"3":"2"));
    host.replaceChildren();
    const ui=workspace(host);
    if(engine==="links") ui.directory=active.directory;
    if(engine==="focus"){
      const other=tools.find(tool=>tool.id===(active.id==="timer"?"ambience":"timer"));
      if(other)ui.switchMode=next=>{
        active=tools.find(tool=>tool.id===next);
        history.replaceState(null,"",link(active.id));
        root.dataset.tool=active.id;
        root.firstChild.replaceWith(heading());
        header();
        recent=[active.id,...recent.filter(f=>f!==active.id)].slice(0,8);
        save("recent",recent);
      };
    }
    await module.mount(ui,active.id);
    recent = [active.id,...recent.filter(f=>f!==active.id)].slice(0,8);
    save("recent",recent);
  } catch {
    host.replaceChildren(hint("Araç yüklenemedi. Bağlantını kontrol et.","Tool could not load. Check your connection."),
      button(L("Tekrar dene","Retry"),()=>location.reload()));
  }
}
async function boot() {
  if(!hub && !id && filter==="games"){location.replace(lounge());return;}
  const group=params.get("group");
  if(hub)filter=Object.hasOwn(categories,group)?group:"all";
  if(group==="stars"||group==="recent")filter=group;
  header();
  let settings = read("catalog");
  if (navigator.onLine !== false) try {
    settings = (await AytaStore.fetchToolSettings(3000)).settings;
    save("catalog",settings);
  } catch { /* Last known catalog, then bundled defaults when the project is unavailable. */ }
  tools = Toolbox.resolve(settings).filter(tool=>tool.visible && Object.hasOwn(engines,tool.id))
    .sort((a,b)=>Number(b.featured)-Number(a.featured));
  active = tools.find(tool=>tool.id===id);
  header();
  if (id) await openTool(); else catalog();
  I18n.onChange(()=>{
    header();
    if (!id) catalog();
    else if (active) root.firstChild.replaceWith(heading());
    else root.querySelector("a").href = link();
  });
}
boot();
