const { SESSION_COOKIE } = require("./_lib/constants");
const { clearSessionCookie, parseCookies } = require("./_lib/cookie");
const { deleteSession } = require("./_lib/session");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  const cookies = parseCookies(req);
  await deleteSession(cookies[SESSION_COOKIE]);
  clearSessionCookie(res);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ authenticated: false }));
};
