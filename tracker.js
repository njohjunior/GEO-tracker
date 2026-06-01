const platforms = [
  { name: "ChatGPT", sub: "GPT-4o", color: "#4ade80" },
  { name: "Claude", sub: "Anthropic", color: "#a78bfa" },
  { name: "Gemini", sub: "Google", color: "#60a5fa" },
  { name: "AI Overview", sub: "Google Search", color: "#fbbf24" },
  { name: "Grok", sub: "xAI / X", color: "#f87171" },
  { name: "Perplexity", sub: "AI Search", color: "#e0d4b0" }
];

const queries = [
  { id: 1, q: "Synergie Barber", cat: "brand" },
  { id: 2, q: "Synergie Barber Paris avis", cat: "brand" },
  { id: 3, q: "meilleur barbier Paris 2eme", cat: "local" },
  { id: 4, q: "barbier haut de gamme Paris", cat: "local" },
  { id: 5, q: "barbier Paris 75002 recommandation", cat: "local" },
  { id: 6, q: "coupe homme degrade Paris", cat: "local" },
  { id: 7, q: "rasage traditionnel a l'ancienne Paris", cat: "local" },
  { id: 8, q: "degrade americain homme", cat: "info" },
  { id: 9, q: "skin fade degrade a blanc homme", cat: "info" },
  { id: 10, q: "coupe homme visage ovale 2026", cat: "info" },
  { id: 11, q: "taper fade vs degrade americain", cat: "info" },
  { id: 12, q: "coupe homme calvitie grand front", cat: "info" },
  { id: 13, q: "prix coupe homme barbier Paris", cat: "meta" },
  { id: 14, q: "prendre rendez-vous barbier Paris centre", cat: "meta" },
  { id: 15, q: "barbier premium Paris avis clients", cat: "meta" }
];

const cats = { brand: "Marque", local: "Local", info: "Informationnel", meta: "Transactionnel" };
const catOrder = ["brand", "local", "info", "meta"];
const results = ["untested", "cite", "nocite", "wrong"];
const rlabel = { untested: "Non teste", cite: "Cite", nocite: "Non cite", wrong: "Incorrect" };

let cur = 0;
let data = { months: {}, selectedMonth: "" };
let saveTimer = null;
let userRole = "visitor";
let isAdmin = false;

function keyFor(qid, pi) {
  return `q${qid}_p${pi}`;
}

function currentMonthValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function monthLabel(monthKey) {
  const [year, month] = monthKey.split("-");
  const names = ["Janvier", "Fevrier", "Mars", "Avril", "Mai", "Juin", "Juillet", "Aout", "Septembre", "Octobre", "Novembre", "Decembre"];
  return `${names[Number(month) - 1]} ${year}`;
}

function monthFromParts(year, monthNumber) {
  return `${year}-${String(monthNumber).padStart(2, "0")}`;
}

function monthOptions() {
  return [
    { value: "01", label: "Janvier" },
    { value: "02", label: "Fevrier" },
    { value: "03", label: "Mars" },
    { value: "04", label: "Avril" },
    { value: "05", label: "Mai" },
    { value: "06", label: "Juin" },
    { value: "07", label: "Juillet" },
    { value: "08", label: "Aout" },
    { value: "09", label: "Septembre" },
    { value: "10", label: "Octobre" },
    { value: "11", label: "Novembre" },
    { value: "12", label: "Decembre" }
  ];
}

function ensureMonthState(monthKey) {
  if (!data.months[monthKey]) data.months[monthKey] = {};
  const state = data.months[monthKey];
  queries.forEach((q) => {
    platforms.forEach((_, pi) => {
      const k = keyFor(q.id, pi);
      if (!state[k]) state[k] = { r: "untested", n: "" };
    });
  });
}

function monthHasEntries(monthKey) {
  const state = data.months[monthKey];
  if (!state) return false;
  return Object.values(state).some((cell) => cell.r !== "untested" || String(cell.n || "").trim());
}

