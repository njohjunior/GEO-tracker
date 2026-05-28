module.exports = {
  SESSION_COOKIE: "geo_session",
  SESSION_TTL_SECONDS: 60 * 60 * 24 * 7,
  TRACKER_DATA_KEY: "geo_tracker_shared_state",
  ADMIN_USERNAME: process.env.GEO_ADMIN_USER || "admin",
  ADMIN_PASSWORD: process.env.GEO_ADMIN_PASS || "admin"
};
