const { TRACKER_DATA_KEY } = require("./constants");

let kvClient = null;
try {
  const { Redis } = require("@upstash/redis");
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    kvClient = new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN
    });
  }
} catch (_) {
  kvClient = null;
}

if (!global.__geoFallbackStore) {
  global.__geoFallbackStore = new Map();
}

async function getValue(key) {
  if (kvClient) return kvClient.get(key);
  return global.__geoFallbackStore.get(key) || null;
}

async function setValue(key, value, ttlSeconds) {
  if (kvClient) {
    if (ttlSeconds) {
      await kvClient.set(key, value, { ex: ttlSeconds });
      return;
    }
    await kvClient.set(key, value);
    return;
  }
  global.__geoFallbackStore.set(key, value);
}

async function delValue(key) {
  if (kvClient) {
    await kvClient.del(key);
    return;
  }
  global.__geoFallbackStore.delete(key);
}

async function getTrackerState() {
  const value = await getValue(TRACKER_DATA_KEY);
  return value && typeof value === "object" ? value : {};
}

async function setTrackerState(state) {
  await setValue(TRACKER_DATA_KEY, state);
}

module.exports = {
  getValue,
  setValue,
  delValue,
  getTrackerState,
  setTrackerState
};
