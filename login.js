const fetchOpts = { credentials: "same-origin" };

async function checkSession() {
  const res = await fetch("/api/session", fetchOpts);
  if (!res.ok) return false;
  const json = await res.json();
  return Boolean(json.authenticated);
}

async function login(username, password) {
  const res = await fetch("/api/login", {
    ...fetchOpts,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  return res.ok;
}

async function bootstrap() {
  if (await checkSession()) {
    window.location.replace("/tracker");
    return;
  }

  const form = document.getElementById("login-form");
  const authError = document.getElementById("auth-error");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    authError.textContent = "";

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const ok = await login(username, password);
    if (!ok) {
      authError.textContent = "Identifiants invalides.";
      return;
    }

    window.location.replace("/tracker");
  });
}

bootstrap();
