const { authenticate, signSession } = require("../lib/auth");
const { setSessionCookie } = require("../lib/cookies");
const { readJsonBody } = require("../lib/json");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const user = authenticate(body.username, body.password);
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = signSession(user);
    setSessionCookie(res, req, token);
    res.status(200).json({ authenticated: true, role: user.role });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || "Server error" });
  }
};
