(function (global) {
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
          .filter((link) => link.label && /^https?:\/\//i.test(link.url))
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
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw Object.assign(new Error(data.error_description || data.msg || data.error || "Giriş yapılamadı."), { status: response.status });
    }
    return data;
  }

  async function signIn(email, password) {
    const data = await authRequest("/auth/v1/token?grant_type=password", { email, password });
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      email: (data.user && data.user.email) || email,
    };
    writeSession(session);
    return session;
  }

  async function signUp(email, password) {
    const data = await authRequest("/auth/v1/signup", { email, password });
    if (data.access_token) {
      const session = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        email: (data.user && data.user.email) || email,
      };
      writeSession(session);
      return session;
    }
    throw new Error("Hesap oluşturuldu. E-posta onayından sonra giriş yapın.");
  }

  // The trusted identity comes from Supabase Auth. RLS still controls writes.
  const owners = ["aytac.abay@outlook.com", "aytacabay0@gmail.com"];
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
    if (!response.ok) throw new Error("Oturum doğrulanamadı. Tekrar deneyin.");
    const user = await response.json();
    if (!owners.includes(user.email)) {
      signOut();
      throw new Error("Bu hesabın yönetim yetkisi yok.");
    }
    session.email = user.email;
    writeSession(session);
    return session;
  }

  function verifiedSession() {
    if (!validation) validation = verifySession().finally(() => { validation = null; });
    return validation;
  }

  function signOut() {
    writeSession(null);
  }

  function currentSession() {
    return readSession();
  }

  const catalogPath = "/rest/v1/site_catalog?id=eq.1";
  let revision;
  async function fetchRemoteCatalog(session) {
    const response = await fetch(supabaseUrl() + catalogPath + "&select=apps,updated_at", {
      headers: authHeaders(session), cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("Uygulamalar yüklenemedi.");
    const [row] = await response.json();
    if (!Array.isArray(row?.apps) || (session && !row.updated_at)) {
      throw new Error("Katalog okunamadı.");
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
    if (!revision) throw new Error("Önce kataloğu yükleyin.");
    const session = await verifiedSession();
    if (!session) throw new Error("Oturum kapandı. Yeniden giriş yapın.");
    const catalog = normalizeCatalog(apps);
    const path = catalogPath + "&select=updated_at&updated_at=eq." + encodeURIComponent(revision);
    const response = await fetch(supabaseUrl() + path, {
      method: "PATCH",
      headers: {
        ...authHeaders(session),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ apps: catalog, updated_at: new Date().toISOString() }),
    });
    if (response.status === 413) throw new Error("Katalog sunucu sınırını aştı. Görsel sayısını azaltın.");
    if (!response.ok) throw new Error("Kayıt başarısız. Bağlantıyı ve yazma iznini kontrol edin.");
    const [row] = await response.json();
    if (!row?.updated_at) throw new Error("Katalog değişti veya yazma izni yok. Sayfayı yenileyin.");
    revision = row.updated_at;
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
    SESSION_KEY,
    slugify,
    uniqueId,
    normalizeApp,
    normalizeCatalog,
    verifiedSession,
    fetchRemoteCatalog,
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
