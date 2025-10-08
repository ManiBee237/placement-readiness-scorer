import { useState, useMemo } from "react";
import { trainCSV } from "../api.js";

const REQUIRED_COLS = [
  "cgpa",
  "projects_count",
  "internships_count",
  "coding_contest_score",
  "aptitude_score",
  "softskills_score",
  "placed",
];

export default function Train() {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [testSize, setTestSize] = useState(0.2);
  const [res, setRes] = useState(null); // training response
  const [preview, setPreview] = useState({ headers: [], rows: [] }); // small CSV preview

  // --- CSV helpers ---
  async function readFileText(f) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error("Failed to read file"));
      fr.onload = () => resolve(String(fr.result || ""));
      fr.readAsText(f);
    });
  }

  function parseCSVSample(text, maxRows = 8) {
    const lines = text
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(0, maxRows + 1);
    if (!lines.length) return { headers: [], rows: [] };
    const headers = lines[0].split(",").map((s) => s.trim());
    const rows = lines.slice(1).map((ln) => ln.split(",").map((s) => s.trim()));
    return { headers, rows };
  }

  function checkHeaders(headers) {
    const missing = REQUIRED_COLS.filter((c) => !headers.includes(c));
    return { missing, ok: missing.length === 0 };
  }

  const headerStatus = useMemo(() => checkHeaders(preview.headers), [preview.headers]);

  const classBalanceHint = useMemo(() => {
    const idx = preview.headers.indexOf("placed");
    if (idx < 0 || !preview.rows.length) return null;
    let ones = 0,
      zeros = 0;
    preview.rows.forEach((r) => {
      const v = Number(r[idx]);
      if (v === 1) ones++;
      else if (v === 0) zeros++;
    });
    const total = ones + zeros || 1;
    const p1 = Math.round((ones / total) * 100);
    const p0 = Math.round((zeros / total) * 100);
    return { ones, zeros, p1, p0 };
  }, [preview]);

  // --- drag & drop ---
  function onDrop(e) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) onPick(f);
  }
  function onDragOver(e) {
    e.preventDefault();
  }

  async function onPick(f) {
    setErr("");
    setOkMsg("");
    setRes(null);
    setFile(f);
    try {
      const txt = await readFileText(f);
      const pv = parseCSVSample(txt, 10);
      setPreview(pv);
    } catch (e) {
      setPreview({ headers: [], rows: [] });
      setErr(e.message || "Could not read file");
    }
  }

  // --- train flow ---
  async function doTrain() {
    if (!file) return;
    setBusy(true);
    setErr("");
    setOkMsg("");
    setRes(null);
    try {
      const out = await trainCSV(file, testSize);
      setRes(out);

      // persist for Dashboard
      const now = Date.now();
      const last = {
        ...out.metrics,
        samples: out?.modelInfo?.samples ?? null,
        ts: now,
      };
      localStorage.setItem("last-metrics", JSON.stringify(last));
      const hist = JSON.parse(localStorage.getItem("metrics-history") || "[]");
      hist.push({ ts: now, accuracy: out.metrics?.accuracy, f1: out.metrics?.f1 });
      localStorage.setItem("metrics-history", JSON.stringify(hist.slice(-30)));

      setOkMsg("Training completed successfully.");
    } catch (e) {
      setErr(e.message || "Training failed");
    } finally {
      setBusy(false);
    }
  }

  function clearAll() {
    setFile(null);
    setPreview({ headers: [], rows: [] });
    setRes(null);
    setErr("");
    setOkMsg("");
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="text-sm font-medium mb-1">Test size</div>
            <input
              type="range"
              min="0.1"
              max="0.5"
              step="0.05"
              value={testSize}
              onChange={(e) => setTestSize(Number(e.target.value))}
              className="w-full"
            />
            <div className="text-xs text-gray-600 mt-1">{Math.round(testSize * 100)}% test / {Math.round((1 - testSize) * 100)}% train</div>
          </div>

          <div className="flex items-end gap-2">
            <button
              onClick={doTrain}
              disabled={!file || !headerStatus.ok || busy}
              className={`rounded-xl px-4 py-2 text-white ${busy ? "bg-gray-600" : "bg-black hover:bg-gray-800"}`}
            >
              {busy ? "Training…" : "Start training"}
            </button>
            <button
              onClick={clearAll}
              className="rounded-xl border px-4 py-2"
              disabled={busy}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Upload */}
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        className="rounded-2xl border-2 border-dashed p-10 text-center bg-white hover:bg-gray-50"
      >
        <div className="font-medium">Drop CSV here or click to browse</div>
        <div className="text-xs text-gray-500 mt-1">Required header: {REQUIRED_COLS.join(", ")}</div>
        <div className="mt-4">
          <label className="inline-block rounded-xl border px-4 py-2 cursor-pointer bg-white hover:bg-gray-50">
            Choose CSV
            <input type="file" accept=".csv" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
          </label>
        </div>

        {file && (
          <div className="mt-4 text-sm text-gray-700">
            <b>Selected:</b> {file.name} <span className="text-gray-500">({Math.round(file.size / 1024)} KB)</span>
          </div>
        )}
      </div>

      {/* Header validation */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="text-sm font-semibold mb-3">Header check</div>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
          {REQUIRED_COLS.map((c) => {
            const ok = preview.headers.includes(c);
            return (
              <div
                key={c}
                className={`rounded-xl border p-3 text-sm ${ok ? "bg-green-50 border-green-200 text-green-700" : "bg-amber-50 border-amber-200 text-amber-700"}`}
              >
                {ok ? "✓" : "•"} {c}
              </div>
            );
          })}
        </div>
        {!headerStatus.ok && (
          <div className="mt-3 text-sm text-amber-700">
            Missing: <b>{headerStatus.missing.join(", ") || "—"}</b>
          </div>
        )}
        {classBalanceHint && (
          <div className="mt-2 text-xs text-gray-600">
            Sample class balance (from preview rows): placed=1 → {classBalanceHint.p1}% • placed=0 → {classBalanceHint.p0}%
          </div>
        )}
      </div>

      {/* Preview table */}
      {preview.headers.length > 0 && (
        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">Preview (first {preview.rows.length} rows)</div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-gray-500">
                <tr>
                  {preview.headers.map((h, i) => (
                    <th key={i} className="py-2 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.length === 0 ? (
                  <tr>
                    <td className="py-3 text-gray-500">No rows</td>
                  </tr>
                ) : (
                  preview.rows.map((r, ri) => (
                    <tr key={ri} className="border-t">
                      {r.map((v, ci) => (
                        <td key={ci} className="py-2 pr-3">{v}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Results */}
      {(err || okMsg) && (
        <div className={`rounded-2xl border p-4 ${err ? "bg-red-50 border-red-200 text-red-700" : "bg-green-50 border-green-200 text-green-700"}`}>
          {err || okMsg}
        </div>
      )}

      {res?.metrics && (
        <div className="space-y-4">
          {/* Metric tiles */}
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
            {Object.entries(res.metrics).filter(([k]) => typeof res.metrics[k] === "number").map(([k, v]) => {
              const isPct = ["accuracy", "f1", "precision", "recall", "auc"].includes(k.toLowerCase());
              const disp = isPct ? `${(v * 100).toFixed(1)}%` : v.toFixed ? v.toFixed(3) : String(v);
              const tone =
                k.toLowerCase() === "accuracy" || k.toLowerCase() === "f1" ? "text-indigo-700 border-indigo-200 bg-indigo-50" :
                k.toLowerCase() === "precision" || k.toLowerCase() === "recall" ? "text-sky-700 border-sky-200 bg-sky-50" :
                "text-emerald-700 border-emerald-200 bg-emerald-50";
              return (
                <div key={k} className={`rounded-2xl border p-4 ${tone}`}>
                  <div className="text-[11px] uppercase tracking-wide opacity-70">{k}</div>
                  <div className="mt-1 font-extrabold text-2xl leading-tight">{disp}</div>
                </div>
              );
            })}
            <div className="rounded-2xl border p-4 text-violet-700 border-violet-200 bg-violet-50">
              <div className="text-[11px] uppercase tracking-wide opacity-70">Samples</div>
              <div className="mt-1 font-extrabold text-2xl leading-tight">{res?.modelInfo?.samples ?? "—"}</div>
            </div>
          </div>

          {/* Optional confusion matrix if backend returns metrics.cm = [[tn,fp],[fn,tp]] */}
          {Array.isArray(res?.metrics?.cm) && res.metrics.cm.length === 2 && res.metrics.cm[0].length === 2 && (
            <div className="rounded-2xl border bg-white p-5">
              <div className="text-sm font-semibold mb-3">Confusion Matrix</div>
              <div className="grid grid-cols-3 gap-2 max-w-sm">
                <div></div>
                <div className="text-xs text-gray-500 text-center">Pred 0</div>
                <div className="text-xs text-gray-500 text-center">Pred 1</div>

                <div className="text-xs text-gray-500">Actual 0</div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center font-semibold">{res.metrics.cm[0][0]}</div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center font-semibold">{res.metrics.cm[0][1]}</div>

                <div className="text-xs text-gray-500">Actual 1</div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center font-semibold">{res.metrics.cm[1][0]}</div>
                <div className="rounded-xl border bg-gray-50 p-3 text-center font-semibold">{res.metrics.cm[1][1]}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
