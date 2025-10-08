import { useEffect, useState } from "react";
import { getApiBase, health } from "../api.js";

export default function Settings() {
  const [apiBase, setApiBase] = useState(getApiBase());
  const [testing, setTesting] = useState(false);
  const [online, setOnline] = useState(null);       // true/false/null
  const [modelReady, setModelReady] = useState(false);
  const [latency, setLatency] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    // auto-test once on mount
    doTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save() {
    localStorage.setItem("api-base", apiBase);
    setMsg("Saved API base.");
    doTest();
  }

  async function doTest() {
    setTesting(true);
    setMsg("");
    setOnline(null);
    setModelReady(false);
    setLatency(null);
    const started = performance.now();
    try {
      // use health() which reads getApiBase() (already set in localStorage)
      // temporarily override for this test without committing:
      const url = (apiBase.replace(/\/$/, "") + "/health");
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      setOnline(true);
      setModelReady(Boolean(j?.ml?.modelReady));
      setLatency(Math.round(performance.now() - started));
      setMsg("Gateway reachable.");
    } catch (e) {
      setOnline(false);
      setModelReady(false);
      setLatency(null);
      setMsg(`Failed to reach gateway. ${e?.message || ""}`);
    } finally {
      setTesting(false);
    }
  }

  function resetApi() {
    localStorage.removeItem("api-base");
    const def = "http://localhost:5000/api";
    setApiBase(def);
    setMsg("Reset to default API base.");
    setOnline(null);
    setModelReady(false);
  }

  function clearMetrics() {
    localStorage.removeItem("last-metrics");
    localStorage.removeItem("metrics-history");
    setMsg("Cleared training metrics.");
  }

  function clearPredictions() {
    localStorage.removeItem("predictions");
    setMsg("Cleared recent predictions.");
  }

  function clearAll() {
    localStorage.removeItem("last-metrics");
    localStorage.removeItem("metrics-history");
    localStorage.removeItem("predictions");
    setMsg("Cleared all app data (metrics + predictions).");
  }

  function exportData() {
    const data = {
      apiBase: localStorage.getItem("api-base") || "http://localhost:5000/api",
      lastMetrics: JSON.parse(localStorage.getItem("last-metrics") || "null"),
      metricsHistory: JSON.parse(localStorage.getItem("metrics-history") || "[]"),
      predictions: JSON.parse(localStorage.getItem("predictions") || "[]"),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "placement-readiness-data.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importData(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      if (json.apiBase) localStorage.setItem("api-base", json.apiBase);
      if (json.lastMetrics !== undefined) localStorage.setItem("last-metrics", JSON.stringify(json.lastMetrics));
      if (Array.isArray(json.metricsHistory)) localStorage.setItem("metrics-history", JSON.stringify(json.metricsHistory));
      if (Array.isArray(json.predictions)) localStorage.setItem("predictions", JSON.stringify(json.predictions));
      setApiBase(localStorage.getItem("api-base") || apiBase);
      setMsg("Imported data successfully.");
    } catch (e) {
      setMsg("Failed to import: " + (e?.message || "Invalid file"));
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* API Base */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-sm font-semibold mb-2">API Base URL</div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] items-center">
          <input
            className="w-full rounded-xl border px-3 py-2"
            value={apiBase}
            onChange={(e) => setApiBase(e.target.value)}
            placeholder="http://localhost:5000/api"
          />
          <button onClick={save} className="rounded-xl bg-black text-white px-4 py-2">Save</button>
          <button onClick={resetApi} className="rounded-xl border px-4 py-2">Reset</button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={doTest} disabled={testing} className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50">
            {testing ? "Testing…" : "Test connection"}
          </button>
          {online !== null && (
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs border
              ${online ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
              <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
              {online ? "Gateway Online" : "Gateway Offline"}
              {latency != null && <span className="text-gray-500">• {latency} ms</span>}
              <span className="text-gray-500">• Model: {modelReady ? "Trained" : "Not yet"}</span>
            </span>
          )}
        </div>

        {msg && <div className="mt-3 text-xs text-gray-600">{msg}</div>}
      </div>

      {/* Data controls */}
      <div className="rounded-2xl border bg-white p-5 space-y-4">
        <div className="text-sm font-semibold">Data Management</div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={clearMetrics} className="rounded-xl border px-4 py-2 text-left hover:bg-gray-50">
            Clear Training Metrics
            <div className="text-xs text-gray-500">Removes last-metrics & metrics-history</div>
          </button>
          <button onClick={clearPredictions} className="rounded-xl border px-4 py-2 text-left hover:bg-gray-50">
            Clear Predictions
            <div className="text-xs text-gray-500">Removes the recent predictions list</div>
          </button>
          <button onClick={clearAll} className="rounded-xl border px-4 py-2 text-left hover:bg-gray-50">
            Clear All App Data
            <div className="text-xs text-gray-500">Metrics + predictions (keeps API base)</div>
          </button>

          <div className="rounded-xl border px-4 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={exportData} className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50">Export JSON</button>
              <label className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50 cursor-pointer">
                Import JSON
                <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => importData(e.target.files?.[0])} />
              </label>
            </div>
            <div className="text-xs text-gray-500 mt-2">Use this to move your app data between machines.</div>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-sm font-semibold mb-1">About</div>
        <div className="text-sm text-gray-600">
          Placement Readiness Scorer • React + Vite + Tailwind v4 • Express Gateway • FastAPI Model
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Version: 1.0.0 • UI built for classroom demos and quick iterations.
        </div>
      </div>
    </div>
  );
}
