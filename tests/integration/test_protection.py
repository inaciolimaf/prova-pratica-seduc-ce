"""Every route of the API answers 401 without a session, except the two public ones (spec 03).

The test walks the application's own routes: a router added later is covered without changing this file.
"""

import re

import pytest

from api.core.main import create_app
from tests.integration.support import CSRF_HEADERS, MakeClient

pytestmark = pytest.mark.integration

#: The only routes of `/api` and `/health` that answer without a session.
PUBLIC = {("POST", "/api/auth/login"), ("GET", "/health")}


#: Operations of an OpenAPI path item. The OpenAPI document lists every router, however it is mounted.
METHODS = ("get", "post", "put", "patch", "delete")


def _api_routes() -> list[tuple[str, str]]:
    """(method, path) of every operation of the application, the interactive docs excluded (dev tooling)."""
    paths = create_app(None).openapi()["paths"]
    return [
        (method.upper(), path)
        for path, operations in paths.items()
        for method in operations
        if method in METHODS
    ]


def test_the_public_routes_are_exactly_the_sign_in_and_health() -> None:
    routes = _api_routes()
    assert {pair for pair in routes if pair in PUBLIC} == PUBLIC
    assert (
        len(routes) >= 23
    )  # the walk sees the whole API (23 operations today): an empty walk would pass vacuously


async def test_every_other_route_answers_401_without_a_session(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        for method, path in _api_routes():
            if (method, path) in PUBLIC:
                continue
            url = re.sub(r"\{[^}]+\}", "1", path)
            response = await client.request(method, url, headers=CSRF_HEADERS)
            assert response.status_code == 401, f"{method} {path} answered {response.status_code}"
            assert response.headers["content-type"] == "application/problem+json", f"{method} {path}"


async def test_the_public_sign_in_is_not_a_401_for_a_wrong_password(make_client: MakeClient) -> None:
    async with make_client(signed_in=False) as client:
        response = await client.post("/api/auth/login", json={"email": "x@ensaio.test", "password": "y" * 8})
    assert response.status_code == 401  # answered by the sign-in itself, not by the protection
    assert response.json()["type"] == "auth/login"
