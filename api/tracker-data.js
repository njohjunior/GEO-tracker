const { readJsonBody } = require("./_lib/json");
const { requireAuth } = require("./_lib/session");
const { getTrackerState, setTrackerState } = require("./_lib/store");

module.exports = async function handler(req, res) {
  const ok = await requireAuth(req, res);
  if (!ok) return;

  if (req.method === "GET") {
    const state = await getTrackerState();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ state, updatedAt: Date.now() }));
    return;
  }

  if (req.method === "PUT") {
    try {
      const body = await readJsonBody(req);
      const incoming = body.state;
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Invalid state payload" }));
        return;
      }
      await setTrackerState(incoming);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, updatedAt: Date.now() }));
    } catch (error) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: error.message || "Bad request" }));
    }
    return;
  }

  res.statusCode = 405;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ error: "Method not allowed" }));
};
