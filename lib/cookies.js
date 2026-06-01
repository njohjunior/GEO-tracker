const SESSION_COOKIE = "geo_session";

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

function isSecureRequest(req) {
  return req.headers["x-forwarded-proto"] === "https";
}

function setSessionCookie(res, req, token) {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`
  );
}

function clearSessionCookie(res, req) {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
}

module.exports = { SESSION_COOKIE, parseCookies, setSessionCookie, clearSessionCookie };
