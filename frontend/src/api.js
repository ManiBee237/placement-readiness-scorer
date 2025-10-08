// src/api.js
export function getApiBase() {
  return localStorage.getItem("api-base") || "http://localhost:5000/api";
}

// Lightweight connectivity probe used by the topbar
export async function ping(signal) {
  // Try gateway root (/) first (works if your gateway has app.get("/") handler)
  const root = getApiBase().replace(/\/api$/, "/");
  try {
    const r = await fetch(root, { signal });
    if (r.ok) return true;
  } catch (_) {}

  // Fallback to /api/health
  try {
    const r2 = await fetch(`${getApiBase()}/health`, { signal });
    return r2.ok;
  } catch (_) {
    return false;
  }
}

export async function health() {
  const r = await fetch(`${getApiBase()}/health`);
  if (!r.ok) throw new Error("Health check failed");
  return r.json(); // expects { ok: true, ml: { modelReady: boolean } }
}

export async function trainCSV(file, testSize = 0.2) {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(`${getApiBase()}/train?test_size=${testSize}`, {
    method: "POST",
    body: fd
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || "Training failed");
  return j;
}

export async function predictOne(payload) {
  const r = await fetch(`${getApiBase()}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || "Prediction failed");
  return j;
}
