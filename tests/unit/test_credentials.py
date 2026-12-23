"""Passwords and session tokens: the production hash parameters, the stored token form, the verification."""

import hashlib

from api.modules.auth import credentials


def test_production_hash_parameters_are_the_strong_ones() -> None:
    assert credentials.PRODUCTION_PARAMETERS == {"time_cost": 3, "memory_cost": 65536, "parallelism": 4}


def test_a_password_verifies_against_its_own_hash_only() -> None:
    stored = credentials.password_hash_of("senha-boa-123")
    assert credentials.password_matches("senha-boa-123", stored)
    assert not credentials.password_matches("senha-errada", stored)


def test_a_malformed_stored_hash_never_verifies() -> None:
    assert not credentials.password_matches("qualquer", "isto-nao-e-um-hash")


async def test_the_async_helpers_hash_and_check() -> None:
    stored = await credentials.hash_password("senha-boa-123")
    assert await credentials.check_password("senha-boa-123", stored)
    assert not await credentials.check_password("outra", stored)


def test_a_token_is_random_and_long_enough_to_guess_never() -> None:
    first, second = credentials.new_token(), credentials.new_token()
    assert first != second
    assert len(first) >= 40


def test_the_stored_form_of_a_token_is_its_sha256() -> None:
    token = "token-de-teste"
    assert credentials.token_hash(token) == hashlib.sha256(token.encode()).hexdigest()
    assert len(credentials.token_hash(token)) == 64
