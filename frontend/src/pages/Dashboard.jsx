import { useEffect, useMemo, useState } from "react";
import { getApiBase, health } from "../api.js";

/* ---------- format helpers ---------- */
const pct = (v) => (v == null ? "—" : (v * 100).toFixed(1) + "%");
const num = (v) => (v == null ? "—" : new Intl.NumberFormat().format(v));
const when = (ts) => (ts ? new Date(ts).toLocaleString() : "—");
const baseShort = (s = "") => s.replace(/^https?:\/\//, "");

/* ---------- tiny charts (pure SVG, no libs) ---------- */
function LineChart({ series = [], w = 520, h = 140, stroke = "#2563eb", fill = "rgba(37,99,235,.12)" }) {
  if (!series.length) return <div className="text-xs text-gray-500">No data yet</div>;
  const minY = Math.min(...series, 0);
  const maxY = Math.max(...series, 1);
  const px = (i) => (i / (series.length - 1 || 1)) * (w - 24) + 12;
  const py = (y) => h - 18 - ((y - minY) / (maxY - minY || 1)) * (h - 36);
  const d = series.map((y, i) => `${i ? "L" : "M"}${px(i)},${py(y)}`).join(" ");
  const area = `M12,${h-18} ${d} L${px(series.length-1)},${h-18} Z`;
  const last = series.at(-1);
  return (
    <svg width={w} height={h} className="block">
      {/* grid */}
      {[0.25,0.5,0.75].map((g,i)=>(
        <line key={i} x1="12" x2={w-12} y1={py(minY + (maxY-minY)*g)} y2={py(minY + (maxY-minY)*g)} stroke="rgba(2,6,23,.08)" />
      ))}
      <path d={area} fill={fill}></path>
      <path d={d} stroke={stroke} fill="none" strokeWidth="2"></path>
      <circle cx={px(series.length - 1)} cy={py(last)} r="3.5" fill={stroke} />
    </svg>
  );
}

function BarChart({ series = [], w = 520, h = 140, barColor = "#10b981" }) {
  if (!series.length) return <div className="text-xs text-gray-500">No data yet</div>;
  const maxY = Math.max(...series, 1);
  const pad = 16;
  const innerH = h - pad * 2;
  const bw = Math.max(6, Math.floor((w - pad*2) / (series.length*1.5)));
  const gap = Math.max(4, Math.floor(bw * 0.5));
  return (
    <svg width={w} height={h} className="block">
      {/* grid */}
      {[0.25,0.5,0.75].map((g,i)=>(
        <line key={i} x1={pad} x2={w-pad} y1={pad + innerH*(1-g)} y2={pad + innerH*(1-g)} stroke="rgba(2,6,23,.08)" />
      ))}
      {series.map((v, i) => {
        const x = pad + i * (bw+gap);
        const hVal = (v / maxY) * innerH;
        return (
          <rect key={i} x={x} y={pad + innerH - hVal} width={bw} height={hVal}
            rx="4" fill={barColor} />
        );
      })}
    </svg>
  );
}

/* ---------- skeleton ---------- */
function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-gray-200/70 rounded ${className}`} />;
}


// 🔁 DROP-IN 1 — Add this to the TOP of src/pages/Dashboard.jsx (above `export default function Dashboard()`)
// MultiLineGraph: pure SVG multiline graph for accuracy (A) and F1 (B)

function MultiLineGraph({
  seriesA = [],           // accuracy (0–1)
  seriesB = [],           // f1 (0–1)
  w = 860,
  h = 260,
  colorA = "#2563eb",     // blue
  colorB = "#f59e0b"      // amber
}) {
  const pad = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const n = Math.max(seriesA.length, seriesB.length);
  if (!n) return <div className="text-xs text-gray-500">No data yet</div>;

  const xs = Array.from({ length: n }, (_, i) => i);
  const ys = [...seriesA, ...seriesB].filter(v => typeof v === "number" && !Number.isNaN(v));
  const minY = Math.min(0, ...ys);
  const maxY = Math.max(1, ...ys, 0.01);

  const scaleX = (i) => pad.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const scaleY = (v) => pad.top + innerH - ((v - minY) / (maxY - minY || 1)) * innerH;

  const pathD = (arr) =>
    arr.reduce((acc, v, i) => {
      if (v == null || Number.isNaN(v)) return acc;
      const cmd = i === 0 ? "M" : "L";
      return acc + `${cmd}${scaleX(i)},${scaleY(v)} `;
    }, "");

  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="block">
      <rect x="0" y="0" width={w} height={h} fill="white" rx="14" />

      {ticks.map((t, idx) => {
        const y = scaleY(t);
        return (
          <g key={idx}>
            <line x1={pad.left} x2={pad.left + innerW} y1={y} y2={y} stroke="rgba(2,6,23,.08)" />
            <text x={pad.left - 8} y={y + 4} fontSize="10" textAnchor="end" fill="#64748b">
              {(t * 100).toFixed(0)}%
            </text>
          </g>
        );
      })}

      {xs.map((i) => (
        <text key={i} x={scaleX(i)} y={pad.top + innerH + 18} fontSize="10" textAnchor="middle" fill="#94a3b8">
          {i + 1}
        </text>
      ))}

      <line x1={pad.left} x2={pad.left} y1={pad.top} y2={pad.top + innerH} stroke="#cbd5e1" />
      <line x1={pad.left} x2={pad.left + innerW} y1={pad.top + innerH} y2={pad.top + innerH} stroke="#cbd5e1" />

      {/* soft fills */}
      <path d={`${pathD(seriesA)} L ${pad.left + innerW},${pad.top + innerH} L ${pad.left},${pad.top + innerH} Z`}
            fill="rgba(37,99,235,.10)" />
      <path d={`${pathD(seriesB)} L ${pad.left + innerW},${pad.top + innerH} L ${pad.left},${pad.top + innerH} Z`}
            fill="rgba(245,158,11,.10)" />

      {/* lines */}
      <path d={pathD(seriesA)} stroke={colorA} strokeWidth="2.5" fill="none" />
      <path d={pathD(seriesB)} stroke={colorB} strokeWidth="2.5" fill="none" />

      {/* last points */}
      {seriesA.length > 0 && <circle cx={scaleX(seriesA.length - 1)} cy={scaleY(seriesA.at(-1))} r="3.5" fill={colorA} />}
      {seriesB.length > 0 && <circle cx={scaleX(seriesB.length - 1)} cy={scaleY(seriesB.at(-1))} r="3.5" fill={colorB} />}

      {/* legend */}
      <g>
        <rect x={pad.left + 8} y={pad.top + 8} width="10" height="10" rx="2" fill={colorA} />
        <text x={pad.left + 24} y={pad.top + 16} fontSize="11" fill="#0f172a">Accuracy</text>
        <rect x={pad.left + 100} y={pad.top + 8} width="10" height="10" rx="2" fill={colorB} />
        <text x={pad.left + 116} y={pad.top + 16} fontSize="11" fill="#0f172a">F1</text>
      </g>
    </svg>
  );
}


export default function Dashboard() {
  const [apiBase] = useState(getApiBase());

  // backend status
  const [online, setOnline] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [latency, setLatency] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [healthErr, setHealthErr] = useState("");

  // recent training data
  const [lastTrain, setLastTrain] = useState(null);   // { accuracy, f1, samples, ts }
  const [trainHist, setTrainHist] = useState([]);     // [{ ts, accuracy, f1 }]

  // recent predictions
  const [preds, setPreds] = useState([]);

  // load localStorage
  function loadLocal() {
    try {
      setLastTrain(JSON.parse(localStorage.getItem("last-metrics") || "null"));
      setTrainHist(JSON.parse(localStorage.getItem("metrics-history") || "[]"));
      setPreds(JSON.parse(localStorage.getItem("predictions") || "[]"));
    } catch {/* ignore */}
  }

  useEffect(() => {
    loadLocal();
    const onStorage = (e) => {
      if (["last-metrics","metrics-history","predictions"].includes(e.key)) loadLocal();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  async function loadHealth() {
    setLoadingHealth(true);
    setHealthErr("");
    const t0 = performance.now();
    try {
      const h = await health();
      setOnline(true);
      setModelReady(Boolean(h?.ml?.modelReady));
      setLatency(Math.round(performance.now() - t0));
    } catch (e) {
      setOnline(false);
      setModelReady(false);
      setLatency(null);
      setHealthErr(e?.message || "Health check failed");
    } finally {
      setLoadingHealth(false);
    }
  }

  useEffect(() => {
    loadHealth();
    const id = setInterval(loadHealth, 4000);
    return () => clearInterval(id);
  }, []);

  // series
  const accSeries = useMemo(() => trainHist.map((x) => x.accuracy), [trainHist]);
  const f1Series  = useMemo(() => trainHist.map((x) => x.f1), [trainHist]);
  const last12Acc = useMemo(() => accSeries.slice(-12), [accSeries]);

  return (
    <div className="space-y-6">
      {/* header band */}
      {/* <div className="rounded-2xl border bg-white p-5 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Dashboard</div>
          <div className="text-xs text-gray-500">Training metrics, trends, and latest predictions</div>
        </div>
        <div className="flex items-center gap-2">
          {loadingHealth ? (
            <Skeleton className="h-6 w-28" />
          ) : (
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs border
              ${online ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"}`}>
              <span className={`h-2 w-2 rounded-full ${online ? "bg-green-500" : "bg-red-500"}`} />
              {online ? "Gateway Online" : "Gateway Offline"}
              {latency != null && <span className="text-gray-500">• {latency} ms</span>}
            </span>
          )}
          <button onClick={loadHealth} className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50" title="Refresh">
            Refresh
          </button>
        </div>
      </div> */}

      {/* tiles — colored, responsive, no overflow */}
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {/* Gateway */}
        <div className={`rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px]
            ${online ? "bg-gradient-to-br from-emerald-50 to-white border border-emerald-200" : "bg-gradient-to-br from-rose-50 to-white border border-rose-200"}`}>
          <div className="text-[11px] uppercase tracking-wide text-gray-600">Gateway</div>
          <div className={`mt-1 font-extrabold text-3xl leading-tight ${online ? "text-emerald-600" : "text-rose-600"}`}>
            {online ? "Online" : "Offline"}
          </div>
          <div className="text-xs mt-1 text-gray-500">{latency != null ? `${latency} ms` : "—"}</div>
        </div>

        {/* Model */}
        <div className={`rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px]
            ${modelReady ? "bg-gradient-to-br from-sky-50 to-white border border-sky-200" : "bg-gradient-to-br from-amber-50 to-white border border-amber-200"}`}>
          <div className="text-[11px] uppercase tracking-wide text-gray-600">Model</div>
          <div className={`mt-1 font-extrabold text-3xl leading-tight ${modelReady ? "text-sky-700" : "text-amber-700"}`}>
            {modelReady ? "Trained" : "Not yet"}
          </div>
          <div className="text-xs mt-1 text-gray-500 whitespace-normal break-words">
            {lastTrain?.ts ? `Last train: ${when(lastTrain.ts)}` : "Train to enable predictions"}
          </div>
        </div>

        {/* Accuracy */}
        <div className="rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px] bg-gradient-to-br from-indigo-50 to-white border border-indigo-200">
          <div className="text-[11px] uppercase tracking-wide text-gray-600">Accuracy</div>
          <div className="mt-1 font-extrabold text-3xl leading-tight text-indigo-700">{pct(lastTrain?.accuracy)}</div>
          <div className="text-xs mt-1 text-gray-500">From last training run</div>
        </div>

        {/* F1 */}
        <div className="rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px] bg-gradient-to-br from-amber-50 to-white border border-amber-200">
          <div className="text-[11px] uppercase tracking-wide text-gray-600">F1 Score</div>
          <div className="mt-1 font-extrabold text-3xl leading-tight text-amber-700">{pct(lastTrain?.f1)}</div>
          <div className="text-xs mt-1 text-gray-500">From last training run</div>
        </div>

        {/* Samples */}
        <div className="rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px] bg-gradient-to-br from-violet-50 to-white border border-violet-200">
          <div className="text-[11px] uppercase tracking-wide text-gray-600">Samples</div>
          <div className="mt-1 font-extrabold text-3xl leading-tight text-violet-700">{num(lastTrain?.samples)}</div>
          <div className="text-xs mt-1 text-gray-500">Rows used at training</div>
        </div>

        {/* API Base */}
        <div className="rounded-2xl p-4 shadow-sm hover:shadow transition min-h-[110px] bg-white border border-slate-200">
          <div className="text-[11px] uppercase tracking-wide text-gray-600">API Base</div>
          <div className="mt-1 font-semibold text-xl leading-tight break-all text-slate-800">{baseShort(apiBase)}</div>
          <div className="text-xs mt-1 text-gray-500">Settings → change</div>
        </div>
      </div>

      {/* charts row */}
      