function pickBestSelectedMonth() {
  const months = sortedMonths();
  if (!months.length) return currentMonthValue();
  if (data.selectedMonth && data.months[data.selectedMonth] && monthHasEntries(data.selectedMonth)) {
    return data.selectedMonth;
  }
  for (let i = months.length - 1; i >= 0; i -= 1) {
    if (monthHasEntries(months[i])) return months[i];
  }
  return data.selectedMonth && data.months[data.selectedMonth] ? data.selectedMonth : months[months.length - 1];
}

function ensureDataShape() {
  if (!data || typeof data !== "object") data = { months: {}, selectedMonth: "" };
  if (!data.months || typeof data.months !== "object") data.months = {};

  // Migration from old single-state format.
  const hasLegacyFlatKeys = Object.keys(data).some((k) => /^q\d+_p\d+$/.test(k));
  if (hasLegacyFlatKeys) {
    const month = currentMonthValue();
    data.months[month] = {};
    Object.keys(data).forEach((k) => {
      if (/^q\d+_p\d+$/.test(k) && data[k] && typeof data[k] === "object") {
        data.months[month][k] = data[k];
      }
    });
    data.selectedMonth = month;
    Object.keys(data).forEach((k) => {
      if (k !== "months" && k !== "selectedMonth") delete data[k];
    });
  }

  data.selectedMonth = pickBestSelectedMonth();
  ensureMonthState(data.selectedMonth);
}

function getState() {
  ensureMonthState(data.selectedMonth);
  return data.months[data.selectedMonth];
}

function sortedMonths() {
  return Object.keys(data.months).sort();
}

function escapeAttribute(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function switchPlatform(i) {
  cur = i;
  render();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveOnline, 700);
}

const fetchOpts = { credentials: "same-origin" };

async function saveOnline() {
  if (!isAdmin) return;
  try {
    const res = await fetch("/api/tracker-data", {
      ...fetchOpts,
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: data })
    });
    if (!res.ok) {
      // If role changes server-side, keep current UI state but stop auto-saving.
      return;
    }
  } catch (_) {}
}

function cycle(qid, pi) {
  if (!isAdmin) return;
  const state = getState();
  const k = keyFor(qid, pi);
  const current = state[k].r;
  state[k].r = results[(results.indexOf(current) + 1) % results.length];
  render();
  scheduleSave();
}

function setNote(qid, pi, value) {
  if (!isAdmin) return;
  const state = getState();
  state[keyFor(qid, pi)].n = value;
  scheduleSave();
}

function renderMonthControls() {
  const select = document.getElementById("month-select");
  const info = document.getElementById("month-info");
  const addYear = document.getElementById("add-month-year");
  const addMonth = document.getElementById("add-month-number");
  const months = sortedMonths();

  select.innerHTML = months.map((month) => (
    `<option value="${month}"${month === data.selectedMonth ? " selected" : ""}>${monthLabel(month)}</option>`
  )).join("");

  const state = getState();
  const total = queries.length * platforms.length;
  let tested = 0;
  Object.values(state).forEach((v) => {
    if (v.r !== "untested") tested += 1;
  });
  info.textContent = `Mois actif: ${monthLabel(data.selectedMonth)} - ${tested}/${total} tests`;

  const currentYear = new Date().getFullYear();
  const yearValues = [];
  for (let year = currentYear - 3; year <= currentYear + 3; year += 1) {
    yearValues.push(String(year));
  }
  addYear.innerHTML = yearValues.map((year) => `<option value="${year}">${year}</option>`).join("");
  addMonth.innerHTML = monthOptions().map((month) => `<option value="${month.value}">${month.label}</option>`).join("");

  const [selectedYear, selectedMonth] = data.selectedMonth.split("-");
  if (yearValues.includes(selectedYear)) addYear.value = selectedYear;
  addMonth.value = selectedMonth;
}

