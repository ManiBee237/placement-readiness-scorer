from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd, io, os, joblib
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
)

app = FastAPI(title="Placement Readiness ML")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Define features (keep them practical and easy to collect)
FEATURES = [
    "cgpa",                # e.g., 6.0–10.0
    "projects_count",      # number of projects
    "internships_count",   # internships done
    "coding_contest_score",# normalized 0–100
    "aptitude_score",      # normalized 0–100
    "softskills_score"     # normalized 0–100
]
TARGET = "placed"          # 1 = likely to get placed, 0 = not yet

MODEL_PATH = "model.joblib"

class PredictBody(BaseModel):
    cgpa: float
    projects_count: int
    internships_count: int
    coding_contest_score: float
    aptitude_score: float
    softskills_score: float
    threshold: float = 0.5

def build_pipeline():
    return Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000))
    ])

@app.get("/ml/health")
def health():
    ok = os.path.exists(MODEL_PATH)
    return {"ok": True, "modelReady": ok}

@app.post("/ml/train")
async def train(file: UploadFile = File(...), test_size: float = 0.2):
    raw = await file.read()
    df = pd.read_csv(io.BytesIO(raw))

    # Basic column check
    for c in FEATURES + [TARGET]:
        if c not in df.columns:
            return {"ok": False, "error": f"Missing column: {c}"}

    X = df[FEATURES]
    y = df[TARGET].astype(int)

    # Guard against single-class data
    if y.nunique() < 2:
        return {"ok": False, "error": "Need at least 2 classes in 'placed' column."}

    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=test_size, random_state=42, stratify=y)
    pipe = build_pipeline()
    pipe.fit(Xtr, ytr)

    ypred = pipe.predict(Xte)
    yproba = pipe.predict_proba(Xte)[:, 1]

    metrics = {
        "accuracy": float(accuracy_score(yte, ypred)),
        "precision": float(precision_score(yte, ypred, zero_division=0)),
        "recall": float(recall_score(yte, ypred, zero_division=0)),
        "f1": float(f1_score(yte, ypred, zero_division=0)),
        "roc_auc": float(roc_auc_score(yte, yproba))
    }

    joblib.dump({"model": pipe, "features": FEATURES}, MODEL_PATH)
    return {"ok": True, "metrics": metrics, "modelInfo": {"features": FEATURES, "samples": int(len(df))}}

@app.post("/ml/predict")
def predict(body: PredictBody):
    if not os.path.exists(MODEL_PATH):
        return {"ok": False, "error": "Model not trained yet."}
    bundle = joblib.load(MODEL_PATH)
    pipe = bundle["model"]

    row = [[
        body.cgpa, body.projects_count, body.internships_count,
        body.coding_contest_score, body.aptitude_score, body.softskills_score
    ]]
    proba = float(pipe.predict_proba(row)[0, 1])
    label = int(proba >= body.threshold)
    return {"ok": True, "proba": proba, "label": label}
