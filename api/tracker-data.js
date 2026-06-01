const { requireAuth, requireAdmin } = require("../lib/auth");
const { readJsonBody } = require("../lib/json");
const { getTrackerState, setTrackerState } = require("../lib/store");

module.exports = async function handler(req, res) {
  try {
    if (req.method === "GET") {
      if (!requireAuth(req, res)) return;
      const state = await getTrackerState();
      res.status(200).json({ state, updatedAt: Date.now() });
      return;
    }

    if (req.method === "PUT") {
      if (!requireAdmin(req, res)) return;
      const body = await readJsonBody(req);
      const incoming = body.state;
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
        res.status(400).json({ error: "Invalid state payload" });
        return;
      }
      await setTrackerState(incoming);
      res.status(200).json({ ok: true, updatedAt: Date.now() });
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || "Server error" });
  }
};
