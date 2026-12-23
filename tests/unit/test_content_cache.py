import asyncio
import os
from pathlib import Path

import pytest

from api.infra.cache import ContentCache, content_key


def test_a_key_is_the_feature_and_the_sha1_of_its_parts() -> None:
    key = content_key("study", "Matemática", "t2018", "0", "guide-v1")
    assert key.startswith("study/")
    assert len(key) == len("study/") + 40
    assert content_key("study", "Matemática", "t2018", "0", "guide-v1") == key


def test_changing_any_part_or_the_prompt_version_changes_the_key() -> None:
    base = content_key("study", "Matemática", "t2018", "0", "guide-v1")
    assert content_key("study", "Matemática", "t2018", "1", "guide-v1") != base
    assert content_key("study", "Matemática", "p2026", "0", "guide-v1") != base
    assert content_key("study", "Matemática", "t2018", "0", "guide-v2") != base
    assert content_key("model-lesson", "Matemática", "t2018", "0", "guide-v1") != base


def test_an_item_is_written_and_read_back_and_a_missing_one_is_none(tmp_path: Path) -> None:
    cache = ContentCache(tmp_path / "nested" / "cache")
    assert cache.read("study/abc") is None
    cache.write("study/abc", '{"a": 1}')
    assert cache.read("study/abc") == '{"a": 1}'
    assert (tmp_path / "nested" / "cache" / "study" / "abc.json").is_file()


def test_no_temporary_file_is_left_behind(tmp_path: Path) -> None:
    ContentCache(tmp_path).write("study/abc", "x")
    assert sorted(p.name for p in (tmp_path / "study").iterdir()) == ["abc.json"]


def test_a_failed_write_leaves_nothing_and_raises(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    def broken_replace(source: str, target: Path) -> None:
        raise OSError("disk full")

    monkeypatch.setattr(os, "replace", broken_replace)
    with pytest.raises(OSError, match="disk full"):
        ContentCache(tmp_path).write("study/abc", "x")
    assert list((tmp_path / "study").iterdir()) == []


async def test_concurrent_requests_for_one_key_run_the_generation_once(tmp_path: Path) -> None:
    cache = ContentCache(tmp_path)
    calls: list[int] = []

    async def create() -> str:
        calls.append(1)
        await asyncio.sleep(0)
        return "item"

    first, second = await asyncio.gather(
        cache.get_or_create("study/k", create), cache.get_or_create("study/k", create)
    )
    assert first == second == "item"
    assert len(calls) == 1


async def test_a_failed_generation_stores_nothing_and_the_next_one_runs(tmp_path: Path) -> None:
    cache = ContentCache(tmp_path)

    async def failing() -> str:
        raise RuntimeError("model down")

    async def working() -> str:
        return "ok"

    with pytest.raises(RuntimeError):
        await cache.get_or_create("study/k", failing)
    assert cache.read("study/k") is None
    assert await cache.get_or_create("study/k", working) == "ok"


async def test_a_cached_item_is_returned_without_generating(tmp_path: Path) -> None:
    cache = ContentCache(tmp_path)
    cache.write("study/k", "stored")

    async def never() -> str:
        raise AssertionError("must not generate")

    assert await cache.get_or_create("study/k", never) == "stored"


def test_two_items_in_one_directory_are_both_kept(tmp_path: Path) -> None:
    cache = ContentCache(tmp_path)
    cache.write("study/a", "1")
    cache.write("study/b", "2")
    assert cache.read("study/a") == "1"
    assert cache.read("study/b") == "2"
