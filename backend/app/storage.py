"""Simple JSON-file backed store for decisions.

Good enough for a single-instance MVP; data survives process restarts within the
container. Not concurrency-safe across processes.
"""

from __future__ import annotations

import json
import os
import threading
from typing import Dict, List, Optional

from .models import Decision

_LOCK = threading.Lock()
_DATA_PATH = os.environ.get(
    "DECISION_AI_DATA",
    os.path.join(os.path.dirname(__file__), "..", "data", "decisions.json"),
)


def _ensure_dir() -> None:
    os.makedirs(os.path.dirname(os.path.abspath(_DATA_PATH)), exist_ok=True)


def _load_all() -> Dict[str, dict]:
    if not os.path.exists(_DATA_PATH):
        return {}
    try:
        with open(_DATA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}


def _write_all(data: Dict[str, dict]) -> None:
    _ensure_dir()
    tmp = _DATA_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, _DATA_PATH)


def save(decision: Decision) -> Decision:
    with _LOCK:
        data = _load_all()
        data[decision.id] = decision.model_dump(mode="json")
        _write_all(data)
    return decision


def get(decision_id: str) -> Optional[Decision]:
    data = _load_all()
    raw = data.get(decision_id)
    return Decision.model_validate(raw) if raw else None


def list_all() -> List[Decision]:
    data = _load_all()
    decisions = [Decision.model_validate(v) for v in data.values()]
    decisions.sort(key=lambda d: d.created_at, reverse=True)
    return decisions


def delete(decision_id: str) -> bool:
    with _LOCK:
        data = _load_all()
        if decision_id in data:
            del data[decision_id]
            _write_all(data)
            return True
    return False
