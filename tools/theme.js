(() => {
  let dark = matchMedia("(prefers-color-scheme:dark)").matches;
  try { dark=JSON.parse(localStorage.getItem("tools.dark"))??dark; } catch {}
  function update() {
    document.documentElement.dataset.theme=dark?"dark":"light";
    document.querySelector('meta[name=theme-color]').content=dark?"#1b1b24":"#fffcf4";
    const btn=document.getElementById("theme");
    if (!btn) return;
    btn.textContent=dark?"☀":"☾";
    btn.title=btn.ariaLabel=I18n.lang==="en" ? (dark?"Light mode":"Dark mode") : (dark?"Açık mod":"Karanlık mod");
    btn.onclick=()=>{
      dark=!dark;
      try { localStorage.setItem("tools.dark",JSON.stringify(dark)); } catch {}
      update();
    };
  }
  update();
  addEventListener("DOMContentLoaded",()=>{update();I18n.onChange(update);});
})();
