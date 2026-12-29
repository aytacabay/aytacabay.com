(function () {
  const panel = document.querySelector(".login-page");
  const form = panel.querySelector("form");
  const status = document.getElementById("auth-status");

  async function checkSession() {
    try {
      if (await AytaStore.verifiedSession()) {
        location.replace("admin.html");
        return;
      }
    } catch (error) {
      status.textContent = error.message;
    }
    document.querySelector(".loader").hidden = true;
    panel.hidden = false;
  }

  async function handleAuth(mode) {
    if (!form.reportValidity() || form.inert) return;
    form.inert = true;
    status.textContent = "Kontrol ediliyor…";
    try {
      const email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      if (mode === "signup") await AytaStore.signUp(email, password);
      else await AytaStore.signIn(email, password);
      status.textContent = "";
      await checkSession();
    } catch (error) {
      status.textContent = error.message || "Giriş yapılamadı.";
    } finally {
      form.inert = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    handleAuth("login");
  });
  document.getElementById("auth-signup-btn").onclick = () => handleAuth("signup");
  checkSession();
})();
