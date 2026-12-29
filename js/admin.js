(function () {
  const { t } = I18n;
  const LOGIN_URL = "login.html?lang=" + I18n.lang;

  const el = (id) => document.getElementById(id);
  const panel = document.querySelector(".admin-shell");
  const loader = document.querySelector(".loader");
  const previewDialog = el("preview-dialog");
  let busy = false;
  let dirty = false;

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
  const englishFields = { name: "name", shortDescription: "short", about: "about", privacyPolicy: "privacy", termsOfUse: "terms" };
  function contentLanguage() {
    return el("english").hidden ? I18n.lang : "en";
  }

  function setStatus(message) {
    statusEl.textContent = message || "";
    if (message && statusEl.getBoundingClientRect().top > innerHeight) {
      statusEl.scrollIntoView({ block: "nearest" });
    }
  }

  function lock(value) {
    busy = value;
    form.inert = value;
    placeholder.inert = value;
    document.querySelector(".admin-list-panel").inert = value;
    el("auth-logout-btn").disabled = value;
  }

  async function persist(nextApps, done) {
    if (busy) return;
    lock(true);
    setStatus(t("Kaydediliyor…"));
    try {
      apps = await AytaStore.savePublished(nextApps);
      done();
      renderList();
    } catch (error) {
      setStatus(error.message || t("Kaydedilemedi."));
    } finally {
      lock(false);
    }
  }

  function canDiscard() {
    return !busy && (!dirty || confirm(t("Kaydedilmemiş değişikliklerden vazgeçilsin mi?")));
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
      select.innerHTML = `<strong>${escapeAttr(app.name)}</strong><span class="status-pill ${app.published ? "" : "is-draft"}">${app.published ? t("Yayında") : t("Taslak")}</span>`;
      if (app.id === selectedId) select.setAttribute("aria-current", "true");
      select.addEventListener("click", () => selectApp(app.id));

      const up = document.createElement("button");
      up.type = "button";
      up.className = "btn btn-ghost btn-small";
      up.textContent = "↑";
      up.title = t("Yukarı taşı");
      up.disabled = index === 0;
      up.addEventListener("click", () => moveApp(index, -1));

      const down = document.createElement("button");
      down.type = "button";
      down.className = "btn btn-ghost btn-small";
      down.textContent = "↓";
      down.title = t("Aşağı taşı");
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
    await persist(copy, () => setStatus(t("Vitrin sırası güncellendi.")));
  }

  function renderLinks() {
    linksList.innerHTML = "";
    draftLinks.forEach((link, index) => {
      const row = document.createElement("div");
      row.className = "link-item";
      row.innerHTML = `
        <div class="link-fields"><input aria-label="${t("Bağlantı adı")}" data-link-label="${index}" placeholder="${t("Etiket, örn. App Store")}" value="${escapeAttr(link.label)}" />
        <input lang="en" aria-label="${t("İngilizce bağlantı adı")}" data-link-en="${index}" placeholder="${t("İngilizce etiket (isteğe bağlı)")}" value="${escapeAttr(link.labelEn)}" /></div>
        <input type="url" aria-label="${t("Bağlantı adresi")}" data-link-url="${index}" placeholder="https://" value="${escapeAttr(link.url)}" />
        <button type="button" class="btn btn-ghost" data-remove-link="${index}">${t("Kaldır")}</button>`;
      linksList.appendChild(row);
    });
  }

  function renderShots() {
    shotsList.innerHTML = "";
    draftShots.forEach((src, index) => {
      const row = document.createElement("div");
      row.className = "shot-item";
      row.innerHTML = `
        <img alt="${t("Ekran görüntüsü")} ${index + 1}" loading="lazy" />
        <div class="row">
          <button type="button" class="btn" aria-label="${t("Öne taşı")}" data-index="${index}" data-action="-1" ${index === 0 ? "disabled" : ""}>←</button>
          <button type="button" class="btn" aria-label="${t("Arkaya taşı")}" data-index="${index}" data-action="1" ${index === draftShots.length - 1 ? "disabled" : ""}>→</button>
          <button type="button" class="btn" aria-label="${t("Görseli kaldır")}" data-index="${index}" data-action="remove">×</button>
        </div>`;
      AytaStore.showMedia(row.querySelector("img"), src, true);
      shotsList.appendChild(row);
    });
  }

  function setImage(id, src) {
    const image = el(id);
    image.hidden = !src;
    AytaStore.showMedia(image, src, true);
  }

  function renderIcon() {
    setImage("icon-image", draftIcon);
    el("icon-plus").hidden = !!draftIcon;
    el("remove-icon-btn").hidden = !draftIcon;
  }

  function collectLinks() {
    return draftLinks.map((_, index) => ({
      label: (linksList.querySelector(`[data-link-label="${index}"]`) || {}).value || "",
      labelEn: linksList.querySelector(`[data-link-en="${index}"]`).value,
      url: (linksList.querySelector(`[data-link-url="${index}"]`) || {}).value || "",
    }));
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
        en: Object.fromEntries(Object.entries(englishFields).map(([key, suffix]) =>
          [key, el("en-" + suffix).value])),
        screenshots: draftShots,
        privacyPolicy: document.getElementById("field-privacy").value,
        termsOfUse: document.getElementById("field-terms").value,
        published: document.getElementById("field-published").value === "published",
      },
      apps,
      currentId
    );
  }

  function absolutePageUrl(page, id) {
    return new URL(AytaStore.pageUrl(page, id) + "&lang=" + I18n.lang, location.href).href;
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
    const description = el("field-short").value;
    el("counter").textContent = description.length + " / 180";
    const english = contentLanguage() === "en";
    el("en-counter").textContent = el("en-short").value.length + " / 180";
    el("sample-name").textContent = (english && el("en-name").value.trim()) || el("field-name").value || t("Uygulama adı");
    el("sample-short").textContent = (english && el("en-short").value.trim()) || description;
    el("save-btn").textContent = el("field-published").value === "draft" ? t("Taslağı kaydet") : t("Yayımla");
  }

  function updateMedia() {
    renderIcon();
    renderShots();
    el("optimize-media").hidden = ![draftIcon, ...draftShots].some(isLargeImage);
    setImage("sample-icon", draftIcon);
    setImage("sample-shot", draftShots[0]);
  }

  function showTab(id) {
    form.querySelectorAll(".section").forEach((section) => { section.hidden = section.id !== id; });
    form.querySelectorAll("[data-tab]").forEach((tab) => {
      tab.setAttribute("aria-pressed", String(tab.dataset.tab === id));
    });
  }

  form.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.onclick = () => { showTab(tab.dataset.tab); refreshPreview(); };
  });

  function showEditor(visible) {
    dirty = false;
    form.hidden = !visible;
    placeholder.hidden = visible;
    document.querySelector(".preview-pane").hidden = !visible;
    if (!visible) selectedId = null;
  }

  function fillForm(app) {
    showEditor(true);
    showTab("info");
    el("editor-title").textContent = app.id ? t("Uygulamayı düzenle") : t("Yeni uygulama");
    el("delete-btn").textContent = app.id ? t("Sil") : t("Vazgeç");
    document.getElementById("field-id").value = app.id || "";
    document.getElementById("field-name").value = app.name || "";
    document.getElementById("field-short").value = app.shortDescription || "";
    document.getElementById("field-about").value = app.about || app.detailedDescription || "";
    document.getElementById("field-privacy").value = app.privacyPolicy || "";
    document.getElementById("field-terms").value = app.termsOfUse || "";
    document.getElementById("field-published").value = app.published === false ? "draft" : "published";
    for (const [key, suffix] of Object.entries(englishFields)) {
      el("en-" + suffix).value = app.en?.[key] || "";
    }
    draftLinks = (app.links || []).map((link) => ({ ...link }));
    draftShots = (app.screenshots || []).slice();
    draftIcon = app.icon || "";
    if (!draftLinks.length) draftLinks.push({ label: "", url: "" });
    renderLinks();
    updateMedia();
    renderStoreUrls(app.id);
    setStatus("");
    refreshPreview();
  }

  function selectApp(id) {
    if (!canDiscard()) return;
    selectedId = id;
    const app = apps.find((item) => item.id === id);
    renderList();
    if (app) fillForm(app);
    el("editor").scrollIntoView({block: "start"});
  }

  function startNew() {
    if (!canDiscard()) return;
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
    el("editor").scrollIntoView({block: "start"});
    el("field-name").focus({preventScroll: true});
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  // Encode sequentially so a batch of camera photos only needs one canvas.
  async function optimizeImage(file, icon) {
    if (!file.type.startsWith("image/")) throw new Error(t("Görsel dosyası seçin."));
    const image = new Image();
    const url = URL.createObjectURL(file);
    const canvas = document.createElement("canvas");
    try {
      image.src = url;
      await image.decode();
      const longEdge = Math.max(image.naturalWidth, image.naturalHeight);
      if (!longEdge) throw new Error();
      const target = icon ? 100000 : 280000;
      let edge = Math.min(longEdge, icon ? 640 : 2000);
      let blob;
      for (const quality of [0.9, 0.82, 0.76, 0.7]) {
        canvas.width = Math.max(1, Math.round(image.naturalWidth * edge / longEdge));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * edge / longEdge));
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
        if (!blob) throw new Error();
        if (blob.size <= target) break;
        edge *= Math.min(0.9, Math.sqrt(target / blob.size) * 1.1);
      }
      const keepOriginal = /^image\/(png|jpeg|webp)$/.test(file.type)
        && file.size < blob.size && longEdge <= (icon ? 640 : 2000);
      return await readFileAsDataUrl(keepOriginal ? file : blob);
    } finally {
      URL.revokeObjectURL(url);
      canvas.width = canvas.height = 0;
    }
  }

  function isLargeImage(src, index) {
    return src.startsWith("data:image/") && src.length > (index ? 400000 : 150000);
  }

  el("optimize-media").onclick = async () => {
    if (busy) return;
    lock(true);
    let saved = 0;
    try {
      const sources = [draftIcon, ...draftShots];
      for (const [i, src] of sources.entries()) {
        if (!isLargeImage(src, i)) continue;
        setStatus(t("Görseller küçültülüyor…"));
        const blob = await (await fetch(src)).blob();
        const smaller = await optimizeImage(blob, i === 0);
        if (smaller.length < src.length) {
          saved += src.length - smaller.length;
          sources[i] = smaller;
        }
      }
      if (!saved) return setStatus(t("Görseller zaten uygun boyutta."));
      [draftIcon, ...draftShots] = sources;
      dirty = true;
      updateMedia();
      setStatus(I18n.lang === "en"
        ? `Reduced by ${Math.ceil(saved / 1024)} KB. Check the preview and save.`
        : `Kayıt boyutu ${Math.ceil(saved / 1024)} KB azaldı. Önizlemeyi kontrol edip kaydet.`);
    } catch {
      setStatus(t("Görseller küçültülemedi. Mevcut dosyalar korundu."));
    } finally {
      lock(false);
    }
  };

  async function upload(files, icon) {
    if (busy || !files.length) return;
    lock(true);
    const errors = [];
    try {
      for (const [i, file] of files.entries()) {
        setStatus(`${t("Görsel hazırlanıyor")} · ${i + 1} / ${files.length}`);
        try {
          const src = await optimizeImage(file, icon);
          if (icon) draftIcon = src;
          else draftShots.push(src);
          dirty = true;
        } catch {
          errors.push(file.name);
        }
      }
      updateMedia();
      setStatus(errors.length ? t("Okunamadı. PNG, JPG veya WebP deneyin —") + " " + errors.join(", ") : t("Görseller hazır. Değişiklikleri kaydetmeyi unutma."));
    } finally {
      lock(false);
    }
  }

  for (const [id, zone, icon] of [["icon-file", "icon-preview", true], ["shot-file", "drop-zone", false]]) {
    el(id).onchange = (event) => {
      const files = Array.from(event.target.files);
      event.target.value = "";
      upload(files, icon);
    };
    el(zone).ondragover = (event) => {
      event.preventDefault();
      el(zone).classList.add("drag");
    };
    el(zone).ondragleave = () => el(zone).classList.remove("drag");
    el(zone).ondrop = (event) => {
      event.preventDefault();
      el(zone).classList.remove("drag");
      const files = Array.from(event.dataTransfer.files);
      upload(icon ? files.slice(0, 1) : files, icon);
    };
  }

  form.addEventListener("invalid", (event) => {
    const section = event.target.closest(".section");
    if (section) showTab(section.id);
  }, true);

  form.onsubmit = async (event) => {
    event.preventDefault();
    const next = readFormApp();
    if (!next.name) {
      showTab("info");
      el("field-name").focus();
      return setStatus(t("Uygulama adı gerekli."));
    }
    const invalid = collectLinks().some(({label, labelEn, url}) =>
      (label.trim() || labelEn.trim() || url.trim()) && (!label.trim() || !/^https?:\/\//i.test(url.trim())));
    if (invalid) {
      showTab("stores");
      return setStatus(t("Bağlantı adını ve http veya https ile başlayan adresi girin."));
    }
    const copy = selectedId ? apps.map((app) => app.id === selectedId ? next : app) : [...apps, next];
    await persist(copy, () => {
      selectedId = next.id;
      fillForm(apps.find((app) => app.id === selectedId));
      setStatus(next.published ? t("Uygulama yayında.") : t("Taslak kaydedildi."));
    });
  };

  form.oninput = (event) => {
    if (event.target.type === "file") return;
    dirty = true;
    refreshPreview();
  };
  el("new-app-btn").onclick = el("create-app").onclick = startNew;
  el("add-link-btn").onclick = () => {
    draftLinks = [...collectLinks(), { label: "", url: "" }];
    renderLinks();
    linksList.lastElementChild.querySelector("input").focus();
  };
  linksList.onclick = (event) => {
    const button = event.target.closest("[data-remove-link]");
    if (!button) return;
    draftLinks = collectLinks();
    draftLinks.splice(Number(button.dataset.removeLink), 1);
    dirty = true;
    renderLinks();
  };
  shotsList.onclick = (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    const [src] = draftShots.splice(index, 1);
    if (button.dataset.action !== "remove") draftShots.splice(index + Number(button.dataset.action), 0, src);
    dirty = true;
    updateMedia();
  };
  el("remove-icon-btn").onclick = () => {
    draftIcon = "";
    dirty = true;
    updateMedia();
  };

  function preview(app) {
    window.AytaPreview = [app];
    previewFrame.src = AytaStore.pageUrl("uygulama.html", app.id) + "&onizleme=1&lang=" + contentLanguage();
    previewDialog.showModal();
  }
  previewDialog.onclose = () => {
    previewFrame.removeAttribute("src");
    delete window.AytaPreview;
  };
  el("preview-btn").onclick = () => {
    const app = readFormApp();
    if (!app.name) return setStatus(t("Önizlemek için uygulama adı gerekli."));
    preview(app);
  };
  el("delete-btn").onclick = () => {
    if (!selectedId) {
      if (canDiscard()) {
        showEditor(false);
        setStatus("");
      }
    } else if (confirm(t("Uygulama ve tüm içerikleri silinsin mi?"))) {
      persist(apps.filter((app) => app.id !== selectedId), () => {
        showEditor(false);
        setStatus(t("Uygulama silindi."));
      });
    }
  };
  el("auth-logout-btn").onclick = () => {
    if (!canDiscard()) return;
    panel.hidden = true;
    AytaStore.signOut();
    location.replace("login.html?lang=" + I18n.lang);
  };

  const passwordDialog = el("password-dialog");
  el("password-btn").onclick = () => passwordDialog.showModal();
  el("cancel-password").onclick = () => passwordDialog.close();
  passwordDialog.onclose = () => {
    el("password-form").reset();
    el("password-status").textContent = "";
  };
  el("password-form").onsubmit = async (event) => {
    event.preventDefault();
    const passwordForm = event.target;
    passwordForm.inert = true;
    try {
      await AytaStore.changePassword(el("old-password").value, el("new-password").value);
      passwordDialog.close();
      setStatus(t("Şifre değiştirildi."));
    } catch (error) {
      el("password-status").textContent = error.message;
    } finally {
      passwordForm.inert = false;
    }
  };

  async function initCatalog() {
    panel.hidden = true;
    loader.hidden = false;
    try {
      const session = await AytaStore.verifiedSession();
      if (!session) return location.replace(LOGIN_URL);
      apps = await AytaStore.fetchRemoteCatalog(session);
      await AytaStore.loadEnglish(apps);
      el("auth-email-label").textContent = session.username;
      showEditor(false);
      renderList();
      setStatus("");
      loader.hidden = true;
      panel.hidden = false;
      if (!apps.length) startNew();
    } catch (error) {
      if (!AytaStore.currentSession()) return location.replace(LOGIN_URL);
      loader.replaceChildren();
      const message = document.createElement("p");
      message.textContent = t("Panel yüklenemedi. Bağlantını kontrol et.");
      const retry = document.createElement("button");
      retry.className = "btn";
      retry.textContent = t("Tekrar dene");
      retry.onclick = () => location.reload();
      loader.append(message, retry);
    }
  }
  window.addEventListener("beforeunload", (event) => {
    if (dirty || busy) { event.preventDefault(); event.returnValue = true; }
  });
  window.addEventListener("pagehide", () => { panel.hidden = true; previewDialog.close(); });
  window.addEventListener("pageshow", (event) => { if (event.persisted) initCatalog(); });
  I18n.onChange(() => {
    if (panel.hidden) return;
    renderList();
    if (form.hidden) return;
    draftLinks = collectLinks();
    renderLinks();
    renderShots();
    renderStoreUrls(selectedId);
    refreshPreview();
    el("editor-title").textContent = selectedId ? t("Uygulamayı düzenle") : t("Yeni uygulama");
    el("delete-btn").textContent = selectedId ? t("Sil") : t("Vazgeç");
    setStatus("");
  });
  initCatalog();
})();
