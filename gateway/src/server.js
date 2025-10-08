// TOP of file
import express from "express";
import cors from "cors";
import multer from "multer";
import fetch, { FormData, Blob } from "node-fetch"; // <-- add this for Node < 18

const app = express();
app.use(cors());
app.use(express.json());
const upload = multer();

// helpful root and health
app.get("/", (_req, res) => res.json({ ok: true, service: "gateway" }));

const ML_BASE = process.env.ML_BASE || "http://localhost:8001";

app.get("/api/health", async (_req, res) => {
  try {
    const r = await fetch(`${ML_BASE}/ml/health`);
    const j = await r.json();
    return res.json({ ok: true, ml: j });
  } catch (e) {
    console.error("HEALTH ERROR:", e);
    return res.status(500).json({ ok: false, error: String(e) });
  }
});

app.post("/api/train", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok:false, error:"No file uploaded (field name must be 'file')." });

    const form = new FormData();
    form.append("file", new Blob([req.file.buffer]), req.file.originalname || "data.csv");

    const r = await fetch(`${ML_BASE}/ml/train`, { method: "POST", body: form });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) {
      console.error("TRAIN ERROR from ML:", j);
      return res.status(400).json(j);
    }
    return res.json(j);
  } catch (e) {
    console.error("TRAIN ERROR:", e);
    return res.status(500).json({ ok:false, error:String(e) });
  }
});

app.post("/api/predict", async (req, res) => {
  try {
    const r = await fetch(`${ML_BASE}/ml/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) {
      console.error("PREDICT ERROR from ML:", j);
      return res.status(400).json(j);
    }
    return res.json(j);
  } catch (e) {
    console.error("PREDICT ERROR:", e);
    return res.status(500).json({ ok:false, error:String(e) });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Gateway listening on http://localhost:${PORT}`));
