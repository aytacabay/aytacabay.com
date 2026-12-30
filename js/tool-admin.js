(() => {
  const dialog = document.getElementById("tools-dialog");
  const button = document.getElementById("tools-btn");
  const t = (tr,en) => I18n.lang === "tr" ? tr : en;
  let items, revision, current, dirty = false, saving = false, request = 0;
  const mayClose = () => !saving && (!dirty || confirm(t("Yayımlanmamış değişiklikler silinsin mi?", "Discard unpublished changes?")));
  dialog.oncancel = event => { if (!mayClose()) event.preventDefault(); };
  dialog.onclose = () => { request++; dirty = false; items = null; dialog.replaceChildren(); };
  window.addEventListener("pagehide", () => dialog.close());
  window.addEventListener("beforeunload", event => {
    if (dirty || saving) { event.preventDefault(); event.returnValue = true; }
  });
  button.onclick = async () => {
    const ticket = ++request;
    dialog.textContent = I18n.t("Yükleniyor");
    dialog.showModal();
    try {
      const row = await AytaStore.fetchToolSettings();
      if (ticket !== request || !dialog.open) return;
      revision = row.revision;
      items = Toolbox.resolve(row.settings);
      current = 0;
      render();
    } catch (error) {
      if (ticket !== request || !dialog.open) return;
      dialog.textContent = I18n.t("Araçlar yüklenemedi.");
      const close = document.createElement("button");
      close.className = "btn";
      close.textContent = I18n.t("Kapat ×");
      close.onclick = () => dialog.close();
      dialog.append(close);
    }
  };

  function render() {
    // All interpolated labels below are constants. Editable values use DOM properties.
    dialog.innerHTML = `<form>
      <div class="row"><h2 id="tools-title">${I18n.t("Araçlar")}</h2>
      <a class="btn" target="_blank" rel="noopener" href="tools/?lang=${I18n.lang}">${I18n.t("Sayfayı aç ↗")}</a></div>
      <p class="muted">${t("Hazır araçları yayından kaldırabilir veya geri ekleyebilirsin. Öne çıkanlar ilk sırada görünür.","Remove or restore installed tools. Featured tools appear first.")}</p>
      <fieldset>
        <label class="wide">${t("Araç ve sıralama","Tool and order")}<select name="item"></select></label>
        <div class="row">
          <div class="row"><button type="button" class="btn" name="up">↑ ${t("Yukarı","Up")}</button>
          <button type="button" class="btn" name="down">↓ ${t("Aşağı","Down")}</button></div>
          <label class="check"><input name="visible" type="checkbox">${t("Yayında","Published")}</label>
          <label class="check"><input name="featured" type="checkbox">${t("Öne çıkar","Feature")}</label>
        </div>
        <label class="wide">${t("Kategori","Category")}<select name="group"></select></label>
        <label>${t("Ad","Name")} · TR<input name="tr" lang="tr" maxlength="48"></label>
        <label>${t("Ad","Name")} · EN<input name="en" lang="en" maxlength="48"></label>
        <label>${t("Açıklama","Description")} · TR<textarea rows="3" name="infoTr" lang="tr" maxlength="140"></textarea></label>
        <label>${t("Açıklama","Description")} · EN<textarea rows="3" name="infoEn" lang="en" maxlength="140"></textarea></label>
      </fieldset>
      <p role="status"></p>
      <div class="row"><button type="button" class="btn" name="back">${I18n.t("Vazgeç")}</button>
      <button class="btn btn-primary" name="publish">${t("Listeyi yayımla","Publish list")}</button></div></form>`;
    const form = dialog.querySelector("form");
    const control = n => form.elements.namedItem(n);
    const status = form.querySelector("[role=status]");
    const fields = form.querySelector("fieldset");
    for (const [id,label] of Object.entries(Toolbox.groups)) control("group").add(new Option(t(...label),id));
    const select = control("item");
    function options() {
      select.replaceChildren(...items.map((tool,i) => new Option(
        (i+1) + ". " + (tool.featured ? "★ " : "") + (tool[I18n.lang] || tool.id) +
        (tool.visible ? "" : t(" (gizli)"," (hidden)")), String(i))));
      select.selectedIndex = current;
    }
    function refresh() {
      const data = items[current];
      options();
      for (const key of ["tr","en","infoTr","infoEn","group"]) {
        const input = control(key);
        input.value = data[key];
        if (key !== "group") input.placeholder = Toolbox.registry.find(it => it.id === data.id)[key];
      }
      for (const key of ["visible","featured"]) control(key).checked = data[key];
      control("up").disabled = current === 0;
      control("down").disabled = current === items.length - 1;
    }
    select.onchange = () => { current = select.selectedIndex; refresh(); };
    fields.oninput = ({target}) => {
      if (target === select) return;
      items[current][target.name] = target.type === "checkbox" ? target.checked : target.value;
      dirty = true;
      options();
    };
    function move(step) {
      const [item] = items.splice(current,1);
      current += step;
      items.splice(current,0,item);
      dirty = true;
      refresh();
    }
    control("up").onclick = () => move(-1);
    control("down").onclick = () => move(1);
    control("back").onclick = () => { if (mayClose()) dialog.close(); };
    form.onsubmit = async event => {
      event.preventDefault();
      if (saving) return;
      fields.disabled = control("publish").disabled = control("back").disabled = saving = true;
      status.textContent = t("Yayımlanıyor…","Publishing…");
      try {
        const saved = await AytaStore.saveToolSettings(Toolbox.resolve(items),revision);
        revision = saved.revision;
        items = Toolbox.resolve(saved.settings);
        dirty = false;
        refresh();
        status.textContent = t("Araç listesi yayımlandı.","Tools published.");
      } catch (error) { status.textContent = error.message; }
      finally { fields.disabled = control("publish").disabled = control("back").disabled = saving = false; }
    };
    refresh();
  }
  I18n.onChange(() => { if (items && dialog.open && !saving) render(); });
})();
