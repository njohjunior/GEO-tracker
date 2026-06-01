const { requireAuth } = require("../lib/auth");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const session = requireAuth(req, res);
  if (!session) return;

  res.status(200).json({
    authenticated: true,
    role: session.role,
    username: session.username
  });
};