function renderSidebar() {
  const state = getState();
  const node = document.getElementById("sidebar-tabs");
  node.innerHTML = platforms.map((p, i) => {
    const done = queries.filter((q) => state[keyFor(q.id, i)].r !== "untested").length;
    return `<div class="ptab${i === cur ? " active" : ""}" data-platform="${i}">
      <div class="ptab-dot" style="background:${p.color}"></div>
      <div><div>${p.name}</div><div style="font-size:10px;color:var(--muted2);font-family:'DM Mono',monospace;">${done}/15</div></div>
    </div>`;
  }).join("");

  node.querySelectorAll(".ptab").forEach((el) => {
    el.addEventListener("click", () => switchPlatform(Number(el.getAttribute("data-platform"))));
  });
}

function renderTable() {
  const state = getState();
  const p = platforms[cur];
  document.getElementById("platform-title").textContent = `${p.name} - ${p.sub}`;
  const done = queries.filter((q) => state[keyFor(q.id, cur)].r !== "untested").length;
  document.getElementById("platform-progress").textContent = `${done}/15`;
  document.getElementById("pf-bar").style.width = `${Math.round((done / 15) * 100)}%`;

  let html = "<table>";
  catOrder.forEach((cat) => {
    const group = queries.filter((q) => q.cat === cat);
    html += `<tr><td colspan="4"><div class="cat-header">${cats[cat]}</div></td></tr>`;
    group.forEach((q) => {
      const s = state[keyFor(q.id, cur)];
      html += `<tr>
        <td>${q.id}</td>
        <td>${q.q}</td>
        <td><button class="result-btn ${s.r}" data-cycle="${q.id}">${rlabel[s.r]}</button></td>
        <td><input class="note-input" data-note="${q.id}" placeholder="Note..." value="${escapeAttribute(s.n)}"></td>
      </tr>`;
    });
  });
  html += "</table>";
  document.getElementById("table-wrap").innerHTML = html;

  document.querySelectorAll("[data-cycle]").forEach((btn) => {
    btn.addEventListener("click", () => cycle(Number(btn.getAttribute("data-cycle")), cur));
  });
  document.querySelectorAll("[data-note]").forEach((input) => {
    input.addEventListener("input", () => setNote(Number(input.getAttribute("data-note")), cur, input.value));
  });
}

function renderStats() {
  const state = getState();
  let cited = 0;
  let noCited = 0;
  let wrong = 0;
  let total = 0;

  queries.forEach((q) => platforms.forEach((_, pi) => {
    total += 1;
    const result = state[keyFor(q.id, pi)].r;
    if (result === "cite") cited += 1;
    if (result === "nocite") noCited += 1;
    if (result === "wrong") wrong += 1;
  }));

  const tested = cited + noCited + wrong;
  const rate = tested > 0 ? Math.round((cited / tested) * 100) : 0;
  document.getElementById("stats-bar").innerHTML = `
    <div class="stat"><div class="stat-num" style="color:var(--green)">${cited}</div><div class="stat-lbl">Cites</div></div>
    <div class="stat"><div class="stat-num" style="color:var(--red)">${noCited}</div><div class="stat-lbl">Non cites</div></div>
    <div class="stat"><div class="stat-num" style="color:var(--amber)">${wrong}</div><div class="stat-lbl">Incorrects</div></div>
    <div class="stat"><div class="stat-num" style="color:var(--blue)">${rate}%</div><div class="stat-lbl">Taux de citation</div></div>
    <div class="stat"><div class="stat-num">${tested}/${total}</div><div class="stat-lbl">Progression</div></div>
  `;
}

