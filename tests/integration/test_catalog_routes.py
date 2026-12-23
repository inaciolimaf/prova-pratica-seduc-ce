import json
from typing import Any

import pytest

from api.core.config import REPO_ROOT
from tests.integration.support import MakeClient

# Drives the application in-process through its routes: left out of `make test-unit`.
pytestmark = pytest.mark.integration


async def test_health(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def _source_file() -> dict[str, Any]:
    data: dict[str, Any] = json.loads(
        (REPO_ROOT / "data" / "themes-and-syllabus.json").read_text(encoding="utf-8")
    )
    return data


async def test_subjects_follow_the_file_order_and_camel_case(make_client: MakeClient) -> None:
    source = _source_file()
    async with make_client(None) as client:
        response = await client.get("/api/subjects")
    assert response.status_code == 200
    subjects = response.json()
    assert [s["name"] for s in subjects] == list(source)
    assert len(subjects) == 14
    first = subjects[0]
    assert set(first) == {"name", "themes2018", "syllabus2026"}
    assert first["themes2018"] == source[first["name"]]["t2018"]
    assert first["syllabus2026"] == source[first["name"]]["p2026"]
    without_2018 = [s["name"] for s in subjects if s["themes2018"] == []]
    assert without_2018 == [name for name, subject in source.items() if not subject["t2018"]]


async def test_stats_2018_has_thirteen_rows_with_camel_case(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get("/api/stats-2018")
    rows = response.json()
    assert len(rows) == 13
    assert rows[0] == {"subject": "Arte-Educação", "candidates": 101, "eliminatedPct": 5.9, "median": 22.0}
    assert {row["subject"] for row in rows} >= {"Matemática", "Língua Inglesa"}


async def test_unknown_route_answers_problem_json_in_portuguese(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get("/api/nao-existe")
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["detail"] == "Rota não encontrada."
    assert response.json()["title"] == "Não encontrado"


async def test_wrong_method_answers_problem_json_in_portuguese(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.post("/health")
    assert response.status_code == 405
    assert response.json()["detail"] == "Método não permitido para esta rota."


async def test_lifespan_starts_and_stops() -> None:
    from api.core.main import create_app

    app = create_app(None)
    async with app.router.lifespan_context(app):
        assert app.state.subjects
