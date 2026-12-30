// Private-to-this-browser notebook. Never include these links in the published catalog.
(() => {
  const open = document.getElementById("links-notebook-btn");
  const t = (tr,en) => I18n.lang === "tr" ? tr : en;
  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  const btn = (title, onclick) => el("button",{type:"button", className:"btn", onclick}, title);
  const row = (...children) => el("div",{className:"row"},...children);
  const normalize = value => value.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("ı","i");
  function entry({title, url, note=""}) {
    if (![title,url,note].every(s=>typeof s==="string") || !title.trim() || !url.trim() ||
        title.length>120 || url.length>2048 || note.length>3000) throw Error();
    url = url.trim();
    const address = new URL(/^[a-z][\w+.-]*:/i.test(url) ? url : "https://"+url);
    if (!["https:","http:"].includes(address.protocol) || address.username || address.password || address.href.length>2048) throw Error();
    return {title:title.trim(),url:address.href,note:note.trim()};
  }
  open.onclick = async () => {
    open.disabled = true;
    try {
      const session = await AytaStore.verifiedSession();
      if (!session?.username) throw Error();
      notebook("aytacabay.links.v1."+session.username);
    } catch {
      alert(t("Oturum veya yerel kayıtlar açılamadı.","Could not open your session or local data."));
    } finally { open.disabled = false; }
  };
  function notebook(key) {
    let saved = localStorage.getItem(key);
    let sites = JSON.parse(saved ?? "[]").map(entry);
    let editing;
    const dialog = el("dialog",{id:"sites-dialog"});
    dialog.setAttribute("aria-labelledby","sites-title");
    const field = (maxLength,required=true) => el("input",{maxLength,required});
    const title = field(120), url = field(2048), note = el("textarea",{rows:2,maxLength:3000});
    url.placeholder = "https://example.com";
    url.inputMode = "url";
    const search = el("input",{type:"search",oninput:render});
    const list = el("ul",{}), status = el("small",{role:"status"});
    const cancel = btn(t("Vazgeç","Cancel"),reset);
    const submit = el("button",{type:"submit",className:"btn btn-primary"},t("Kaydet","Save"));
    const form = el("form",{},
      el("label",{},t("Site adı","Site name"),title),el("label",{},"URL",url),
      el("label",{},t("Not","Note"),note),row(submit,cancel));
    function reset() {
      form.reset(); editing = null; cancel.hidden = true;
    }
    function commit(next) {
      try {
        if (localStorage.getItem(key)!==saved) {
          status.textContent=t("Başka bir sekmede değişiklik var. Pencereyi yeniden aç.","Changes in another tab. Reopen this window.");
          return false;
        }
        const data = JSON.stringify(next);
        localStorage.setItem(key,data);
        saved = data; sites = next;
        status.textContent=t("Kaydedildi.","Saved.");
        render();
        return true;
      } catch {
        status.textContent=t("Kayıt yapılamadı. Tarayıcı depolamasını kontrol et.","Check your browser storage. Changes weren't saved.");
        return false;
      }
    }
    form.onsubmit = event => {
      event.preventDefault();
      let item;
      try { item=entry({title:title.value,url:url.value,note:note.value}); }
      catch { status.textContent=t("Site adı ve geçerli bir HTTP veya HTTPS adresi gir.","Enter a name and a valid HTTP or HTTPS URL."); return; }
      if (sites.some(s=>s!==editing && s.url===item.url)) {
        status.textContent=t("Bu adres zaten kayıtlı.","This link is already saved."); return;
      }
      if (commit([item,...sites.filter(s=>s!==editing)])) { reset(); search.value=""; render(); }
    };
    function render() {
      const items = sites.filter(s=>normalize([s.title,s.url,s.note].join(" ")).includes(normalize(search.value)));
      list.replaceChildren(...items.map(s=>{
        const link = el("a",{href:s.url,target:"_blank",rel:"noopener noreferrer"},s.title+" ↗");
        const edit = btn(t("Düzenle","Edit"),()=>{
          editing=s; title.value=s.title; url.value=s.url; note.value=s.note;
          cancel.hidden=false; title.focus(); dialog.scrollTop=0;
        });
        const remove = btn(t("Sil","Delete"),()=>{
          if (confirm(t("Bu kaydı silmek istiyor musun?","Delete this bookmark?")+"\n"+s.title) &&
              commit(sites.filter(item=>item!==s)) && editing===s) reset();
        });
        return el("li",{},link,el("small",{},s.url),el("p",{},s.note),row(edit,remove));
      }));
      if (!items.length) list.append(el("li",{},sites.length?t("Eşleşme yok.","No matches."):t("Henüz site eklemedin.","No sites yet.")));
    }
    const backup = btn(t("Dışa aktar","Export"),()=>{
      const href=URL.createObjectURL(new Blob([JSON.stringify(sites,null,2)],{type:"application/json"}));
      el("a",{href,download:"bookmarks.json"}).click();
      setTimeout(()=>URL.revokeObjectURL(href),3000);
    });
    const input = el("input",{type:"file",accept:".json",hidden:true});
    input.onchange=async()=>{
      const file=input.files[0]; if(!file)return;
      try {
        if(file.size>5000000)throw Error();
        const incoming=JSON.parse(await file.text()).map(entry);
        const seen=new Set(sites.map(s=>s.url));
        const fresh=incoming.filter(s=>!seen.has(s.url) && seen.add(s.url));
        if(commit([...fresh,...sites]))status.textContent=t("Yeni kayıt sayısı: ","Added: ")+fresh.length;
      } catch {status.textContent=t("Geçersiz yedek dosyası.","Invalid backup file.");}
      finally {input.value="";}
    };
    dialog.append(row(el("h2",{id:"sites-title"},t("Özel site notlarım","Private bookmarks")),btn(t("Kapat ×","Close ×"),()=>dialog.close())),
      el("small",{},t("Yalnız bu tarayıcıda saklanır. Cihaz değiştirmeden önce dışa aktar.","Saved in this browser only. Export before switching devices.")),
      form,status,el("label",{},t("Ad, adres veya not ara","Search names, URLs or notes"),search),list,
      row(backup,btn(t("İçe aktar","Import"),()=>input.click()),input));
    const close=()=>dialog.close();
    dialog.onclose=()=>{removeEventListener("pagehide",close);dialog.remove();};
    addEventListener("pagehide",close);
    document.body.append(dialog); reset(); render(); dialog.showModal();
  }
})();
