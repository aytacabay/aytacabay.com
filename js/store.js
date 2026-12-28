(function (global) {
  const STORAGE_KEY = "aytacabay.apps.draft";
  const PREVIEW_KEY = "aytacabay.apps.preview";
  const SESSION_KEY = "aytacabay.admin.session";
  const DATA_URL = "data/apps.json";

  function config() {
    return global.AytaConfig || {};
  }

  function supabaseUrl() {
    return String(config().supabaseUrl || "").replace(/\/$/, "");
  }

  function supabaseKey() {
    return String(config().supabaseKey || "");
  }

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
    const about = String(raw.about || raw.detailedDescription || "").trim();

    return {
      id: raw.id && String(raw.id).trim() ? String(raw.id).trim() : uniqueId(name, apps, currentId),
      name,
      shortDescription: String(raw.shortDescription || "").trim(),
      about,
      detailedDescription: about,
      icon: String(raw.icon || "").trim(),
      links,
      screenshots,
      privacyPolicy: String(raw.privacyPolicy || "").trim(),
      termsOfUse: String(raw.termsOfUse || "").trim(),
      published: raw.published === false ? false : true,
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

  function readJson(storage, key) {
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      return normalizeCatalog(JSON.parse(raw));
    } catch (error) {
      return null;
    }
  }

  function readDraft() {
    return readJson(localStorage, STORAGE_KEY);
  }

  function isQuotaError(error) {
    if (!error) return false;
    if (error.name === "QuotaExceededError") return true;
    if (error.code === 22 || error.code === 1014) return true;
    return /quota/i.test(String(error.message || ""));
  }

  function writeDraft(apps) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeCatalog(apps)));
  }

  function syncDraftAfterPublish(catalog) {
    try {
      writeDraft(catalog);
    } catch (error) {
      if (isQuotaError(error)) {
        clearDraft();
        return;
      }
      throw error;
    }
  }

  async function readResponseBody(response) {
    try {
      return await response.json();
    } catch (error) {
      return {};
    }
  }

  function formatApiError(response, data, fallback) {
    const parts = [];
    if (response && response.status) parts.push("HTTP " + response.status);
    if (data && data.code) parts.push(String(data.code));
    const message =
      (data && (data.message || data.error || data.msg || data.error_description || data.details)) || "";
    if (message) parts.push(String(message));
    if (data && data.hint) parts.push(String(data.hint));
    const summary = parts.filter(Boolean).join(" · ");
    return summary || fallback + (response && response.status ? " (" + response.status + ")" : "");
  }

  function clearDraft() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function writePreview(app) {
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(normalizeApp(app, [], app.id)));
  }

  function readPreview() {
    try {
      const raw = sessionStorage.getItem(PREVIEW_KEY);
      if (!raw) return null;
      return normalizeApp(JSON.parse(raw), [], null);
    } catch (error) {
      return null;
    }
  }

  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeSession(session) {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function authHeaders(session) {
    const key = supabaseKey();
    const headers = {
      apikey: key,
      Authorization: "Bearer " + ((session && session.access_token) || key),
    };
    return headers;
  }

  async function authRequest(path, body) {
    const response = await fetch(supabaseUrl() + path, {
      method: "POST",
      headers: {
        apikey: supabaseKey(),
        Authorization: "Bearer " + supabaseKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error_description || data.msg || data.error || "Giriş yapılamadı.");
    }
    return data;
  }

  function sessionFromAuth(data, emailFallback) {
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      email: (data.user && data.user.email) || emailFallback || "",
    };
  }

  async function refreshSession() {
    const session = readSession();
    if (!session || !session.refresh_token) return null;
    const data = await authRequest("/auth/v1/token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });
    const next = sessionFromAuth(data, session.email);
    writeSession(next);
    return next;
  }

  async function signIn(email, password) {
    const data = await authRequest("/auth/v1/token?grant_type=password", { email, password });
    const session = sessionFromAuth(data, email);
    writeSession(session);
    return session;
  }

  async function signUp(email, password) {
    const data = await authRequest("/auth/v1/signup", { email, password });
    if (data.access_token) {
      const session = sessionFromAuth(data, email);
      writeSession(session);
      return session;
    }
    throw new Error("Hesap oluşturuldu. E-posta onayından sonra giriş yapın.");
  }

  function signOut() {
    writeSession(null);
  }

  function currentSession() {
    return readSession();
  }

  async function fetchRemoteCatalog() {
    const response = await fetch(supabaseUrl() + "/rest/v1/site_catalog?id=eq.1&select=apps", {
      headers: authHeaders(),
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error("Uygulama verisi okunamadı.");
    }
    const rows = await response.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    return normalizeCatalog(row && row.apps);
  }

  async function fetchPublished() {
    try {
      return await fetchRemoteCatalog();
    } catch (error) {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Uygulama verisi okunamadı.");
      }
      return normalizeCatalog(await response.json());
    }
  }

  async function patchCatalog(session, catalog) {
    return fetch(supabaseUrl() + "/rest/v1/site_catalog?id=eq.1", {
      method: "PATCH",
      headers: {
        ...authHeaders(session),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        apps: catalog,
        updated_at: new Date().toISOString(),
      }),
    });
  }

  async function savePublished(apps) {
    let session = readSession();
    if (!session || !session.access_token) {
      throw new Error("Kaydetmek için yönetici girişi gerekli.");
    }
    const catalog = normalizeCatalog(apps);
    let response = await patchCatalog(session, catalog);
    if (response.status === 401) {
      const renewed = await refreshSession().catch(() => null);
      if (renewed && renewed.access_token) {
        session = renewed;
        response = await patchCatalog(session, catalog);
      }
    }
    const data = await readResponseBody(response);
    if (!response.ok) {
      throw new Error(formatApiError(response, data, "Yayın kaydı yazılamadı"));
    }
    const rows = Array.isArray(data) ? data : [];
    if (!rows.length) {
      throw new Error(
        formatApiError(
          { status: 403 },
          {
            code: "RLS",
            message:
              "Bu hesap siteyi güncelleyemez. Oturumdaki e-posta (yalnızca izinli yönetici hesapları) güncelleme yapabilir.",
          },
          "Bu hesap siteyi güncelleyemez"
        )
      );
    }
    syncDraftAfterPublish(catalog);
    return catalog;
  }

  function isPreviewMode() {
    return new URLSearchParams(location.search).get("onizleme") === "1";
  }

  async function loadApps(options) {
    const includeDrafts = Boolean(options && options.includeDrafts) || isPreviewMode();
    const published = await fetchPublished();
    const draft = includeDrafts ? readDraft() : null;
    const apps = draft || published;
    return {
      apps: includeDrafts ? apps : apps.filter((app) => app.published),
      source: draft ? "draft" : "published",
    };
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
    PREVIEW_KEY,
    SESSION_KEY,
    slugify,
    uniqueId,
    normalizeApp,
    normalizeCatalog,
    readDraft,
    writeDraft,
    clearDraft,
    writePreview,
    readPreview,
    fetchPublished,
    savePublished,
    loadApps,
    findApp,
    downloadJson,
    pageUrl,
    isPreviewMode,
    signIn,
    signUp,
    signOut,
    currentSession,
  };
})(window);
