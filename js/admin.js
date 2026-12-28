(function () {
  const LOGIN_URL = "login.html?return=admin.html";

  if (!AytaStore.currentSession()) {
    location.replace(LOGIN_URL);
    return;
  }

  const listEl = document.getElementById("app-list");
  const emptyEl = document.getElementById("empty-list");
  const form = document.getElementById("app-form");
  const placeholder = document.getElementById("editor-placeholder");
  const linksList = document.getElementById("links-list");
  const shotsList = document.getElementById("shots-list");
  const statusEl = document.getElementById("form-status");
  const previewFrame = document.getElementById("preview-frame");

  let apps = [];
  let selectedId = null;
  let draftLinks = [];
  let draftShots = [];
  let draftIcon = "";

  const MAX_IMAGE_BYTES = 500 * 1024;
  const MAX_CATALOG_BYTES = 4 * 1024 * 1024;

  function setStatus(message) {
    statusEl.textContent = message || "";
  }

  function dataUrlByteSize(dataUrl) {
    const base64 = String(dataUrl || "").split(",")[1] || "";
    return Math.ceil((base64.length * 3) / 4);
  }

  function catalogByteSize(nextApps) {
    return new Blob([JSON.stringify(AytaStore.normalizeCatalog(nextApps))]).size;
  }

  function ensureCatalogFits(nextApps) {
    const size = catalogByteSize(nextApps);
    if (size > MAX_CATALOG_BYTES) {
      throw new Error(
        "Katalog çok büyük (" +
          Math.round(size / 1024) +
          " KB). Görüntüleri küçültün veya bazı ekran görüntülerini kaldırın."
      );
    }
  }

  async function persist(nextApps) {
    const payload = nextApps || apps;
    ensureCatalogFits(payload);
    apps = await AytaStore.savePublished(payload);
  }

  function compressDataUrl(dataUrl, mime) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Görsel işlenemedi."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const preferJpeg = mime !== "image/png" && mime !== "image/webp";
        let quality = 0.86;
        let result = canvas.toDataURL(preferJpeg ? "image/jpeg" : "image/png", quality);
        while (dataUrlByteSize(result) > MAX_IMAGE_BYTES && quality > 0.35) {
          quality -= 0.08;
          result = canvas.toDataURL("image/jpeg", quality);
        }
        if (dataUrlByteSize(result) > MAX_IMAGE_BYTES) {
          reject(
            new Error(
              "Görsel " + Math.round(MAX_IMAGE_BYTES / 1024) + " KB sınırını aşıyor. Daha küçük bir dosya seçin."
            )
          );
          return;
        }
        resolve(result);
      };
      img.onerror = () => reject(new Error("Görsel işlenemedi."));
      img.src = dataUrl;
    });
  }

  async function processImageFile(file) {
    if (!file || !String(file.type || "").startsWith("image/")) {
      throw new Error("Yalnızca görsel dosyaları yüklenebilir.");
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrlByteSize(dataUrl) <= MAX_IMAGE_BYTES) {
      return dataUrl;
    }
    return compressDataUrl(dataUrl, file.type);
  }

  function escapeAttr(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function renderList() {
    listEl.innerHTML = "";
    emptyEl.hidden = apps.length > 0;
    apps.forEach((app, index) => {
      const item = document.createElement("li");
      item.className = "admin-list-item";
      const select = document.createElement("button");
      select.type = "button";
      select.className = "app-select";
      select.innerHTML = `${escapeAttr(app.name)}<span class="status-pill ${app.published ? "" : "is-draft"}">${app.published ? "Yayında" : "Taslak"}</span>`;
      if (app.id === selectedId) select.setAttribute("aria-current", "true");
      select.addEventListener("click", () => selectApp(app.id));

      const up = document.createElement("button");
      up.type = "button";
      up.className = "btn btn-ghost btn-small";
      up.textContent = "Yukarı";
      up.disabled = index === 0;
      up.addEventListener("click", () => moveApp(index, -1));

      const down = document.createElement("button");
      down.type = "button";
      down.className = "btn btn-ghost btn-small";
      down.textContent = "Aşağı";
      down.disabled = index === apps.length - 1;
      down.addEventListener("click", () => moveApp(index, 1));

      item.appendChild(select);
      item.appendChild(up);
      item.appendChild(down);
      listEl.appendChild(item);
    });
  }

  async function moveApp(index, delta) {
    const next = index + delta;
    if (next < 0 || next >= apps.length) return;
    const copy = apps.slice();
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item);
    apps = copy;
    try {
      await persist();
      renderList();
      setStatus("Vitrin sırası güncellendi.");
    } catch (error) {
      setStatus(error.message || "Sıra kaydedilemedi.");
    }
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
      row.innerHTML = `
        <img src="${escapeAttr(src)}" alt="Ekran görüntüsü ${index + 1}" />
        <p class="muted">Ekran görüntüsü ${index + 1}<input type="hidden" data-shot-src="${index}" value="${escapeAttr(src)}" /></p>
        <button type="button" class="btn btn-ghost" data-remove-shot="${index}">Kaldır</button>`;
      shotsList.appendChild(row);
    });
  }

  function renderIcon() {
    const box = document.getElementById("icon-preview");
    const image = document.getElementById("icon-image");
    if (!draftIcon) {
      box.hidden = true;
      image.removeAttribute("src");
      return;
    }
    box.hidden = false;
    image.src = draftIcon;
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

  function readFormApp() {
    const currentId = document.getElementById("field-id").value || null;
    return AytaStore.normalizeApp(
      {
        id: currentId || AytaStore.uniqueId(document.getElementById("field-name").value, apps, null),
        name: document.getElementById("field-name").value,
        shortDescription: document.getElementById("field-short").value,
        about: document.getElementById("field-about").value,
        icon: draftIcon,
        links: collectLinks(),
        screenshots: collectShots(),
        privacyPolicy: document.getElementById("field-privacy").value,
        termsOfUse: document.getElementById("field-terms").value,
        published: document.getElementById("field-published").value === "published",
      },
      apps,
      currentId
    );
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

  function refreshPreview() {
    if (form.hidden) {
      previewFrame.removeAttribute("src");
      return;
    }
    const app = readFormApp();
    if (!app.name) {
      previewFrame.removeAttribute("src");
      return;
    }
    AytaStore.writePreview(app);
    previewFrame.src = `uygulama.html?id=${encodeURIComponent(app.id)}&onizleme=1&t=${Date.now()}`;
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
    document.getElementById("field-published").value = app.published === false ? "draft" : "published";
    draftLinks = (app.links || []).map((link) => ({ ...link }));
    draftShots = (app.screenshots || []).slice();
    draftIcon = app.icon || "";
    if (!draftLinks.length) draftLinks.push({ label: "", url: "" });
    renderLinks();
    renderShots();
    renderIcon();
    renderStoreUrls(app.id);
    setStatus("");
    refreshPreview();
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
      icon: "",
      links: [],
      screenshots: [],
      privacyPolicy: "",
      termsOfUse: "",
      published: false,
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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    draftLinks = collectLinks();
    draftShots = collectShots();
    const currentId = document.getElementById("field-id").value || null;
    const next = readFormApp();

    if (!next.name) {
      setStatus("Uygulama adı gerekli.");
      return;
    }

    const nextApps = apps.slice();
    if (!currentId) {
      nextApps.push(next);
    } else {
      const index = nextApps.findIndex((app) => app.id === currentId);
      if (index >= 0) nextApps[index] = next;
      else nextApps.push(next);
    }

    try {
      await persist(nextApps);
      selectedId = next.id;
      renderList();
      fillForm(next);
      setStatus(next.published ? "Kaydedildi ve yayında." : "Taslak olarak kaydedildi.");
    } catch (error) {
      setStatus(error.message || "Kayıt yazılamadı.");
    }
  });

  form.addEventListener("input", () => {
    draftLinks = collectLinks();
    draftShots = collectShots();
    refreshPreview();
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
    refreshPreview();
  });

  shotsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-shot]");
    if (!button) return;
    draftShots = collectShots();
    draftShots.splice(Number(button.getAttribute("data-remove-shot")), 1);
    renderShots();
    refreshPreview();
  });

  document.getElementById("shot-file").addEventListener("change", async (event) => {
    const files = Array.from(event.target.files || []);
    draftShots = collectShots();
    try {
      for (const file of files) {
        draftShots.push(await processImageFile(file));
      }
    } catch (error) {
      setStatus(error.message || "Ekran görüntüsü yüklenemedi.");
    }
    event.target.value = "";
    renderShots();
    refreshPreview();
  });

  document.getElementById("icon-file").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      draftIcon = await processImageFile(file);
    } catch (error) {
      setStatus(error.message || "İkon yüklenemedi.");
    }
    event.target.value = "";
    renderIcon();
    refreshPreview();
  });

  document.getElementById("remove-icon-btn").addEventListener("click", () => {
    draftIcon = "";
    renderIcon();
    refreshPreview();
  });

  document.getElementById("preview-btn").addEventListener("click", () => {
    const app = readFormApp();
    if (!app.name) {
      setStatus("Önizlemek için uygulama adı gerekli.");
      return;
    }
    AytaStore.writePreview(app);
    window.open(`uygulama.html?id=${encodeURIComponent(app.id)}&onizleme=1`, "_blank");
  });

  document.getElementById("delete-btn").addEventListener("click", async () => {
    const currentId = document.getElementById("field-id").value;
    if (!currentId) {
      form.hidden = true;
      placeholder.hidden = false;
      refreshPreview();
      return;
    }
    apps = apps.filter((app) => app.id !== currentId);
    try {
      await persist();
      selectedId = null;
      form.hidden = true;
      placeholder.hidden = false;
      renderList();
      refreshPreview();
      setStatus("Uygulama silindi.");
    } catch (error) {
      setStatus(error.message || "Silinemedi.");
    }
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
      apps = AytaStore.normalizeCatalog(JSON.parse(await file.text()));
      await persist();
      selectedId = null;
      form.hidden = true;
      placeholder.hidden = false;
      renderList();
      refreshPreview();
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
    refreshPreview();
    setStatus("Yayındaki veri yüklendi.");
  });

  function refreshAuthLabel() {
    const session = AytaStore.currentSession();
    document.getElementById("auth-email-label").textContent = (session && session.email) || "";
  }

  async function initCatalog() {
    const loaded = await AytaStore.loadApps({ includeDrafts: false });
    apps = loaded.apps;
    renderList();
  }

  document.getElementById("auth-logout-btn").addEventListener("click", () => {
    AytaStore.signOut();
    AytaStore.clearDraft();
    location.replace("login.html");
  });

  refreshAuthLabel();
  initCatalog().catch(() => {
    apps = [];
    renderList();
    setStatus("Yayındaki veri okunamadı.");
  });
})();
