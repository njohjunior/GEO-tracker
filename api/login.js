const { ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_TTL_SECONDS } = require("./_lib/constants");
const { readJsonBody } = require("./_lib/json");
const { setSessionCookie } = require("./_lib/cookie");
const { createSession } = require("./_lib/session");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const ok = body.username === ADMIN_USERNAME && body.password === ADMIN_PASSWORD;
    if (!ok) {
      res.statusCode = 401;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Invalid credentials" }));
      return;
    }

    const token = await createSession();
    setSessionCookie(res, token, SESSION_TTL_SECONDS);

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ authenticated: true }));
  } catch (error) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: error.message || "Bad request" }));
  }
};
