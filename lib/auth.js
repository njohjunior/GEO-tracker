const jwt = require("jsonwebtoken");
const { parseCookies, SESSION_COOKIE } = require("./cookies");

const SESSION_TTL = "7d";

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET manquant (variable d'environnement).");
  }
  return secret;
}

function authenticate(username, password) {
  const adminUser = process.env.GEO_ADMIN_USER || "admin";
  const adminPass = process.env.GEO_ADMIN_PASS || "admin";
  const visitorUser = process.env.GEO_VISITOR_USER || "visiteur";
  const visitorPass = process.env.GEO_VISITOR_PASS || "visiteur";

  if (username === adminUser && password === adminPass) {
    return { role: "admin", username };
  }
  if (username === visitorUser && password === visitorPass) {
    return { role: "visitor", username };
  }
  return null;
}

function signSession(user) {
  return jwt.sign(
    { role: user.role, username: user.username },
    getSecret(),
    { expiresIn: SESSION_TTL }
  );
}

function verifySession(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getSecret());
    return {
      role: payload.role === "admin" ? "admin" : "visitor",
      username: payload.username || ""
    };
  } catch (_) {
    return null;
  }
}

function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  return verifySession(cookies[SESSION_COOKIE]);
}

function requireAuth(req, res) {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return session;
}

function requireAdmin(req, res) {
  const session = requireAuth(req, res);
  if (!session) return null;
  if (session.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }
  return session;
}

module.exports = {
  SESSION_COOKIE,
  authenticate,
  signSession,
  verifySession,
  getSessionFromRequest,
  requireAuth,
  requireAdmin
};
