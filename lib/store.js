const { createClient } = require("@supabase/supabase-js");

const ROW_ID = "shared";

function getClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant.");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

async function getTrackerState() {
  const supabase = getClient();
  const { data, error } = await supabase
    .from("tracker_state")
    .select("state")
    .eq("id", ROW_ID)
    .maybeSingle();

  if (error) throw error;
  if (!data || !data.state) return { months: {}, selectedMonth: "" };
  return data.state;
}

async function setTrackerState(state) {
  const supabase = getClient();
  const { error } = await supabase.from("tracker_state").upsert(
    {
      id: ROW_ID,
      state,
      updated_at: new Date().toISOString()
    },
    { onConflict: "id" }
  );
  if (error) throw error;
}

module.exports = { getTrackerState, setTrackerState };
