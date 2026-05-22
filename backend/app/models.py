"""Pydantic data models for the Decision AI domain."""

from __future__ import annotations

import time
import uuid
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


class CriterionType(str, Enum):
    """Whether a higher raw score is desirable (benefit) or undesirable (cost)."""

    BENEFIT = "benefit"
    COST = "cost"


class Criterion(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    weight: float = Field(..., gt=0, description="Relative importance; normalized internally.")
    type: CriterionType = CriterionType.BENEFIT
    description: str = ""


class Option(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = ""
    # Raw 0-10 scores keyed by criterion name.
    scores: Dict[str, float] = Field(default_factory=dict)

    @field_validator("scores")
    @classmethod
    def _clamp_scores(cls, value: Dict[str, float]) -> Dict[str, float]:
        return {k: max(0.0, min(10.0, float(v))) for k, v in value.items()}


class DecisionInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    domain: str = Field(..., min_length=1)
    context: str = Field("", max_length=4000)
    criteria: List[Criterion] = Field(..., min_length=1)
    options: List[Option] = Field(..., min_length=2)
    use_llm: bool = True

    @field_validator("options")
    @classmethod
    def _require_distinct_options(cls, value: List[Option]) -> List[Option]:
        names = [o.name.strip().lower() for o in value]
        if len(names) != len(set(names)):
            raise ValueError("Option names must be unique.")
        return value


# ---- Analysis result models ----


class CriterionContribution(BaseModel):
    criterion: str
    weight: float
    raw_score: float
    normalized: float
    contribution: float  # weight * normalized, in points (0-100 scale)


class OptionResult(BaseModel):
    name: str
    description: str
    total_score: float  # 0-100
    rank: int
    contributions: List[CriterionContribution]


class Narrative(BaseModel):
    source: str  # "llm" or "heuristic"
    summary: str
    recommendation: str
    key_risks: List[str]
    considerations: List[str]


class AnalysisResult(BaseModel):
    ranking: List[OptionResult]
    winner: str
    confidence: float  # 0-100, margin of victory over runner-up
    decisive_criteria: List[str]
    narrative: Optional[Narrative] = None


class Decision(DecisionInput):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex[:12])
    created_at: float = Field(default_factory=time.time)
    analysis: Optional[AnalysisResult] = None
