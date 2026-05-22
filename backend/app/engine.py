"""Deterministic multi-criteria decision analysis (MCDA) engine.

Implements a transparent weighted-scoring model. Each option is scored 0-10 on
every criterion. Benefit criteria reward high scores; cost criteria reward low
scores. Weights are normalized so importance is relative, and the final score is
expressed on a 0-100 scale so results are easy to read for non-technical users.
"""

from __future__ import annotations

from typing import Dict, List

from .models import (
    AnalysisResult,
    Criterion,
    CriterionContribution,
    CriterionType,
    DecisionInput,
    Option,
    OptionResult,
)


def normalize_weights(criteria: List[Criterion]) -> Dict[str, float]:
    total = sum(c.weight for c in criteria)
    if total <= 0:
        # Fall back to equal weighting rather than dividing by zero.
        equal = 1.0 / len(criteria)
        return {c.name: equal for c in criteria}
    return {c.name: c.weight / total for c in criteria}


def _normalized_value(raw: float, ctype: CriterionType) -> float:
    """Map a 0-10 raw score to a 0-1 desirability value."""
    raw = max(0.0, min(10.0, raw))
    if ctype is CriterionType.COST:
        return (10.0 - raw) / 10.0
    return raw / 10.0


def _score_option(option: Option, criteria: List[Criterion], weights: Dict[str, float]) -> OptionResult:
    contributions: List[CriterionContribution] = []
    total = 0.0
    for c in criteria:
        raw = float(option.scores.get(c.name, 0.0))
        norm = _normalized_value(raw, c.type)
        contribution = weights[c.name] * norm * 100.0
        total += contribution
        contributions.append(
            CriterionContribution(
                criterion=c.name,
                weight=round(weights[c.name], 4),
                raw_score=round(raw, 2),
                normalized=round(norm, 4),
                contribution=round(contribution, 2),
            )
        )
    contributions.sort(key=lambda x: x.contribution, reverse=True)
    return OptionResult(
        name=option.name,
        description=option.description,
        total_score=round(total, 2),
        rank=0,  # assigned after all options are scored
        contributions=contributions,
    )


def analyze(decision: DecisionInput) -> AnalysisResult:
    weights = normalize_weights(decision.criteria)
    results = [_score_option(o, decision.criteria, weights) for o in decision.options]
    results.sort(key=lambda r: r.total_score, reverse=True)
    for i, r in enumerate(results, start=1):
        r.rank = i

    winner = results[0]
    runner_up_score = results[1].total_score if len(results) > 1 else 0.0
    confidence = round(winner.total_score - runner_up_score, 2)

    # Decisive criteria: those contributing most to the winner's lead.
    decisive = [c.criterion for c in winner.contributions[:3] if c.contribution > 0]

    return AnalysisResult(
        ranking=results,
        winner=winner.name,
        confidence=max(0.0, confidence),
        decisive_criteria=decisive,
    )
