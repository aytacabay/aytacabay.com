// Run before CSS paints. Keep the existing tools preference across the whole site.
(() => {
  const key = "tools.dark";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  let preference;
  function read() {
    try { preference = JSON.parse(localStorage.getItem(key)); } catch { preference = null; }
    render();
  }
  function render() {
    const dark = typeof preference === "boolean" ? preference : system.matches;
    root.dataset.theme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = dark ? "#1b1b24" : "#fffcf4";
    const button = document.getElementById("theme");
    if (!button) return;
    button.textContent = dark ? "☀" : "☾";
    button.title = root.lang === "en" ? (dark ? "Light mode" : "Dark mode") : (dark ? "Açık mod" : "Karanlık mod");
    button.setAttribute("aria-label", button.title);
    button.onclick = () => {
      preference = !dark;
      try { localStorage.setItem(key, JSON.stringify(preference)); } catch {}
      render();
    };
  }
  window.siteTheme = { render };
  read();
  addEventListener("DOMContentLoaded", render);
  addEventListener("pageshow", event => { if (event.persisted) read(); });
  addEventListener("storage", event => { if (!event.key || event.key === key) read(); });
  system.addEventListener("change", render);
})();
