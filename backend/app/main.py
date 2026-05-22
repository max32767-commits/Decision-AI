"""FastAPI app: Decision AI for enterprise management decisions."""

from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import engine, storage
from .domains import list_domains
from .llm import generate_narrative
from .models import AnalysisResult, Decision, DecisionInput

app = FastAPI(title="Decision AI", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "frontend")


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "llm": bool(os.environ.get("ANTHROPIC_API_KEY")),
        "storage": storage.BACKEND,
    }


@app.get("/api/domains")
def get_domains() -> list:
    return list_domains()


@app.post("/api/analyze", response_model=AnalysisResult)
def analyze(decision: DecisionInput) -> AnalysisResult:
    """Run the analysis without persisting (live preview)."""
    result = engine.analyze(decision)
    result.narrative = generate_narrative(decision, result)
    return result


@app.post("/api/decisions", response_model=Decision)
def create_decision(payload: DecisionInput) -> Decision:
    result = engine.analyze(payload)
    result.narrative = generate_narrative(payload, result)
    decision = Decision(**payload.model_dump(), analysis=result)
    return storage.save(decision)


@app.get("/api/decisions", response_model=list[Decision])
def list_decisions() -> list:
    return storage.list_all()


@app.get("/api/decisions/{decision_id}", response_model=Decision)
def get_decision(decision_id: str) -> Decision:
    decision = storage.get(decision_id)
    if decision is None:
        raise HTTPException(status_code=404, detail="Decision not found")
    return decision


@app.delete("/api/decisions/{decision_id}")
def delete_decision(decision_id: str) -> dict:
    if not storage.delete(decision_id):
        raise HTTPException(status_code=404, detail="Decision not found")
    return {"deleted": decision_id}


# Serve the frontend. Mounted last so /api routes take precedence.
if os.path.isdir(_FRONTEND_DIR):
    app.mount("/", StaticFiles(directory=_FRONTEND_DIR, html=True), name="frontend")
