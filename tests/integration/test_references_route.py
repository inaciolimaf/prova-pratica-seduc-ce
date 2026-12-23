import pytest

from tests.integration.support import MakeClient

pytestmark = pytest.mark.integration


async def test_a_subject_lists_the_common_references_and_its_own(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get("/api/subjects/Matemática/references")
    assert response.status_code == 200
    ids = [item["id"] for item in response.json()]
    assert ids[:5] == ["bncc", "dcrc", "libaneo-didatica", "freire-autonomia", "luckesi-avaliacao"]
    assert ids[5:] == ["iezzi-fundamentos", "lima-matematica-em"]
    assert set(response.json()[0]) == {"id", "citation"}


async def test_a_subject_without_its_own_references_gets_the_common_ones(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get(
            "/api/subjects/Atendimento%20Educacional%20Especializado%20(AEE)/references"
        )
    assert response.status_code == 200
    assert len(response.json()) == 5 + 3


async def test_an_unknown_subject_has_no_references(make_client: MakeClient) -> None:
    async with make_client(None) as client:
        response = await client.get("/api/subjects/Culinária/references")
    assert response.status_code == 404
    assert response.json()["type"] == "subject-not-found"
