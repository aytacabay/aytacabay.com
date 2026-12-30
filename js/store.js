(function (global) {
  const { t } = I18n;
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

  function normalizeShots(raw) {
    return Array.isArray(raw) ? raw.map((src) => String(src || "").trim()).filter(Boolean) : [];
  }

  function normalizeEnglish(raw) {
    const keys = ["name", "shortDescription", "about", "privacyPolicy", "termsOfUse", "icon"];
    return {
      ...Object.fromEntries(keys.map((key) => [key, String(raw[key] || "").trim()])),
      screenshots: normalizeShots(raw.screenshots),
    };
  }

  // Only the two previously published listings need initial translations.
  // A saved English record, including deliberately empty fields, takes precedence.
  let initialEnglish;
  async function loadEnglish(apps) {
    const pending = apps.filter((app) => !app.en && ["cleatin", "foxy-clash"].includes(app.id));
    if (!pending.length) return;
    try {
      initialEnglish ||= fetch("data/en.json?v=4", { signal: AbortSignal.timeout(6000) })
        .then((response) => {
          if (!response.ok) throw new Error();
          return response.json();
        });
      const entries = await initialEnglish;
      for (const app of pending) {
        if (entries[app.id]) app.en = normalizeEnglish(entries[app.id]);
      }
    } catch {
      initialEnglish = null;
    }
  }

  function localized(app, language = I18n.lang) {
    if (language !== "en") return app;
    // Text and the app icon can inherit the original. Never mix screenshot languages.
    const { screenshots, ...fields } = normalizeEnglish(app.en || {});
    const overrides = Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
    return {
      ...app, ...overrides, screenshots,
      links: app.links.map((link) => ({ ...link, label: link.labelEn || link.label })),
    };
  }

  function normalizeApp(raw, apps, currentId) {
    const name = String(raw.name || "").trim();
    const links = Array.isArray(raw.links)
      ? raw.links
          .map((link) => ({
            label: String(link.label || "").trim(),
            labelEn: String(link.labelEn || "").trim(),
            url: String(link.url || "").trim(),
          }))
          .filter((link) => link.label && /^https?:\/\//i.test(link.url))
      : [];
    const screenshots = normalizeShots(raw.screenshots);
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
      en: raw.en ? normalizeEnglish(raw.en) : undefined,
      published: raw.published === true,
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
      ...(session?.access_token ? { Authorization: "Bearer " + session.access_token } : {}),
    };
    return headers;
  }

  async function authRequest(path, body) {
    const response = await fetch(supabaseUrl() + path, {
      method: "POST",
      headers: {
        apikey: supabaseKey(),
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw Object.assign(new Error(response.status === 429 ? t("Lütfen biraz sonra tekrar deneyin.") : t("Giriş yapılamadı.")), { status: response.status });
    }
    return data;
  }

  async function credentials(login, password) {
    return login.includes("@")
      ? authRequest("/auth/v1/token?grant_type=password", { email: login, password })
      : authRequest("/functions/v1/site-login", { username: login, password });
  }

  async function signIn(login, password) {
    const data = await credentials(login, password);
    if (!data.access_token) throw new Error(t("Giriş yapılamadı."));
    writeSession({ access_token: data.access_token, refresh_token: data.refresh_token });
  }

  async function changePassword(current, password) {
    const session = await verifiedSession();
    if (!session) throw new Error(t("Yeniden giriş yapın."));
    if (password === current || password.length < 12 || new TextEncoder().encode(password).length > 72) {
      throw new Error(t("Farklı bir şifre seçin. En az 12 karakter, en çok 72 bayt kullanın."));
    }
    await signIn(session.email, current);
    const fresh = await verifiedSession();
    if (!fresh) throw new Error(t("Yeniden giriş yapın."));
    const response = await fetch(supabaseUrl() + "/auth/v1/user", {
      method: "PUT", headers: { ...authHeaders(fresh), "Content-Type": "application/json" },
      body: JSON.stringify({ password, current_password: current }), signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(t("Şifre değiştirilemedi. Mevcut şifreyi ve yeni şifreyi kontrol edin."));
  }

  let validation;
  async function verifySession() {
    const session = readSession();
    if (!session?.access_token) return null;
    const getUser = () => fetch(supabaseUrl() + "/auth/v1/user", {
      headers: authHeaders(session), cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    let response = await getUser();
    if ((response.status === 401 || response.status === 403) && session.refresh_token) {
      try {
        const data = await authRequest("/auth/v1/token?grant_type=refresh_token", {
          refresh_token: session.refresh_token,
        });
        session.access_token = data.access_token;
        session.refresh_token = data.refresh_token || session.refresh_token;
        writeSession(session);
        response = await getUser();
      } catch (error) {
        if (![400, 401, 403].includes(error.status)) throw error;
      }
    }
    if ([401, 403].includes(response.status)) return signOut();
    if (!response.ok) throw new Error(t("Oturum doğrulanamadı. Tekrar deneyin."));
    const user = await response.json();
    const permission = await fetch(supabaseUrl() + "/rest/v1/site_admins?select=user_id,username", {
      headers: authHeaders(session), cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!permission.ok) throw new Error(t("Yönetici yetkisi kontrol edilemedi."));
    const [owner] = await permission.json();
    if (!user.id || owner?.user_id !== user.id) {
      signOut();
      throw new Error(t("Bu hesabın yönetim yetkisi yok."));
    }
    session.email = user.email;
    session.username = owner.username;
    writeSession(session);
    return session;
  }

  function verifiedSession() {
    if (!validation) validation = verifySession().finally(() => { validation = null; });
    return validation;
  }

  function signOut() {
    const session = readSession();
    writeSession(null);
    if (session?.access_token) {
      fetch(supabaseUrl() + "/auth/v1/logout?scope=local", {
        method: "POST", headers: authHeaders(session), keepalive: true,
      }).catch(() => {});
    }
  }

  function currentSession() {
    return readSession();
  }

  // Catalog records contain only relative Storage keys. Never attach credentials
  // to a URL supplied by an imported record.
  const mediaKey = /^media\/[a-f0-9-]{36}\.(png|jpg|webp)$/;
  const mediaCache = new Map();
  const imageRequests = new WeakMap();
  const bucketPath = "/storage/v1/object/";
  const uploads = new Map();

  function storedMedia(src, admin) {
    if (!mediaKey.test(src)) throw new Error(t("Görsel alınamadı."));
    const key = (admin ? "owner:" : "visitor:") + src;
    if (!mediaCache.has(key)) {
      const session = admin ? readSession() : null;
      const path = bucketPath + "authenticated/site-media/" + src.slice(6);
      const pending = fetch(supabaseUrl() + path, {
        headers: authHeaders(session), cache: "no-store", signal: AbortSignal.timeout(25000),
      }).then(async (response) => {
        if (!response.ok) throw new Error(t("Görsel alınamadı."));
        const blob = await response.blob();
        return { blob, url: URL.createObjectURL(blob) };
      }).catch((error) => {
        mediaCache.delete(key);
        throw error;
      });
      mediaCache.set(key, pending);
    }
    return mediaCache.get(key);
  }

  async function editorImage(src) {
    if (/^data:image\/(png|jpeg|webp);base64,/i.test(src)) return (await fetch(src)).blob();
    return (await storedMedia(src, true)).blob;
  }

  async function showMedia(image, src, admin = false) {
    const request = {};
    imageRequests.set(image, request);
    image.removeAttribute("src");
    if (!src) return;
    if (!mediaKey.test(src)) {
      if (/^(?:data:image\/(?:png|jpeg|webp);base64,|https:\/\/|\/?assets\/)/i.test(src)) image.src = src;
      return;
    }
    try {
      const { url } = await storedMedia(src, admin);
      if (imageRequests.get(image) === request) image.src = url;
    } catch {
      if (imageRequests.get(image) === request) image.alt = t("Görsel alınamadı");
    }
  }

  async function storeImages(catalog, session) {
    const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    async function upload(src) {
      if (!src || mediaKey.test(src) || /^(https:\/\/|\/?assets\/)/i.test(src)) return src;
      if (!/^data:image\/(png|jpeg|webp);base64,/i.test(src)) {
        throw new Error(t("Geçersiz görsel. PNG, JPG veya WebP seçin."));
      }
      if (uploads.has(src)) return uploads.get(src);
      const blob = await (await fetch(src)).blob();
      if (blob.size > 5242880) throw new Error(t("Görsel 5 MB üzerinde. Önce küçültün."));
      const name = crypto.randomUUID() + "." + extensions[blob.type];
      const result = await fetch(supabaseUrl() + bucketPath + "site-media/" + name, {
        method: "POST", headers: { ...authHeaders(session), "Content-Type": blob.type },
        body: blob, signal: AbortSignal.timeout(45000),
      });
      if (!result.ok) throw new Error(t("Görsel yüklenemedi. Katalog değiştirilmedi."));
      uploads.set(src, "media/" + name);
      return "media/" + name;
    }
    for (const app of catalog) {
      for (const media of [app, app.en]) {
        if (!media) continue;
        media.icon = await upload(media.icon);
        for (let i = 0; i < media.screenshots.length; i++) {
          media.screenshots[i] = await upload(media.screenshots[i]);
        }
      }
    }
  }

  const profilePath = "/rest/v1/site_profile?id=eq.1";
  async function fetchProfile() {
    const result = await fetch(supabaseUrl() + profilePath, {
      headers: authHeaders(null), cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!result.ok) throw new Error(t("Profil yüklenemedi."));
    const [profile] = await result.json();
    if (!profile?.revision) throw new Error(t("Profil yüklenemedi."));
    return profile;
  }

  async function saveProfile(fields, previousRevision) {
    const session = await verifiedSession();
    if (!session) throw new Error(t("Oturum kapandı. Yeniden giriş yapın."));
    const result = await fetch(supabaseUrl() + profilePath + "&revision=eq." + encodeURIComponent(previousRevision), {
      method: "PATCH",
      headers: { ...authHeaders(session), "Content-Type": "application/json", Prefer: "return=representation" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ ...fields, revision: crypto.randomUUID() }),
    });
    if (!result.ok) throw new Error(t("Kayıt başarısız. Bağlantıyı ve yazma iznini kontrol edin."));
    const [saved] = await result.json();
    if (!saved) throw new Error(t("Profil değişti veya yazma iznin yok. Metnini kopyalayıp düzenleyiciyi yeniden aç."));
    return saved;
  }

  const toolsPath = "/rest/v1/site_tools?id=eq.1";
  async function fetchToolSettings(timeout = 12000) {
    const result = await fetch(supabaseUrl() + toolsPath, {
      headers: authHeaders(null), cache: "no-store", signal: AbortSignal.timeout(timeout),
    });
    if (!result.ok) throw new Error(t("Araçlar yüklenemedi."));
    const [row] = await result.json();
    if (!row?.revision || !Array.isArray(row.settings)) throw new Error(t("Araçlar yüklenemedi."));
    return row;
  }

  async function saveToolSettings(settings, revision) {
    const session = await verifiedSession();
    if (!session) throw new Error(t("Oturum kapandı. Yeniden giriş yapın."));
    const result = await fetch(supabaseUrl() + toolsPath + "&revision=eq." + encodeURIComponent(revision), {
      method: "PATCH",
      headers: { ...authHeaders(session), "Content-Type": "application/json", Prefer: "return=representation" },
      signal: AbortSignal.timeout(20000), body: JSON.stringify({ settings, revision: crypto.randomUUID() }),
    });
    if (!result.ok) throw new Error(t("Kayıt başarısız. Bağlantıyı ve yazma iznini kontrol edin."));
    const [saved] = await result.json();
    if (!saved) throw new Error(t("Liste değişti. Düzenleyiciyi yeniden aç."));
    return saved;
  }

  const catalogPath = "/rest/v1/site_catalog?id=eq.1";
  const editorPath = "/rest/v1/site_editor?id=eq.1";
  let revision;
  async function fetchRemoteCatalog(session) {
    const response = await fetch(supabaseUrl() + (session ? editorPath : catalogPath) + "&select=apps,updated_at", {
      headers: authHeaders(session), cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(t("Uygulamalar yüklenemedi."));
    const [row] = await response.json();
    if (!Array.isArray(row?.apps) || (session && !row.updated_at)) {
      throw new Error(t("Katalog okunamadı."));
    }
    if (session) revision = row.updated_at;
    return normalizeCatalog(row.apps);
  }

  async function fetchPublished() {
    try {
      return await fetchRemoteCatalog();
    } catch (error) {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw error;
      const backup = normalizeCatalog(await response.json());
      if (!backup.length) throw error;
      return backup;
    }
  }

  async function savePublished(apps) {
    if (!revision) throw new Error(t("Önce kataloğu yükleyin."));
    const session = await verifiedSession();
    if (!session) throw new Error(t("Oturum kapandı. Yeniden giriş yapın."));
    const catalog = normalizeCatalog(apps);
    await storeImages(catalog, session);
    const path = editorPath + "&select=updated_at&updated_at=eq." + encodeURIComponent(revision);
    const response = await fetch(supabaseUrl() + path, {
      method: "PATCH",
      headers: {
        ...authHeaders(session),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ apps: catalog }),
    });
    if (response.status === 413) throw new Error(t("Katalog sunucu sınırını aştı. Görsel sayısını azaltın."));
    if (!response.ok) throw new Error(t("Kayıt başarısız. Bağlantıyı ve yazma iznini kontrol edin."));
    const [row] = await response.json();
    if (!row?.updated_at) throw new Error(t("Katalog değişti veya yazma izni yok. Sayfayı yenileyin."));
    revision = row.updated_at;
    uploads.clear();
    return catalog;
  }

  function isPreviewMode() {
    return new URLSearchParams(location.search).get("onizleme") === "1";
  }

  async function loadApps() {
    if (isPreviewMode() && window.parent !== window && window.parent.AytaPreview) {
      return { apps: window.parent.AytaPreview, source: "preview" };
    }
    const apps = await fetchPublished();
    return { apps: apps.filter((app) => app.published), source: "published" };
  }

  function findApp(apps, id) {
    return apps.find((app) => app.id === id) || null;
  }

  global.AytaStore = {
    SESSION_KEY,
    slugify,
    uniqueId,
    normalizeApp,
    localized,
    loadEnglish,
    normalizeCatalog,
    verifiedSession,
    fetchRemoteCatalog,
    fetchPublished,
    fetchProfile,
    saveProfile,
    fetchToolSettings,
    saveToolSettings,
    savePublished,
    loadApps,
    findApp,
    pageUrl,
    isPreviewMode,
    signIn,
    changePassword,
    showMedia,
    editorImage,
    signOut,
    currentSession,
  };
})(window);
