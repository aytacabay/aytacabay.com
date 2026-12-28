(function () {
  const root = document.getElementById("app");
  const page = document.body.getAttribute("data-page") || "home";

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nl2p(value) {
    return escapeHtml(value).replace(/\n/g, "<br />");
  }

  function queryId() {
    return new URLSearchParams(location.search).get("id") || "";
  }

  function previewQuery() {
    return AytaStore.isPreviewMode() ? "&onizleme=1" : "";
  }

  function iconMarkup(app, extraClass) {
    if (app.icon) {
      return `<img class="app-icon ${extraClass || ""}" src="${escapeHtml(app.icon)}" alt="" />`;
    }
    return `<span class="app-icon app-icon-fallback ${extraClass || ""}">${escapeHtml((app.name || "?").slice(0, 1))}</span>`;
  }

  function renderEmpty() {
    document.title = "Aytaç Abay";
    document.body.className = "";
    document.body.setAttribute("data-page", "home");
    root.innerHTML = `<main class="empty-home"><h1>Aytaç Abay</h1></main>`;
  }

  function renderMissing(message) {
    document.title = "Aytaç Abay";
    document.body.className = "";
    root.innerHTML = `
      <main class="missing">
        <div>
          <h1>Aytaç Abay</h1>
          <p>${escapeHtml(message)}</p>
          <p><a href="index.html">Ana sayfa</a></p>
        </div>
      </main>`;
  }

  function bindShowcase() {
    const showcase = root.querySelector(".showcase");
    const bar = root.querySelector(".showcase-progress span");
    if (!showcase) return;

    const dots = Array.from(root.querySelectorAll(".pager button"));

    function currentIndex() {
      return Math.round(showcase.scrollLeft / showcase.clientWidth);
    }

    function updatePager() {
      const index = currentIndex();
      const max = Math.max(showcase.scrollWidth - showcase.clientWidth, 1);
      dots.forEach((dot, i) => {
        dot.setAttribute("aria-current", i === index ? "true" : "false");
      });
      if (bar) bar.style.width = `${(showcase.scrollLeft / max) * 100}%`;
    }

    showcase.addEventListener(
      "wheel",
      (event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
        event.preventDefault();
        showcase.scrollLeft += event.deltaY;
      },
      { passive: false }
    );

    showcase.addEventListener("scroll", updatePager, { passive: true });

    window.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        showcase.scrollBy({ left: showcase.clientWidth, behavior: "smooth" });
      }
      if (event.key === "ArrowLeft") {
        showcase.scrollBy({ left: -showcase.clientWidth, behavior: "smooth" });
      }
    });

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        showcase.scrollTo({ left: i * showcase.clientWidth, behavior: "smooth" });
      });
    });

    updatePager();
  }

  function renderShowcase(apps) {
    document.title = "Aytaç Abay";
    document.body.className = "showcase-body";
    document.body.setAttribute("data-page", "home");
    const slides = apps
      .map((app, index) => {
        const shot = app.screenshots[0];
        const visual = shot
          ? `<img src="${escapeHtml(shot)}" alt="${escapeHtml(app.name)} ekran görüntüsü" />`
          : `<div class="phone-fallback">${escapeHtml(app.name)}</div>`;
        return `
          <a class="slide" href="${escapeHtml(AytaStore.pageUrl("uygulama.html", app.id) + previewQuery())}">
            <div class="slide-copy">
              <p class="slide-kicker">${iconMarkup(app)} <span>${String(index + 1).padStart(2, "0")} / ${String(apps.length).padStart(2, "0")}</span></p>
              <h2>${escapeHtml(app.name)}</h2>
              <p>${escapeHtml(app.shortDescription)}</p>
              <span class="slide-cta">Uygulamayı aç</span>
            </div>
            <div class="slide-visual">
              <div class="phone-frame">${visual}</div>
            </div>
          </a>`;
      })
      .join("");

    const dots = apps
      .map(
        (app, index) =>
          `<button type="button" aria-label="${escapeHtml(app.name)}" ${index === 0 ? 'aria-current="true"' : ""}></button>`
      )
      .join("");

    root.innerHTML = `
      <div class="showcase-chrome">
        <a class="brand-mini" href="index.html">Aytaç Abay</a>
        <div class="pager">${dots}</div>
      </div>
      <div class="showcase">${slides}</div>
      <div class="showcase-progress"><span></span></div>`;
    bindShowcase();
  }

  function renderDetail(app) {
    document.title = `${app.name} · Aytaç Abay`;
    document.body.className = "";
    document.body.setAttribute("data-page", "app");
    const shots = app.screenshots
      .map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(app.name)} ekran görüntüsü" />`)
      .join("");
    const links = app.links
      .map(
        (link) =>
          `<a class="btn btn-primary" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`
      )
      .join("");
    const about = app.about || app.detailedDescription || "";
    const preview = previewQuery();

    root.innerHTML = `
      <div class="page">
        <header class="page-bar">
          <a href="index.html${AytaStore.isPreviewMode() ? "?onizleme=1" : ""}">Aytaç Abay</a>
          <a href="index.html${AytaStore.isPreviewMode() ? "?onizleme=1" : ""}">Vitrine dön</a>
        </header>
        <main class="page-main">
          <div class="app-hero">
            ${iconMarkup(app)}
            <div>
              <h1>${escapeHtml(app.name)}</h1>
              <nav class="legal-links">
                <a href="${escapeHtml(AytaStore.pageUrl("gizlilik.html", app.id) + preview)}">Gizlilik politikası</a>
                <a href="${escapeHtml(AytaStore.pageUrl("kosullar.html", app.id) + preview)}">Kullanım koşulları</a>
              </nav>
            </div>
          </div>
          <p class="lead">${escapeHtml(app.shortDescription)}</p>
          <div class="link-row">${links}</div>
          ${shots ? `<div class="gallery">${shots}</div>` : ""}
          ${about ? `<section class="about-block"><h2>Hakkında</h2><div class="prose">${nl2p(about)}</div></section>` : ""}
        </main>
      </div>`;
  }

  function renderLegal(app, kind) {
    const isPrivacy = kind === "privacy";
    const title = isPrivacy ? "Gizlilik politikası" : "Kullanım koşulları";
    const text = isPrivacy ? app.privacyPolicy : app.termsOfUse;
    document.title = `${title} · ${app.name}`;
    document.body.className = "";
    root.innerHTML = `
      <div class="page">
        <header class="page-bar">
          <a href="index.html">Aytaç Abay</a>
          <a href="${escapeHtml(AytaStore.pageUrl("uygulama.html", app.id) + previewQuery())}">${escapeHtml(app.name)}</a>
        </header>
        <main class="page-main legal-page">
          <p class="eyebrow">${escapeHtml(app.name)}</p>
          <h1>${title}</h1>
          <div class="prose">${text ? nl2p(text) : "Bu metin henüz eklenmedi."}</div>
        </main>
      </div>`;
  }

  async function resolveApps() {
    const loaded = await AytaStore.loadApps({ includeDrafts: AytaStore.isPreviewMode() });
    const preview = AytaStore.isPreviewMode() ? AytaStore.readPreview() : null;
    if (page !== "home" && preview && preview.name && preview.id === queryId()) {
      const others = loaded.apps.filter((app) => app.id !== preview.id);
      return [preview].concat(others);
    }
    return loaded.apps;
  }

  async function render() {
    try {
      const apps = await resolveApps();

      if (page === "home") {
        if (!apps.length) renderEmpty();
        else renderShowcase(apps);
        return;
      }

      const app = AytaStore.findApp(apps, queryId());
      if (!app) {
        renderMissing("Bu uygulama bulunamadı.");
        return;
      }

      if (page === "app") renderDetail(app);
      else if (page === "privacy") renderLegal(app, "privacy");
      else if (page === "terms") renderLegal(app, "terms");
      else renderMissing("Sayfa bulunamadı.");
    } catch (error) {
      if (page === "home") renderEmpty();
      else renderMissing("Uygulama verisi okunamadı.");
    }
  }

  render();
})();