<div className="rounded-2xl border bg-white p-5">
  <div className="flex items-center justify-between mb-2">
    <h3 className="text-sm font-semibold">Model Performance (Runs)</h3>
    <span className="text-xs text-gray-500">{trainHist.length} runs</span>
  </div>

  {trainHist.length ? (
    <>
      <MultiLineGraph
        seriesA={trainHist.map(r => r.accuracy)}
        seriesB={trainHist.map(r => r.f1)}
      />
      <div className="mt-3 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
        <div className="rounded-xl border p-3">
          <div className="text-[11px] uppercase tracking-wide text-gray-500">Latest Accuracy</div>
          <div className="text-lg font-semibold text-indigo-700">
            {((trainHist.at(-1)?.accuracy ?? 0) * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border p-3">
          <div className="text-[11px] uppercase tracking-wide text-gray-500">Latest F1</div>
          <div className="text-lg font-semibold text-amber-700">
            {((trainHist.at(-1)?.f1 ?? 0) * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-xl border p-3">
          <div className="text-[11px] uppercase tracking-wide text-gray-500">Best Accuracy</div>
          <div className="text-lg font-semibold text-emerald-700">
            {(() => {
              const best = Math.max(...trainHist.map(r => r.accuracy), 0);
              return (best * 100).toFixed(1) + "%";
            })()}
          </div>
        </div>
        <div className="rounded-xl border p-3">
          <div className="text-[11px] uppercase tracking-wide text-gray-500">Runs Shown</div>
          <div className="text-lg font-semibold">{trainHist.length}</div>
        </div>
      </div>
    </>
  ) : (
    <div className="text-sm text-gray-500">Train a model to populate the graph.</div>
  )}
</div>


      {/* recent training runs */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Recent Training Runs</h3>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500">{trainHist.length} total</span>
            <button
              className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50"
              onClick={() => { localStorage.removeItem("metrics-history"); loadLocal(); }}
            >
              Clear
            </button>
            <button
              className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50"
              onClick={loadLocal}
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="mb-4 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
          <div className="rounded-xl border p-3">
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Last Accuracy</div>
            <div className="text-lg font-semibold">{lastTrain?.accuracy != null ? (lastTrain.accuracy*100).toFixed(1)+"%" : "—"}</div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Last F1</div>
            <div className="text-lg font-semibold">{lastTrain?.f1 != null ? (lastTrain.f1*100).toFixed(1)+"%" : "—"}</div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Samples</div>
            <div className="text-lg font-semibold">{lastTrain?.samples ?? "—"}</div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Last Trained</div>
            <div className="text-lg font-semibold">{when(lastTrain?.ts)}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Accuracy</th>
                <th className="py-2 pr-3">F1</th>
              </tr>
            </thead>
            <tbody>
              {trainHist.length === 0 ? (
                <tr><td colSpan="3" className="py-4 text-gray-500">No runs yet. Upload CSV on the Train tab.</td></tr>
              ) : (
                trainHist.slice().reverse().map((r, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-2 pr-3">{when(r.ts)}</td>
                    <td className="py-2 pr-3">{pct(r.accuracy)}</td>
                    <td className="py-2 pr-3">{pct(r.f1)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* recent predictions */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Recent Predictions</h3>
          <span className="text-xs text-gray-500">{preds.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr>
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Proba</th>
                <th className="py-2 pr-3">Label</th>
                <th className="py-2 pr-3">CGPA</th>
                <th className="py-2 pr-3">Proj</th>
                <th className="py-2 pr-3">Intern</th>
                <th className="py-2 pr-3">Coding</th>
                <th className="py-2 pr-3">Aptitude</th>
                <th className="py-2 pr-3">Soft</th>
              </tr>
            </thead>
            <tbody>
              {preds.length === 0 ? (
                <tr><td colSpan="9" className="py-4 text-gray-500">No predictions yet. Use the Predict tab.</td></tr>
              ) : (
                preds.map((p, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-2 pr-3">{when(p.ts)}</td>
                    <td className="py-2 pr-3">{(p.proba * 100).toFixed(1)}%</td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-1 rounded-full text-xs border
                        ${p.label ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        {p.label ? "Likely Placed" : "Needs Improvement"}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{p.cgpa}</td>
                    <td className="py-2 pr-3">{p.projects_count}</td>
                    <td className="py-2 pr-3">{p.internships_count}</td>
                    <td className="py-2 pr-3">{p.coding_contest_score}</td>
                    <td className="py-2 pr-3">{p.aptitude_score}</td>
                    <td className="py-2 pr-3">{p.softskills_score}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {healthErr && (
        <div className="rounded-2xl border bg-red-50 border-red-200 text-red-700 p-4 text-sm">
          {healthErr}
        </div>
      )}
    </div>
  );
}
