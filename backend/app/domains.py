"""Preset criteria templates for each management decision domain.

These give users a sensible starting point per domain. Weights are defaults
(relative importance) and can be edited freely in the UI.
"""

from __future__ import annotations

from typing import Dict, List

from .models import Criterion, CriterionType


def _c(name: str, weight: float, ctype: CriterionType, description: str) -> Criterion:
    return Criterion(name=name, weight=weight, type=ctype, description=description)


DOMAIN_TEMPLATES: Dict[str, dict] = {
    "strategy": {
        "label": "전략/사업",
        "description": "신규 사업 진출, 시장 전략, 경쟁 포지셔닝 등 전략적 의사결정",
        "criteria": [
            _c("시장 매력도", 3, CriterionType.BENEFIT, "목표 시장의 규모와 성장성"),
            _c("경쟁 우위", 3, CriterionType.BENEFIT, "차별화 및 지속 가능한 경쟁력"),
            _c("전략 적합성", 2, CriterionType.BENEFIT, "핵심 역량 및 비전과의 정합성"),
            _c("실행 난이도", 2, CriterionType.COST, "실행 복잡도와 소요 시간 (높을수록 불리)"),
            _c("필요 투자", 2, CriterionType.COST, "초기 및 운영 투자 규모 (높을수록 불리)"),
            _c("리스크", 2, CriterionType.COST, "시장·규제·실행 리스크 (높을수록 불리)"),
        ],
    },
    "finance": {
        "label": "재무/투자",
        "description": "예산 배분, 투자 우선순위, 비용 절감 등 재무 의사결정",
        "criteria": [
            _c("기대 수익률(ROI)", 3, CriterionType.BENEFIT, "투자 대비 기대 수익"),
            _c("현금흐름 영향", 2, CriterionType.BENEFIT, "단기 현금흐름에 미치는 긍정적 영향"),
            _c("전략 정합성", 2, CriterionType.BENEFIT, "재무 전략·자본 배분 원칙과의 정합성"),
            _c("회수 기간", 2, CriterionType.COST, "투자 회수까지 걸리는 기간 (길수록 불리)"),
            _c("재무 리스크", 3, CriterionType.COST, "변동성·하방 리스크 (높을수록 불리)"),
            _c("필요 자본", 2, CriterionType.COST, "소요 자본 규모 (클수록 불리)"),
        ],
    },
    "hr": {
        "label": "인사/조직",
        "description": "채용, 조직 개편, 인력 배치 등 인사·조직 의사결정",
        "criteria": [
            _c("역량 적합성", 3, CriterionType.BENEFIT, "직무에 필요한 역량·스킬 부합도"),
            _c("문화 적합성", 2, CriterionType.BENEFIT, "조직 문화 및 가치와의 정합성"),
            _c("조직 영향", 2, CriterionType.BENEFIT, "팀 생산성·사기에 미치는 긍정적 영향"),
            _c("확장성", 2, CriterionType.BENEFIT, "향후 성장·역할 확대 가능성"),
            _c("소요 비용", 2, CriterionType.COST, "보상·교육 등 총비용 (높을수록 불리)"),
            _c("소요 기간", 2, CriterionType.COST, "충원·전환에 걸리는 시간 (길수록 불리)"),
        ],
    },
}


def list_domains() -> List[dict]:
    out = []
    for key, tpl in DOMAIN_TEMPLATES.items():
        out.append(
            {
                "key": key,
                "label": tpl["label"],
                "description": tpl["description"],
                "criteria": [c.model_dump() for c in tpl["criteria"]],
            }
        )
    return out
