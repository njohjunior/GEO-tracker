const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "tracker-state.json");

const ADMIN_USERNAME = process.env.GEO_ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.GEO_ADMIN_PASS || "admin";
const VISITOR_USERNAME = process.env.GEO_VISITOR_USER || "visiteur";
const VISITOR_PASSWORD = process.env.GEO_VISITOR_PASS || "visiteur";
const SESSION_COOKIE = "geo_session";

const sessions = new Map();

app.use(express.json());

function parseCookies(req) {
  const source = req.headers.cookie || "";
  const out = {};
  source.split(";").map((part) => part.trim()).filter(Boolean).forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx > -1) {
      out[decodeURIComponent(pair.slice(0, idx))] = decodeURIComponent(pair.slice(idx + 1));
    }
  });
  return out;
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({}), "utf8");
}

function readState() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeState(state) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
}

function requireAuth(req, res, next) {
  if (!getSession(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

function requireAdmin(req, res, next) {
  const session = getSession(req);
  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (session.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}

function getSession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  return sessions.get(token) || null;
}

function isAuthenticated(req) {
  return Boolean(getSession(req));
}

app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  let role = null;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) role = "admin";
  if (username === VISITOR_USERNAME && password === VISITOR_PASSWORD) role = "visitor";

  if (!role) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, { createdAt: Date.now(), role, username });
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`);
  res.json({ authenticated: true, role });
});

app.post("/api/logout", (req, res) => {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (token) sessions.delete(token);
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ authenticated: false });
});

app.get("/api/session", requireAuth, (req, res) => {
  const session = getSession(req);
  res.json({ authenticated: true, role: session.role, username: session.username });
});

app.get("/api/tracker-data", requireAuth, (_req, res) => {
  res.json({ state: readState(), updatedAt: Date.now() });
});

app.put("/api/tracker-data", requireAdmin, (req, res) => {
  const incoming = req.body && req.body.state;
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    res.status(400).json({ error: "Invalid state payload" });
    return;
  }
  writeState(incoming);
  res.json({ ok: true, updatedAt: Date.now() });
});

app.use(express.static(__dirname));

app.get("/login", (req, res) => {
  if (isAuthenticated(req)) {
    res.redirect("/tracker");
    return;
  }
  res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/tracker", (req, res) => {
  if (!isAuthenticated(req)) {
    res.redirect("/login");
    return;
  }
  res.sendFile(path.join(__dirname, "tracker.html"));
});

app.get("/", (_req, res) => {
  res.redirect("/login");
});

app.get("*", (_req, res) => {
  res.redirect("/login");
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GEO tracker running on http://localhost:${PORT}`);
  });
}

module.exports = app;
