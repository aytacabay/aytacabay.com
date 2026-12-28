(function () {
  const root = document.getElementById("app");

  function parseRoute() {
    const hash = (location.hash || "#/").replace(/^#/, "");
    const parts = hash.split("/").filter(Boolean);
    if (parts.length === 0) return { name: "home" };
    if (parts[0] === "uygulama" && parts[1] && !parts[2]) {
      return { name: "detail", id: decodeURIComponent(parts[1]) };
    }
    if (parts[0] === "uygulama" && parts[1] && parts[2] === "gizlilik") {
      return { name: "privacy", id: decodeURIComponent(parts[1]) };
    }
    if (parts[0] === "uygulama" && parts[1] && parts[2] === "kosullar") {
      return { name: "terms", id: decodeURIComponent(parts[1]) };
    }
    return { name: "missing" };
  }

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

  function renderEmpty() {
    document.title = "Aytaç Abay";
    document.body.className = "";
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
          <p><a href="#/">Ana sayfa</a></p>
        </div>
      </main>`;
  }

  function bindShowcase() {
    const showcase = root.querySelector(".showcase");
    if (!showcase) return;

    const slides = Array.from(showcase.querySelectorAll(".slide"));
    const dots = Array.from(root.querySelectorAll(".pager button"));

    function currentIndex() {
      return Math.round(showcase.scrollLeft / showcase.clientWidth);
    }

    function updatePager() {
      const index = currentIndex();
      dots.forEach((dot, i) => {
        dot.setAttribute("aria-current", i === index ? "true" : "false");
      });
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

    window.addEventListener("keydown", onKey);
    function onKey(event) {
      if (parseRoute().name !== "home") {
        window.removeEventListener("keydown", onKey);
        return;
      }
      if (event.key === "ArrowRight") {
        showcase.scrollBy({ left: showcase.clientWidth, behavior: "smooth" });
      }
      if (event.key === "ArrowLeft") {
        showcase.scrollBy({ left: -showcase.clientWidth, behavior: "smooth" });
      }
    }

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        showcase.scrollTo({ left: i * showcase.clientWidth, behavior: "smooth" });
      });
    });

    slides.forEach((slide) => {
      slide.addEventListener("click", (event) => {
        if (event.target.closest("a")) return;
        location.hash = slide.getAttribute("href");
      });
    });

    updatePager();
  }

  function renderShowcase(apps) {
    document.title = "Aytaç Abay";
    document.body.className = "showcase-body";
    const slides = apps
      .map((app, index) => {
        const shot = app.screenshots[0];
        const visual = shot
          ? `<img src="${escapeHtml(shot)}" alt="${escapeHtml(app.name)} ekran görüntüsü" />`
          : `<div class="phone-fallback">${escapeHtml(app.name)}</div>`;
        return `
          <a class="slide" href="#/uygulama/${encodeURIComponent(app.id)}">
            <div class="slide-copy">
              <p class="slide-index">${String(index + 1).padStart(2, "0")} / ${String(apps.length).padStart(2, "0")}</p>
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
        <a class="brand-mini" href="#/">Aytaç Abay</a>
        <div class="pager">${dots}</div>
      </div>
      <div class="showcase">${slides}</div>`;
    bindShowcase();
  }

  function renderDetail(app) {
    document.title = `${app.name} · Aytaç Abay`;
    document.body.className = "";
    const shots = app.screenshots
      .map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(app.name)} ekran görüntüsü" />`)
      .join("");
    const links = app.links
      .map(
        (link) =>
          `<a class="btn btn-primary" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`
      )
      .join("");

    root.innerHTML = `
      <div class="page">
        <header class="page-bar">
          <a href="#/">Aytaç Abay</a>
          <a href="#/">Vitrine dön</a>
        </header>
        <main class="page-main">
          <h1>${escapeHtml(app.name)}</h1>
          <p class="lead">${escapeHtml(app.shortDescription)}</p>
          <div class="link-row">${links}</div>
          ${shots ? `<div class="gallery">${shots}</div>` : ""}
          <div class="prose">${nl2p(app.detailedDescription)}</div>
          <nav class="legal-links">
            <a href="#/uygulama/${encodeURIComponent(app.id)}/gizlilik">Gizlilik politikası</a>
            <a href="#/uygulama/${encodeURIComponent(app.id)}/kosullar">Kullanım koşulları</a>
          </nav>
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
          <a href="#/">Aytaç Abay</a>
          <a href="#/uygulama/${encodeURIComponent(app.id)}">${escapeHtml(app.name)}</a>
        </header>
        <main class="page-main">
          <p class="eyebrow">${escapeHtml(app.name)}</p>
          <h1>${title}</h1>
          <div class="prose">${text ? nl2p(text) : "Bu metin henüz eklenmedi."}</div>
        </main>
      </div>`;
  }

  async function render() {
    try {
      const { apps } = await AytaStore.loadApps();
      const route = parseRoute();

      if (route.name === "home") {
        if (!apps.length) renderEmpty();
        else renderShowcase(apps);
        return;
      }

      if (route.name === "detail" || route.name === "privacy" || route.name === "terms") {
        const app = AytaStore.findApp(apps, route.id);
        if (!app) {
          renderMissing("Bu uygulama bulunamadı.");
          return;
        }
        if (route.name === "detail") renderDetail(app);
        else renderLegal(app, route.name);
        return;
      }

      renderMissing("Sayfa bulunamadı.");
    } catch (error) {
      renderEmpty();
    }
  }

  window.addEventListener("hashchange", render);
  render();
})();
