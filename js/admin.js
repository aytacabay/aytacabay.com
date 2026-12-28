(function () {
  const listEl = document.getElementById("app-list");
  const emptyEl = document.getElementById("empty-list");
  const form = document.getElementById("app-form");
  const placeholder = document.getElementById("editor-placeholder");
  const linksList = document.getElementById("links-list");
  const shotsList = document.getElementById("shots-list");
  const statusEl = document.getElementById("form-status");

  let apps = [];
  let selectedId = null;
  let draftLinks = [];
  let draftShots = [];

  function setStatus(message) {
    statusEl.textContent = message || "";
  }

  function persist() {
    AytaStore.writeDraft(apps);
  }

  function renderList() {
    listEl.innerHTML = "";
    emptyEl.hidden = apps.length > 0;
    apps.forEach((app) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = app.name;
      if (app.id === selectedId) button.setAttribute("aria-current", "true");
      button.addEventListener("click", () => selectApp(app.id));
      item.appendChild(button);
      listEl.appendChild(item);
    });
  }

  function renderLinks() {
    linksList.innerHTML = "";
    draftLinks.forEach((link, index) => {
      const row = document.createElement("div");
      row.className = "link-item";
      row.innerHTML = `
        <input data-link-label="${index}" placeholder="Etiket, örn. App Store" value="${escapeAttr(link.label)}" />
        <input data-link-url="${index}" placeholder="https://" value="${escapeAttr(link.url)}" />
        <button type="button" class="btn btn-ghost" data-remove-link="${index}">Kaldır</button>`;
      linksList.appendChild(row);
    });
  }

  function renderShots() {
    shotsList.innerHTML = "";
    draftShots.forEach((src, index) => {
      const row = document.createElement("div");
      row.className = "shot-item";
      const isEmbedded = src.indexOf("data:") === 0;
      row.innerHTML = `
        <img src="${escapeAttr(src)}" alt="Ekran görüntüsü ${index + 1}" />
        ${
          isEmbedded
            ? `<p class="muted">Yüklenen görsel ${index + 1}<input type="hidden" data-shot-src="${index}" value="${escapeAttr(src)}" /></p>`
            : `<input data-shot-src="${index}" value="${escapeAttr(src)}" />`
        }
        <button type="button" class="btn btn-ghost" data-remove-shot="${index}">Kaldır</button>`;
      shotsList.appendChild(row);
    });
  }

  function escapeAttr(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function collectLinks() {
    return draftLinks.map((_, index) => ({
      label: (linksList.querySelector(`[data-link-label="${index}"]`) || {}).value || "",
      url: (linksList.querySelector(`[data-link-url="${index}"]`) || {}).value || "",
    }));
  }

  function collectShots() {
    return draftShots.map((_, index) => {
      const input = shotsList.querySelector(`[data-shot-src="${index}"]`);
      return input ? input.value : draftShots[index];
    });
  }

  function fillForm(app) {
    form.hidden = false;
    placeholder.hidden = true;
    document.getElementById("field-id").value = app.id || "";
    document.getElementById("field-name").value = app.name || "";
    document.getElementById("field-short").value = app.shortDescription || "";
    document.getElementById("field-about").value = app.about || app.detailedDescription || "";
    document.getElementById("field-privacy").value = app.privacyPolicy || "";
    document.getElementById("field-terms").value = app.termsOfUse || "";
    draftLinks = (app.links || []).map((link) => ({ ...link }));
    draftShots = (app.screenshots || []).slice();
    if (!draftLinks.length) draftLinks.push({ label: "", url: "" });
    renderLinks();
    renderShots();
    renderStoreUrls(app.id);
    setStatus("");
  }

  function absolutePageUrl(page, id) {
    return new URL(AytaStore.pageUrl(page, id), location.href).href;
  }

  function renderStoreUrls(id) {
    const box = document.getElementById("store-urls");
    if (!id) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    document.getElementById("url-app").value = absolutePageUrl("uygulama.html", id);
    document.getElementById("url-privacy").value = absolutePageUrl("gizlilik.html", id);
    document.getElementById("url-terms").value = absolutePageUrl("kosullar.html", id);
  }

  function selectApp(id) {
    selectedId = id;
    const app = apps.find((item) => item.id === id);
    renderList();
    if (app) fillForm(app);
  }

  function startNew() {
    selectedId = null;
    renderList();
    fillForm({
      id: "",
      name: "",
      shortDescription: "",
      about: "",
      detailedDescription: "",
      links: [],
      screenshots: [],
      privacyPolicy: "",
      termsOfUse: "",
    });
    document.getElementById("field-name").focus();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    draftLinks = collectLinks();
    draftShots = collectShots();
    const currentId = document.getElementById("field-id").value || null;
    const next = AytaStore.normalizeApp(
      {
        id: currentId || undefined,
        name: document.getElementById("field-name").value,
        shortDescription: document.getElementById("field-short").value,
        about: document.getElementById("field-about").value,
        detailedDescription: document.getElementById("field-about").value,
        links: draftLinks,
        screenshots: draftShots,
        privacyPolicy: document.getElementById("field-privacy").value,
        termsOfUse: document.getElementById("field-terms").value,
      },
      apps,
      currentId
    );

    if (!next.name) {
      setStatus("Uygulama adı gerekli.");
      return;
    }

    if (!currentId) {
      next.id = AytaStore.uniqueId(next.name, apps, null);
      apps.push(next);
    } else {
      const index = apps.findIndex((app) => app.id === currentId);
      if (index >= 0) apps[index] = next;
      else apps.push(next);
    }

    persist();
    selectedId = next.id;
    renderList();
    fillForm(next);
    setStatus("Kaydedildi. Ziyaretçiler için apps.json dosyasını dışa aktarıp yayımlayın.");
  });

  document.getElementById("new-app-btn").addEventListener("click", startNew);

  document.getElementById("add-link-btn").addEventListener("click", () => {
    draftLinks = collectLinks();
    draftLinks.push({ label: "", url: "" });
    renderLinks();
  });

  linksList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-link]");
    if (!button) return;
    draftLinks = collectLinks();
    draftLinks.splice(Number(button.getAttribute("data-remove-link")), 1);
    renderLinks();
  });

  shotsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-shot]");
    if (!button) return;
    draftShots = collectShots();
    draftShots.splice(Number(button.getAttribute("data-remove-shot")), 1);
    renderShots();
  });

  document.getElementById("add-shot-url-btn").addEventListener("click", () => {
    const input = document.getElementById("shot-url");
    const value = input.value.trim();
    if (!value) return;
    draftShots = collectShots();
    draftShots.push(value);
    input.value = "";
    renderShots();
  });

  document.getElementById("shot-file").addEventListener("change", async (event) => {
    const files = Array.from(event.target.files || []);
    draftShots = collectShots();
    for (const file of files) {
      draftShots.push(await readFileAsDataUrl(file));
    }
    event.target.value = "";
    renderShots();
  });

  document.getElementById("delete-btn").addEventListener("click", () => {
    const currentId = document.getElementById("field-id").value;
    if (!currentId) {
      form.hidden = true;
      placeholder.hidden = false;
      return;
    }
    apps = apps.filter((app) => app.id !== currentId);
    persist();
    selectedId = null;
    form.hidden = true;
    placeholder.hidden = false;
    renderList();
  });

  document.getElementById("export-btn").addEventListener("click", () => {
    AytaStore.downloadJson(apps);
    setStatus("apps.json indirildi.");
  });

  document.getElementById("import-btn").addEventListener("click", () => {
    document.getElementById("import-file").click();
  });

  document.getElementById("import-file").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      apps = AytaStore.normalizeCatalog(parsed);
      persist();
      selectedId = null;
      form.hidden = true;
      placeholder.hidden = false;
      renderList();
      setStatus("İçe aktarıldı.");
    } catch (error) {
      setStatus("JSON okunamadı.");
    }
    event.target.value = "";
  });

  document.getElementById("reset-btn").addEventListener("click", async () => {
    AytaStore.clearDraft();
    apps = await AytaStore.fetchPublished();
    selectedId = null;
    form.hidden = true;
    placeholder.hidden = false;
    renderList();
    setStatus("Yayındaki veri yüklendi.");
  });

  async function init() {
    const loaded = await AytaStore.loadApps();
    apps = loaded.apps;
    renderList();
  }

  init().catch(() => {
    apps = [];
    renderList();
    setStatus("Yayındaki veri okunamadı. Yerel taslakla devam edebilirsiniz.");
  });
})();
