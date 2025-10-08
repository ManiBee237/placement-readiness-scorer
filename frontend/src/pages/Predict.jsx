import { useMemo, useState } from "react";
import { predictOne } from "../api.js";

const INIT = {
  cgpa: 7.5,
  projects_count: 2,
  internships_count: 0,
  coding_contest_score: 55,
  aptitude_score: 60,
  softskills_score: 65,
  threshold: 0.5
};

const RANGES = {
  cgpa: [0, 10, 0.1],
  projects_count: [0, 10, 1],
  internships_count: [0, 5, 1],
  coding_contest_score: [0, 100, 1],
  aptitude_score: [0, 100, 1],
  softskills_score: [0, 100, 1],
  threshold: [0.1, 0.9, 0.05]
};

export default function Predict() {
  const [form, setForm] = useState(INIT);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [out, setOut] = useState(null); // { proba, label }

  const upd = (k, v) => setForm(s => ({ ...s, [k]: v === "" ? "" : Number(v) }));

  const valid = useMemo(() => {
    const okNum = (v) => typeof v === "number" && !Number.isNaN(v);
    return okNum(form.cgpa) &&
      okNum(form.projects_count) &&
      okNum(form.internships_count) &&
      okNum(form.coding_contest_score) &&
      okNum(form.aptitude_score) &&
      okNum(form.softskills_score) &&
      okNum(form.threshold);
  }, [form]);

  async function submit() {
    if (!valid) { setErr("Please fill all fields with valid numbers."); return; }
    setBusy(true); setErr(""); setOut(null);
    try {
      const payload = {
        cgpa: Number(form.cgpa) || 0,
        projects_count: Number(form.projects_count) || 0,
        internships_count: Number(form.internships_count) || 0,
        coding_contest_score: Number(form.coding_contest_score) || 0,
        aptitude_score: Number(form.aptitude_score) || 0,
        softskills_score: Number(form.softskills_score) || 0,
        threshold: Number(form.threshold) || 0.5
      };
      const r = await predictOne(payload);
      setOut(r);

      // persist recent prediction history for Dashboard
      const now = Date.now();
      const rec = { ts: now, proba: r.proba, label: r.label, ...payload };
      const arr = JSON.parse(localStorage.getItem("predictions") || "[]");
      arr.unshift(rec);
      localStorage.setItem("predictions", JSON.stringify(arr.slice(0, 20)));
    } catch (e) {
      setErr(e.message || "Prediction failed");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setForm(INIT);
    setErr("");
    setOut(null);
  }

  function preset(type) {
    if (type === "strong") {
      setForm({
        cgpa: 8.6, projects_count: 3, internships_count: 1,
        coding_contest_score: 78, aptitude_score: 80, softskills_score: 82, threshold: form.threshold
      });
    } else if (type === "average") {
      setForm({
        cgpa: 7.2, projects_count: 2, internships_count: 0,
        coding_contest_score: 60, aptitude_score: 62, softskills_score: 64, threshold: form.threshold
      });
    } else {
      setForm({
        cgpa: 6.5, projects_count: 1, internships_count: 0,
        coding_contest_score: 45, aptitude_score: 50, softskills_score: 52, threshold: form.threshold
      });
    }
    setOut(null);
  }

  const suggestions = useMemo(() => {
    const s = [];
    if (form.cgpa < 7.5) s.push("Raise CGPA with targeted semester plan.");
    if (form.projects_count < 3) s.push("Add at least one portfolio-ready project.");
    if (form.internships_count < 1) s.push("Pursue a short internship for experience.");
    if (form.coding_contest_score < 70) s.push("Practice DSA; aim coding score ≥ 70.");
    if (form.aptitude_score < 70) s.push("Daily 30-min aptitude drills.");
    if (form.softskills_score < 70) s.push("Do weekly mock interviews / GD practice.");
    return s;
  }, [form]);

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Predict Placement Readiness</div>
            <div className="text-xs text-gray-500">Adjust inputs and threshold, then run prediction</div>
          </div>
          <div className="flex gap-2">
            <button className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50" onClick={() => preset("strong")}>Preset: Strong</button>
            <button className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50" onClick={() => preset("average")}>Preset: Average</button>
            <button className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50" onClick={() => preset("weak")}>Preset: Needs Work</button>
          </div>
        </div>
      </div>

      {/* inputs + result */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* inputs column */}
        <div className="rounded-2xl border bg-white p-5 space-y-5">
          {/* academic row */}
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">Academics</div>
            <div className="grid sm:grid-cols-2 gap-4">
              <FieldNumber label="CGPA (0–10)" value={form.cgpa} onChange={v=>upd("cgpa", v)} range={RANGES.cgpa}/>
              <FieldNumber label="Projects" value={form.projects_count} onChange={v=>upd("projects_count", v)} range={RANGES.projects_count}/>
              <FieldNumber label="Internships" value={form.internships_count} onChange={v=>upd("internships_count", v)} range={RANGES.internships_count}/>
            </div>
          </div>

          {/* scores row */}
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">Scores (0–100)</div>
            <div className="grid sm:grid-cols-2 gap-4">
              <FieldNumber label="Coding Contest" value={form.coding_contest_score} onChange={v=>upd("coding_contest_score", v)} range={RANGES.coding_contest_score}/>
              <FieldNumber label="Aptitude" value={form.aptitude_score} onChange={v=>upd("aptitude_score", v)} range={RANGES.aptitude_score}/>
              <FieldNumber label="Soft Skills" value={form.softskills_score} onChange={v=>upd("softskills_score", v)} range={RANGES.softskills_score}/>
            </div>
          </div>

          {/* threshold */}
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500 mb-2">Decision Threshold</div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={RANGES.threshold[0]}
                max={RANGES.threshold[1]}
                step={RANGES.threshold[2]}
                value={form.threshold}
                onChange={(e)=>upd("threshold", e.target.value)}
                className="w-full"
              />
              <input
                type="number"
                step={0.05}
                min={0.1}
                max={0.9}
                value={form.threshold}
                onChange={(e)=>upd("threshold", e.target.value)}
                className="w-20 rounded-xl border px-3 py-2"
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">Higher threshold → more conservative “Likely Placed” decisions.</div>
          </div>

          {/* actions */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={submit}
              disabled={busy || !valid}
              className={`rounded-xl px-4 py-2 text-white ${busy ? "bg-gray-600" : "bg-black hover:bg-gray-800"}`}
            >{busy ? "Predicting…" : "Predict"}</button>
            <button onClick={reset} disabled={busy} className="rounded-xl border px-4 py-2">Reset</button>
          </div>

          {err && <div className="rounded-xl border bg-red-50 border-red-200 text-red-700 p-3 text-sm">{err}</div>}
        </div>

        {/* result column */}
        <div className="rounded-2xl border bg-white p-5">
          {!out ? (
            <div className="text-sm text-gray-500">Run a prediction to see probability, label, and suggestions.</div>
          ) : (
            <div className="grid gap-5">
              {/* donut graph + headline */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border p-4">
                  <Donut value={out.proba} />
                </div>
                <div className="rounded-2xl border p-4 flex flex-col justify-center">
                  <div className="text-xs uppercase tracking-wide text-gray-500">Probability</div>
                  <div className="text-3xl font-extrabold">{(out.proba*100).toFixed(1)}%</div>
                  <div className="mt-2 text-sm">
                    Label:{" "}
                    <b className={`${out.label ? "text-emerald-700" : "text-amber-700"}`}>
                      {out.label ? "Likely Placed" : "Needs Improvement"}
                    </b>
                  </div>
                  <div className="mt-1 text-xs text-gray-500">Threshold = {form.threshold}</div>
                </div>
              </div>

              {/* key drivers (simple heuristics) */}
              <div className="rounded-2xl border p-4">
                <div className="text-sm font-semibold mb-2">Suggestions</div>
                <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                  {suggestions.length === 0 ? (
                    <li>Great profile. Maintain momentum and keep practicing interviews.</li>
                  ) : (
                    suggestions.map((s, i) => <li key={i}>{s}</li>)
                  )}
                </ul>
              </div>

              {/* echo inputs */}
              <div className="rounded-2xl border p-4">
                <div className="text-sm font-semibold mb-2">Inputs used</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                  <Echo label="CGPA" v={form.cgpa}/>
                  <Echo label="Projects" v={form.projects_count}/>
                  <Echo label="Internships" v={form.internships_count}/>
                  <Echo label="Coding" v={form.coding_contest_score}/>
                  <Echo label="Aptitude" v={form.aptitude_score}/>
                  <Echo label="Soft Skills" v={form.softskills_score}/>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- subcomponents ---------- */

function FieldNumber({ label, value, onChange, range }) {
  const [min, max, step] = range;
  return (
    <label className="block">
      <div className="text-sm text-gray-700">{label}</div>
      <div className="mt-1 grid grid-cols-[1fr_auto] gap-2 items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number.isNaN(value) || value === "" ? 0 : value}
          onChange={(e)=>onChange(Number(e.target.value))}
          className="w-full"
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e)=>onChange(e.target.value)}
          className="w-24 rounded-xl border px-3 py-2"
        />
      </div>
      <div className="mt-1 text-xs text-gray-500">Range: {min} – {max}</div>
    </label>
  );
}

function Echo({ label, v }) {
  return (
    <div className="rounded-xl border bg-gray-50 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-gray-500">{label}</div>
      <div className="font-medium">{v}</div>
    </div>
  );
}

// Simple donut gauge (no libs)
function Donut({ value = 0 }) {
  const pct = Math.max(0, Math.min(1, Number(value) || 0));
  const size = 140;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct);
  const color = pct >= 0.7 ? "#059669" : pct >= 0.5 ? "#2563eb" : "#f59e0b";

  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} className="block">
      <defs>
        <linearGradient id="g1" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.8" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      <circle cx={size/2} cy={size/2} r={r} fill="white" />
      <circle cx={size/2} cy={size/2} r={r} stroke="#e5e7eb" strokeWidth={stroke} fill="none" />
      <circle
        cx={size/2} cy={size/2} r={r}
        stroke="url(#g1)" strokeWidth={stroke} fill="none"
        strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={offset}
        transform={`rotate(-90 ${size/2} ${size/2})`}
      />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
        {(pct*100).toFixed(0)}%
      </text>
      <text x="50%" y="64%" dominantBaseline="middle" textAnchor="middle" fontSize="10" fill="#64748b">
        readiness
      </text>
    </svg>
  );
}
