const crypto = require("crypto");
const { SESSION_COOKIE, SESSION_TTL_SECONDS } = require("./constants");
const { parseCookies } = require("./cookie");
const { getValue, setValue, delValue } = require("./store");

function createToken() {
  return crypto.randomBytes(24).toString("hex");
}

function sessionKey(token) {
  return `geo_session:${token}`;
}

async function createSession() {
  const token = createToken();
  await setValue(sessionKey(token), { createdAt: Date.now() }, SESSION_TTL_SECONDS);
  return token;
}

async function deleteSession(token) {
  if (!token) return;
  await delValue(sessionKey(token));
}

async function requireAuth(req, res) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Unauthorized" }));
    return false;
  }
  const data = await getValue(sessionKey(token));
  if (!data) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Unauthorized" }));
    return false;
  }
  return true;
}

module.exports = { createSession, deleteSession, requireAuth };
