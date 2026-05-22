"""LLM layer: qualitative narrative on top of the deterministic scoring.

Uses the Anthropic Claude API when an API key is available, and falls back to a
deterministic heuristic narrative (built from the scoring output) otherwise, so
the app is fully functional offline.
"""

from __future__ import annotations

import os
from typing import List

from pydantic import BaseModel, Field

from .models import AnalysisResult, DecisionInput, Narrative

MODEL = "claude-opus-4-7"

SYSTEM_PROMPT = """\
당신은 기업 경영진을 보조하는 의사결정 분석 전문가입니다. \
정량적 다기준 의사결정 분석(MCDA) 결과가 주어지면, 경영진이 빠르게 이해하고 \
실행할 수 있도록 핵심을 짚어 설명합니다.

원칙:
- 점수와 순위는 이미 계산되어 주어지므로 숫자를 다시 계산하지 마세요.
- 1위 대안이 왜 우위인지, 결정적 기준(가중치×점수 기여가 큰 항목)을 근거로 설명합니다.
- 근소한 차이(낮은 confidence)면 그 불확실성을 분명히 언급합니다.
- 리스크는 비용형 기준에서 점수가 나쁘거나, 1·2위 격차가 작은 데서 찾습니다.
- 한국어로, 경영 보고에 맞는 간결하고 단정적인 톤으로 작성합니다. 과장·군더더기 금지."""


class _LLMNarrative(BaseModel):
    """Schema the model fills. `source` is added by us, not the model."""

    summary: str = Field(..., description="2-3문장 경영 요약")
    recommendation: str = Field(..., description="권고안과 그 핵심 근거")
    key_risks: List[str] = Field(..., description="주요 리스크 2-4개")
    considerations: List[str] = Field(..., description="추가 고려/후속 검토 사항 2-4개")


def _build_user_content(decision: DecisionInput, analysis: AnalysisResult) -> str:
    lines = [
        f"## 의사결정: {decision.title}",
        f"도메인: {decision.domain}",
    ]
    if decision.context:
        lines.append(f"배경: {decision.context}")
    lines.append("\n## 평가 기준 (가중치 정규화 전 / 유형)")
    for c in decision.criteria:
        lines.append(f"- {c.name}: 가중치 {c.weight}, 유형 {c.type.value}")
    lines.append("\n## 정량 분석 결과 (0-100점)")
    lines.append(f"1위(권고): {analysis.winner}  |  1·2위 격차: {analysis.confidence}점")
    lines.append(f"결정적 기준: {', '.join(analysis.decisive_criteria) or '없음'}")
    lines.append("\n순위:")
    for r in analysis.ranking:
        top_contrib = ", ".join(
            f"{c.criterion}({c.contribution})" for c in r.contributions[:3]
        )
        lines.append(f"  {r.rank}. {r.name} — {r.total_score}점 (기여 상위: {top_contrib})")
    lines.append("\n위 결과를 경영진에게 보고하는 분석을 작성하세요.")
    return "\n".join(lines)


def _heuristic_narrative(decision: DecisionInput, analysis: AnalysisResult) -> Narrative:
    winner = analysis.ranking[0]
    decisive = ", ".join(analysis.decisive_criteria) or "주요 기준"

    if analysis.confidence >= 10:
        margin_note = f"2위와 {analysis.confidence}점 차로 비교적 뚜렷한 우위입니다."
    elif analysis.confidence > 0:
        margin_note = (
            f"다만 2위와 격차가 {analysis.confidence}점에 불과해 우위가 근소합니다. "
            "가중치나 점수 가정에 민감하므로 재검토를 권장합니다."
        )
    else:
        margin_note = "선두 대안 간 점수가 동률에 가까워 단일 추천이 어렵습니다."

    summary = (
        f"'{decision.title}' 분석 결과 '{winner.name}'이(가) {winner.total_score}점으로 "
        f"가장 높게 평가되었습니다. {margin_note}"
    )
    recommendation = (
        f"'{winner.name}'을(를) 우선 대안으로 권고합니다. {decisive} 항목에서의 강점이 "
        "종합 점수를 견인했습니다."
    )

    # Risks: cost-type criteria where the winner scored poorly (high raw cost).
    cost_names = {c.name for c in decision.criteria if c.type.value == "cost"}
    winner_scores = next(o for o in decision.options if o.name == winner.name).scores
    risks: List[str] = []
    for name in cost_names:
        if winner_scores.get(name, 0) >= 7:
            risks.append(f"'{name}' 부담이 큽니다(점수 {winner_scores[name]}/10). 완화 방안 필요.")
    if analysis.confidence < 10:
        risks.append("선두 대안 간 격차가 작아 가정 변화에 결과가 뒤집힐 수 있습니다.")
    if not risks:
        risks.append("두드러진 정량 리스크는 없으나, 실행 단계의 비정량 리스크는 별도 점검이 필요합니다.")

    considerations = [
        "가중치가 조직 우선순위를 정확히 반영하는지 경영진 합의로 재확인하세요.",
        f"하위 대안({analysis.ranking[-1].name})을 배제할 정성적 사유가 있는지 검토하세요.",
    ]
    return Narrative(
        source="heuristic",
        summary=summary,
        recommendation=recommendation,
        key_risks=risks,
        considerations=considerations,
    )


def generate_narrative(decision: DecisionInput, analysis: AnalysisResult) -> Narrative:
    if not decision.use_llm or not os.environ.get("ANTHROPIC_API_KEY"):
        return _heuristic_narrative(decision, analysis)

    try:
        import anthropic  # lazy import; optional dependency
    except ImportError:
        return _heuristic_narrative(decision, analysis)

    try:
        client = anthropic.Anthropic()
        response = client.messages.parse(
            model=MODEL,
            max_tokens=2048,
            thinking={"type": "adaptive"},
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=[{"role": "user", "content": _build_user_content(decision, analysis)}],
            output_format=_LLMNarrative,
        )
        parsed = response.parsed_output
        if parsed is None:
            return _heuristic_narrative(decision, analysis)
        return Narrative(
            source="llm",
            summary=parsed.summary,
            recommendation=parsed.recommendation,
            key_risks=parsed.key_risks,
            considerations=parsed.considerations,
        )
    except Exception:
        # Any API/network/parse failure degrades gracefully to the heuristic.
        return _heuristic_narrative(decision, analysis)
