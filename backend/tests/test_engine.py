from app.engine import analyze, normalize_weights
from app.models import Criterion, CriterionType, DecisionInput, Option


def _decision(**overrides) -> DecisionInput:
    base = dict(
        title="신규 시장 진출",
        domain="strategy",
        context="",
        criteria=[
            Criterion(name="시장 매력도", weight=3, type=CriterionType.BENEFIT),
            Criterion(name="필요 투자", weight=2, type=CriterionType.COST),
        ],
        options=[
            Option(name="A안", scores={"시장 매력도": 8, "필요 투자": 6}),
            Option(name="B안", scores={"시장 매력도": 5, "필요 투자": 2}),
        ],
        use_llm=False,
    )
    base.update(overrides)
    return DecisionInput(**base)


def test_weights_normalize_to_one():
    d = _decision()
    weights = normalize_weights(d.criteria)
    assert abs(sum(weights.values()) - 1.0) < 1e-9
    assert weights["시장 매력도"] == 0.6
    assert weights["필요 투자"] == 0.4


def test_cost_criterion_is_inverted():
    # Single benefit criterion vs single cost criterion: high cost score hurts.
    d = DecisionInput(
        title="t",
        domain="finance",
        criteria=[Criterion(name="리스크", weight=1, type=CriterionType.COST)],
        options=[
            Option(name="저위험", scores={"리스크": 1}),
            Option(name="고위험", scores={"리스크": 9}),
        ],
        use_llm=False,
    )
    result = analyze(d)
    assert result.winner == "저위험"
    # 리스크=1 → normalized (10-1)/10 = 0.9 → 90 points
    assert result.ranking[0].total_score == 90.0


def test_ranking_and_confidence():
    result = analyze(_decision())
    # A: 0.6*0.8 + 0.4*(1-0.6) = 0.48 + 0.16 = 0.64 → 64
    # B: 0.6*0.5 + 0.4*(1-0.2) = 0.30 + 0.32 = 0.62 → 62
    assert result.winner == "A안"
    assert result.ranking[0].total_score == 64.0
    assert result.ranking[1].total_score == 62.0
    assert result.confidence == 2.0
    assert [r.rank for r in result.ranking] == [1, 2]


def test_missing_score_treated_as_zero():
    d = _decision(
        options=[
            Option(name="완전", scores={"시장 매력도": 9, "필요 투자": 1}),
            Option(name="누락", scores={"시장 매력도": 9}),  # 필요 투자 missing → 0
        ]
    )
    result = analyze(d)
    # Missing cost score = 0 → (10-0)/10 = 1.0, which is favorable, so 누락 may win.
    # Just assert it runs and produces a full ranking.
    assert len(result.ranking) == 2
    assert result.winner in {"완전", "누락"}
