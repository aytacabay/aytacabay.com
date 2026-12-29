(function () {
  const { t } = I18n;
  const panel = document.querySelector(".login-page");
  const form = panel.querySelector("form");
  const status = document.getElementById("auth-status");

  async function checkSession() {
    try {
      if (await AytaStore.verifiedSession()) {
        location.replace("admin.html?lang=" + I18n.lang);
        return;
      }
    } catch (error) {
      status.textContent = error.message;
    }
    document.querySelector(".loader").hidden = true;
    panel.hidden = false;
  }

  async function handleAuth() {
    if (!form.reportValidity() || form.inert) return;
    form.inert = true;
    status.textContent = t("Kontrol ediliyor…");
    try {
      const email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      await AytaStore.signIn(email, password);
      form.reset();
      status.textContent = "";
      await checkSession();
    } catch (error) {
      status.textContent = error.message || t("Giriş yapılamadı.");
    } finally {
      form.inert = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    handleAuth();
  });
  I18n.onChange(() => { status.textContent = ""; });
  checkSession();
})();
