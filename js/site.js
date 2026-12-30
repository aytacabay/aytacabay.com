(function () {
  const { t } = I18n;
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

  function linkQuery() {
    return "&lang=" + I18n.lang + previewQuery();
  }

  function previewQuery() {
    return AytaStore.isPreviewMode() ? "&onizleme=1" : "";
  }

  function iconMarkup(app, extraClass) {
    if (app.icon) {
      return `<img class="app-icon ${extraClass || ""}" data-media="${escapeHtml(app.icon)}" alt="" />`;
    }
    return `<span class="app-icon app-icon-fallback ${extraClass || ""}">${escapeHtml((app.name || "?").slice(0, 1))}</span>`;
  }

  function home() {
    return "index.html?lang=" + I18n.lang + previewQuery();
  }
  const aboutLink = () => `<a class="about-link" href="hakkimda.html?lang=${I18n.lang}">${t("Hakkımda")}</a>
    <a class="about-link tools-link" href="tools/?lang=${I18n.lang}">${t("Araçlar")}</a>
    <a class="about-link fun-link" href="tools/games.html?lang=${I18n.lang}">${t("Eğlence")}</a>`;
  const brand = () => `<a class="brand" aria-label="${t("Uygulamalarım")}" href="${home()}"><img src="favicon.svg" width="46" alt="" />${t("Uygulamalarım")}</a>`;
  const arrow = '<svg width="25" height="22" viewBox="0 0 25 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 11h20m-8-8 8 8-8 8"/></svg>';
  const decoration = `<svg class="art" viewBox="0 0 500 500" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M99 122 67 110m48-9L93 67m49 20-6-34M390 399l20 30m1-49 35 14m-71 15 3 26"/>
    <path fill="#ffda54" d="M405 35q4 35 34 39-30 6-34 40-6-34-34-40 28-6 34-39ZM66 336q5 29 28 33-24 4-28 33-4-30-28-33 25-6 28-33Z"/>
    <path fill="#fff" d="M453 100q3 19 18 21-16 3-18 20-3-17-18-20 15-3 18-21Z"/>
    <path d="M34 298q-22-21 6-40t20 4q-12 15-31-12t25-55M451 294q30-12 21-37t-17-4q-2 17 26 19"/>
  </svg>`;

  function renderMissing(message, retry = false) {
    document.title = t("Uygulamalarım");
    root.innerHTML = `<main class="missing"><span class="lang-slot"></span>${page === "home" ? aboutLink() : ""}
      <img src="favicon.svg" width="76" alt="" />
      <h1>${escapeHtml(message)}</h1>
      <a class="btn" href="${retry ? "" : home()}">${retry ? t("Tekrar dene") : t("Vitrine dön")}</a>
    </main>`;
  }

  function renderShowcase(apps) {
    document.title = t("Uygulamalarım");
    document.body.className = "showcase-body";
    const slides = apps.map((app, index) => {
      const titleClass = app.name.length > 18 ? "small-title" : "";
      return `<section class="slide" aria-label="${index + 1} / ${apps.length}">
        <a class="slide-content" href="${escapeHtml(AytaStore.pageUrl("uygulama.html", app.id) + linkQuery())}">
          <div class="slide-copy">
            <h1 class="${titleClass}"><span>${escapeHtml(app.name)}</span></h1>
            <p>${escapeHtml(app.shortDescription)}</p>
            <span class="btn btn-primary slide-cta">${t("Uygulamayı incele")} ${arrow}</span>
          </div>
          <div class="slide-visual" aria-hidden="true">${decoration}${iconMarkup(app)}</div>
        </a>
      </section>`;
    }).join("");
    const entries = apps.map((app, i) => `<button type="button" data-index="${i}">${iconMarkup(app)}${escapeHtml(app.name)}</button>`).join("");
    root.innerHTML = `<header class="page-bar showcase-nav">${brand()}${aboutLink()}<span class="lang-slot"></span>
      <details class="picker"><summary aria-label="${t("Tümü")}"><svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="6" height="6" rx="1"/><rect x="12" y="2" width="6" height="6" rx="1"/><rect x="2" y="12" width="6" height="6" rx="1"/><rect x="12" y="12" width="6" height="6" rx="1"/></svg><span>${t("Tümü")}</span></summary>
      <div>${entries}</div></details>
    </header>
    <main class="showcase">${slides}</main>
    <nav class="pager" aria-label="${t("Uygulamalar")}" ${apps.length === 1 ? "hidden" : ""}>
      <button aria-label="${t("Önceki uygulama")}" id="prev">${arrow}</button>
      <span aria-live="polite"></span>
      <button aria-label="${t("Sonraki uygulama")}" id="next">${arrow}</button>
    </nav>`;
    bindShowcase(apps);
  }

  let activeIndex = 0;
  let bindings;
  function bindShowcase(apps) {
    bindings = new AbortController();
    const { signal } = bindings;
    const showcase = root.querySelector(".showcase");
    const picker = root.querySelector(".picker");
    const slides = Array.from(showcase.children);
    const buttons = Array.from(picker.querySelectorAll("button"));
    let index = -1;
    const jump = (i) => {
      const next = (i + apps.length) % apps.length;
      showcase.scrollTo({ left: next * showcase.clientWidth });
      picker.open = false;
    };
    function update() {
      const next = Math.max(0, Math.min(slides.length - 1, Math.round(showcase.scrollLeft / showcase.clientWidth)));
      if (index === next) return;
      index = next;
      activeIndex = index;
      root.querySelector(".pager span").textContent = String(index + 1).padStart(2, "0") + " / " + String(apps.length).padStart(2, "0");
      buttons.forEach((button, i) => {
        button.setAttribute("aria-current", String(i === index));
        slides[i].inert = i !== index;
      });
    }
    showcase.onscroll = update;
    buttons.forEach((button, i) => { button.onclick = () => jump(i); });
    root.querySelector("#prev").onclick = () => jump(index - 1);
    root.querySelector("#next").onclick = () => jump(index + 1);
    document.addEventListener("click", (event) => {
      if (!picker.contains(event.target)) picker.open = false;
    }, { signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") picker.open = false;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        jump(index + (event.key === "ArrowRight" ? 1 : -1));
      }
    }, { signal });
    let lastWheel = 0;
    showcase.addEventListener("wheel", (event) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
          slides[index].scrollHeight > slides[index].clientHeight || Math.abs(event.deltaY) < 4) return;
      event.preventDefault();
      if (Date.now() - lastWheel > 320) jump(index + Math.sign(event.deltaY));
      lastWheel = Date.now();
    }, { passive: false });
    showcase.scrollTo({ left: activeIndex * showcase.clientWidth, behavior: "instant" });
    update();
  }

  function renderDetail(app) {
    document.title = `${app.name} · Aytaç Abay`;
    document.body.className = "";
    document.body.setAttribute("data-page", "app");
    const shots = app.screenshots
      .map((src, i) => `<button class="shot" aria-label="${t("Görseli büyüt")} ${i+1}"><img data-media="${escapeHtml(src)}" loading="lazy" alt="${escapeHtml(app.name)} ${t("ekran görüntüsü")} ${i+1}" /></button>`)
      .join("");
    const links = app.links
      .map(
        (link) =>
          `<a class="btn btn-primary" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} ↗︎</a>`
      )
      .join("");
    const about = app.about || app.detailedDescription || "";
    const preview = linkQuery();

    root.innerHTML = `
      <div class="page">
        <header class="page-bar">
          ${brand()}<span class="lang-slot"></span>
          <a class="btn" href="${home()}">${t("← Vitrine dön")}</a>
        </header>
        <main class="page-main">
          <div class="app-hero">
            ${iconMarkup(app)}
            <div>
              <h1>${escapeHtml(app.name)}</h1>
              <nav class="legal-links">
                <a href="${escapeHtml(AytaStore.pageUrl("gizlilik.html", app.id) + preview)}">${t("Gizlilik politikası")}</a>
                <a href="${escapeHtml(AytaStore.pageUrl("kosullar.html", app.id) + preview)}">${t("Kullanım koşulları")}</a>
              </nav>
            </div>
          </div>
          <p class="lead">${escapeHtml(app.shortDescription)}</p>
          <div class="link-row">${links}</div>
          ${shots ? `<div class="gallery">${shots}</div>` : ""}
          ${about ? `<section class="about-block"><h2>${t("Hakkında")}</h2><div class="prose">${nl2p(about)}</div></section>` : ""}
        </main>
      </div>
      <dialog id="lightbox"><form method="dialog"><button class="btn">${t("Kapat ×")}</button></form><img alt="${t("Ekran görüntüsü")}" /></dialog>`;
    const box = root.querySelector("#lightbox");
    root.querySelectorAll(".shot").forEach((button) => {
      button.onclick = () => {
        box.querySelector("img").src = button.querySelector("img").src;
        box.showModal();
      };
    });
  }

  function renderLegal(app, kind) {
    const isPrivacy = kind === "privacy";
    const title = isPrivacy ? t("Gizlilik politikası") : t("Kullanım koşulları");
    const text = isPrivacy ? app.privacyPolicy : app.termsOfUse;
    document.title = `${title} · ${app.name}`;
    document.body.className = "";
    root.innerHTML = `
      <div class="page">
        <header class="page-bar">
          ${brand()}<span class="lang-slot"></span>
          <a class="btn" href="${escapeHtml(AytaStore.pageUrl("uygulama.html", app.id) + linkQuery())}">${t("← Uygulamaya dön")}</a>
        </header>
        <main class="page-main legal-page">
          <p class="eyebrow">${escapeHtml(app.name)}</p>
          <h1>${title}</h1>
          <div class="prose">${text ? nl2p(text) : t("Bu metin henüz eklenmedi.")}</div>
        </main>
      </div>`;
  }

  function render(catalog) {
    try {
      if (!catalog) throw new Error();
      const apps = catalog.map((app) => AytaStore.localized(app));

      if (page === "home") {
        if (!apps.length) renderMissing(t("Uygulamalar yakında burada."), true);
        else renderShowcase(apps);
        return;
      }

      const app = AytaStore.findApp(apps, queryId());
      if (!app) {
        renderMissing(t("Bu uygulama bulunamadı."));
        return;
      }

      if (page === "app") renderDetail(app);
      else if (page === "privacy") renderLegal(app, "privacy");
      else if (page === "terms") renderLegal(app, "terms");
      else renderMissing(t("Sayfa bulunamadı."));
    } catch (error) {
      renderMissing(t("Uygulamalar yüklenemedi."), true);
    }
  }

  function draw(catalog) {
    bindings?.abort();
    render(catalog);
    I18n.mount();
    const preview = AytaStore.isPreviewMode() && window.parent !== window;
    root.querySelectorAll("img[data-media]").forEach((img) => {
      const src = img.dataset.media;
      img.removeAttribute("data-media");
      AytaStore.showMedia(img, src, preview);
    });
  }

  AytaStore.loadApps().catch(() => ({ apps: null })).then(({ apps }) => {
    async function redraw() {
      if (apps && I18n.lang === "en") await AytaStore.loadEnglish(apps);
      draw(apps);
    }
    I18n.onChange(redraw);
    redraw();
  });
})();
