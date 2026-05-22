"""Persistence for decisions.

Two interchangeable backends, selected at import time:

- SQL (SQLAlchemy) when ``DATABASE_URL`` is set — used in production (e.g. Render
  Postgres) so data survives restarts and redeploys.
- JSON file otherwise — zero-config local default.

Both expose the same functions: ``save``, ``get``, ``list_all``, ``delete``.
"""

from __future__ import annotations

import json
import os
import threading
from typing import Dict, List, Optional

from .models import Decision

DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()


# --------------------------------------------------------------------------- #
# JSON file backend
# --------------------------------------------------------------------------- #
_LOCK = threading.Lock()
_DATA_PATH = os.environ.get(
    "DECISION_AI_DATA",
    os.path.join(os.path.dirname(__file__), "..", "data", "decisions.json"),
)


def _json_load_all() -> Dict[str, dict]:
    if not os.path.exists(_DATA_PATH):
        return {}
    try:
        with open(_DATA_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return {}


def _json_write_all(data: Dict[str, dict]) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(_DATA_PATH)), exist_ok=True)
    tmp = _DATA_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, _DATA_PATH)


def _json_save(decision: Decision) -> Decision:
    with _LOCK:
        data = _json_load_all()
        data[decision.id] = decision.model_dump(mode="json")
        _json_write_all(data)
    return decision


def _json_get(decision_id: str) -> Optional[Decision]:
    raw = _json_load_all().get(decision_id)
    return Decision.model_validate(raw) if raw else None


def _json_list_all() -> List[Decision]:
    decisions = [Decision.model_validate(v) for v in _json_load_all().values()]
    decisions.sort(key=lambda d: d.created_at, reverse=True)
    return decisions


def _json_delete(decision_id: str) -> bool:
    with _LOCK:
        data = _json_load_all()
        if decision_id in data:
            del data[decision_id]
            _json_write_all(data)
            return True
    return False


# --------------------------------------------------------------------------- #
# SQL backend (lazy — only built when DATABASE_URL is set)
# --------------------------------------------------------------------------- #
def _normalize_url(url: str) -> str:
    # Render/Heroku hand out postgres:// ; SQLAlchemy 2.x wants an explicit driver.
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


def _build_sql_backend():
    from sqlalchemy import (
        JSON,
        Column,
        Float,
        MetaData,
        String,
        Table,
        create_engine,
        delete as sa_delete,
        insert,
        select,
    )

    engine = create_engine(_normalize_url(DATABASE_URL), pool_pre_ping=True)
    metadata = MetaData()
    decisions = Table(
        "decisions",
        metadata,
        Column("id", String(32), primary_key=True),
        Column("created_at", Float, index=True),
        Column("data", JSON),
    )
    metadata.create_all(engine)

    def sql_save(decision: Decision) -> Decision:
        payload = decision.model_dump(mode="json")
        with engine.begin() as conn:
            conn.execute(sa_delete(decisions).where(decisions.c.id == decision.id))
            conn.execute(
                insert(decisions).values(
                    id=decision.id, created_at=decision.created_at, data=payload
                )
            )
        return decision

    def sql_get(decision_id: str) -> Optional[Decision]:
        with engine.connect() as conn:
            row = conn.execute(
                select(decisions.c.data).where(decisions.c.id == decision_id)
            ).first()
        return Decision.model_validate(row[0]) if row else None

    def sql_list_all() -> List[Decision]:
        with engine.connect() as conn:
            rows = conn.execute(
                select(decisions.c.data).order_by(decisions.c.created_at.desc())
            ).all()
        return [Decision.model_validate(r[0]) for r in rows]

    def sql_delete(decision_id: str) -> bool:
        with engine.begin() as conn:
            result = conn.execute(sa_delete(decisions).where(decisions.c.id == decision_id))
        return (result.rowcount or 0) > 0

    return sql_save, sql_get, sql_list_all, sql_delete


# --------------------------------------------------------------------------- #
# Backend selection
# --------------------------------------------------------------------------- #
if DATABASE_URL:
    try:
        save, get, list_all, delete = _build_sql_backend()
        BACKEND = "sql"
    except Exception as exc:  # pragma: no cover - misconfig safety net
        print(f"[storage] SQL backend unavailable ({exc}); falling back to JSON file.")
        save, get, list_all, delete = _json_save, _json_get, _json_list_all, _json_delete
        BACKEND = "json"
else:
    save, get, list_all, delete = _json_save, _json_get, _json_list_all, _json_delete
    BACKEND = "json"
