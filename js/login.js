(function () {
  const RETURN_PARAM = "return";

  function safeReturnPath() {
    const value = new URLSearchParams(location.search).get(RETURN_PARAM) || "admin.html";
    if (!/^[\w./?&=%-]+$/.test(value) || value.includes("..")) return "admin.html";
    return value;
  }

  function redirectAfterLogin() {
    location.replace(safeReturnPath());
  }

  async function handleAuth(mode) {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const authStatus = document.getElementById("auth-status");
    if (!email || !password) {
      authStatus.textContent = "E-posta ve şifre gerekli.";
      return;
    }
    try {
      if (mode === "signup") await AytaStore.signUp(email, password);
      else await AytaStore.signIn(email, password);
      authStatus.textContent = "";
      redirectAfterLogin();
    } catch (error) {
      authStatus.textContent = error.message || "Giriş yapılamadı.";
    }
  }

  document.getElementById("auth-login-btn").addEventListener("click", () => handleAuth("login"));
  document.getElementById("auth-signup-btn").addEventListener("click", () => handleAuth("signup"));
  document.getElementById("auth-password").addEventListener("keydown", (event) => {
    if (event.key === "Enter") handleAuth("login");
  });

  if (AytaStore.currentSession()) {
    redirectAfterLogin();
  }
})();