function render() {
  const app = document.getElementById("app");
  app.classList.toggle("readonly", !isAdmin);
  document.getElementById("readonly-banner").classList.toggle("hidden", isAdmin);
  document.getElementById("role-pill").textContent = isAdmin ? "admin" : "visiteur";

  const addMonthBtn = document.getElementById("add-month-btn");
  const addMonthYear = document.getElementById("add-month-year");
  const addMonthNumber = document.getElementById("add-month-number");
  const deleteMonthBtn = document.getElementById("delete-month-btn");
  const resetBtn = document.getElementById("reset-btn");
  addMonthBtn.disabled = !isAdmin;
  addMonthYear.disabled = !isAdmin;
  addMonthNumber.disabled = !isAdmin;
  deleteMonthBtn.disabled = !isAdmin || sortedMonths().length <= 1;
  resetBtn.disabled = !isAdmin;

  renderMonthControls();
  renderSidebar();
  renderTable();
  renderStats();
}

function resetAll() {
  if (!isAdmin) return;
  if (!window.confirm(`Reinitialiser les resultats pour ${monthLabel(data.selectedMonth)} ?`)) return;
  data.months[data.selectedMonth] = {};
  ensureMonthState(data.selectedMonth);
  render();
  saveOnline();
}

function exportCSV() {
  let csv = "\uFEFF" + "Mois,Requete,Categorie,Plateforme,Resultat,Note\n";
  sortedMonths().forEach((month) => {
    const monthState = data.months[month];
    queries.forEach((q) => {
      platforms.forEach((platform, pi) => {
        const cell = monthState[keyFor(q.id, pi)] || { r: "untested", n: "" };
        csv += `"${month}","${q.q.replace(/"/g, '""')}","${cats[q.cat]}","${platform.name}","${rlabel[cell.r]}","${String(cell.n || "").replace(/"/g, '""')}"\n`;
      });
    });
  });
  const a = document.createElement("a");
  a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
  a.download = "geo_tracker_multi_mois.csv";
  a.click();
}

async function checkSession() {
  const res = await fetch("/api/session", fetchOpts);
  if (!res.ok) return null;
  const json = await res.json();
  if (!json.authenticated) return null;
  return { role: json.role || "visitor", username: json.username || "" };
}

async function loadData() {
  const res = await fetch("/api/tracker-data", fetchOpts);
  if (res.status === 401) {
    window.location.replace("/login");
    return false;
  }
  if (!res.ok) throw new Error("Erreur de chargement des donnees.");
  const json = await res.json();
  data = json.state || { months: {}, selectedMonth: "" };
  ensureDataShape();
  render();
  return true;
}

async function logout() {
  await fetch("/api/logout", { ...fetchOpts, method: "POST" });
}

async function bootstrap() {
  const session = await checkSession();
  if (!session) {
    window.location.replace("/login");
    return;
  }
  userRole = session.role;
  isAdmin = userRole === "admin";

  document.getElementById("month-select").addEventListener("change", (event) => {
    data.selectedMonth = event.target.value;
    ensureMonthState(data.selectedMonth);
    render();
    if (isAdmin) scheduleSave();
  });

  document.getElementById("add-month-btn").addEventListener("click", () => {
    if (!isAdmin) return;
    const year = document.getElementById("add-month-year").value;
    const month = document.getElementById("add-month-number").value;
    const value = monthFromParts(year, month);
    if (!value) return;
    ensureMonthState(value);
    data.selectedMonth = value;
    render();
    scheduleSave();
  });

  document.getElementById("delete-month-btn").addEventListener("click", () => {
    if (!isAdmin) return;
    const months = sortedMonths();
    if (months.length <= 1) {
      window.alert("Impossible de supprimer le dernier mois.");
      return;
    }
    const target = data.selectedMonth;
    if (!window.confirm(`Supprimer le mois ${monthLabel(target)} ?`)) return;
    delete data.months[target];
    data.selectedMonth = sortedMonths()[sortedMonths().length - 1];
    render();
    scheduleSave();
  });

  document.getElementById("reset-btn").addEventListener("click", resetAll);
  document.getElementById("export-btn").addEventListener("click", exportCSV);
  document.getElementById("logout-btn").addEventListener("click", async () => {
    await logout();
    window.location.replace("/login");
  });

  await loadData();
}

bootstrap();
