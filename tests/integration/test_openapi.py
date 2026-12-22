import pytest

from api.core.main import create_app

# Drives the application in-process through its routes: left out of `make test-unit`.
pytestmark = pytest.mark.integration


def test_openapi_lists_the_contract_with_camel_case_fields() -> None:
    spec = create_app(None).openapi()
    assert set(spec["paths"]) >= {
        "/health",
        "/api/subjects",
        "/api/stats-2018",
        "/api/panel/plan-review",
        "/api/panel/questions",
        "/api/panel/evaluation",
        "/api/panel/evaluation-prompt",
    }
    evaluation = spec["components"]["schemas"]["EvaluationDto"]["properties"]
    assert {
        "offTopic",
        "eliminationAlert",
        "pedagogicalTotal",
        "specificTotal",
        "score",
        "nextRehearsal",
    } <= set(evaluation)
