(function () {
  const el = (id) => document.getElementById(id);
  const links = document.querySelectorAll(".brand, .slide-cta");
  let profile;

  function render() {
    const lang = I18n.lang;
    document.querySelector(".fun-link").href = "tools/games.html?lang=" + lang;
    el("tools-link").href = "tools/?lang=" + lang;
    for (const link of links) link.href = "index.html?lang=" + lang;
    if (!profile) return;
    const location = profile["location_" + lang];
    const bio = profile["bio_" + lang];
    document.title = I18n.t("Hakkımda") + " · " + profile.display_name;
    document.querySelector('meta[name="description"]').content = bio.split("\n")[0];
    el("profile-name").textContent = profile.display_name;
    el("profile-title").textContent = profile["title_" + lang];
    el("profile-location").textContent = location;
    el("profile-place").hidden = !location;
    el("profile-bio").textContent = bio;
    el("profile").hidden = false;
  }

  I18n.onChange(render);
  render();
  AytaStore.fetchProfile().then((data) => {
    profile = data;
    render();
  }).catch(() => {
    el("profile-error").hidden = false;
  }).finally(() => {
    el("profile-loading").hidden = true;
  });
})();
