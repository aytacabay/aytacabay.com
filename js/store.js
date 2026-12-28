(function (global) {
  const STORAGE_KEY = "aytacabay.apps.draft";
  const DATA_URL = "data/apps.json";

  function slugify(value) {
    return String(value || "")
      .trim()
      .toLocaleLowerCase("tr-TR")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "uygulama";
  }

  function uniqueId(name, apps, currentId) {
    const base = slugify(name);
    let id = base;
    let n = 2;
    while (apps.some((app) => app.id === id && app.id !== currentId)) {
      id = `${base}-${n}`;
      n += 1;
    }
    return id;
  }

  function normalizeApp(raw, apps, currentId) {
    const name = String(raw.name || "").trim();
    const links = Array.isArray(raw.links)
      ? raw.links
          .map((link) => ({
            label: String(link.label || "").trim(),
            url: String(link.url || "").trim(),
          }))
          .filter((link) => link.label && link.url)
      : [];
    const screenshots = Array.isArray(raw.screenshots)
      ? raw.screenshots.map((src) => String(src || "").trim()).filter(Boolean)
      : [];

    return {
      id: raw.id && String(raw.id).trim() ? String(raw.id).trim() : uniqueId(name, apps, currentId),
      name,
      shortDescription: String(raw.shortDescription || "").trim(),
      about: String(raw.about || raw.detailedDescription || "").trim(),
      detailedDescription: String(raw.about || raw.detailedDescription || "").trim(),
      links,
      screenshots,
      privacyPolicy: String(raw.privacyPolicy || "").trim(),
      termsOfUse: String(raw.termsOfUse || "").trim(),
    };
  }

  function pageUrl(page, id) {
    return page + "?id=" + encodeURIComponent(id);
  }

  function normalizeCatalog(raw) {
    const list = Array.isArray(raw) ? raw : Array.isArray(raw && raw.apps) ? raw.apps : [];
    const apps = [];
    list.forEach((item) => {
      const app = normalizeApp(item || {}, apps, item && item.id);
      if (app.name) apps.push(app);
    });
    return apps;
  }

  function readDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeCatalog(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function writeDraft(apps) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeCatalog(apps)));
  }

  function clearDraft() {
    localStorage.removeItem(STORAGE_KEY);
  }

  async function fetchPublished() {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Uygulama verisi okunamadı.");
    }
    return normalizeCatalog(await response.json());
  }

  async function loadApps() {
    const draft = readDraft();
    if (draft) {
      return { apps: draft, source: "draft" };
    }
    const apps = await fetchPublished();
    return { apps, source: "published" };
  }

  function findApp(apps, id) {
    return apps.find((app) => app.id === id) || null;
  }

  function downloadJson(apps) {
    const blob = new Blob([JSON.stringify(normalizeCatalog(apps), null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "apps.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  global.AytaStore = {
    STORAGE_KEY,
    slugify,
    uniqueId,
    normalizeApp,
    normalizeCatalog,
    readDraft,
    writeDraft,
    clearDraft,
    fetchPublished,
    loadApps,
    findApp,
    downloadJson,
    pageUrl,
  };
})(window);
