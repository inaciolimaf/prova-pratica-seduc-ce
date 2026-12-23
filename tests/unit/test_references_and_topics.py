import json
from pathlib import Path

import pytest

from api.core.errors import AppError
from api.modules.catalog import (
    ReferenceDto,
    SubjectDto,
    allowed_references,
    cite,
    load_references,
    resolve_topic,
)
from api.modules.catalog.references.load import ReferenceBook

SUBJECTS = (
    SubjectDto(name="Matemática", themes2018=["Frações", "Funções"], syllabus2026=["Álgebra"]),
    SubjectDto(name="Biologia", themes2018=["Célula"], syllabus2026=[]),
)
COMMON = (ReferenceDto(id="bncc", citation="BNCC."),)
BOOK = ReferenceBook(
    common=COMMON,
    subjects={"Matemática": (ReferenceDto(id="iezzi", citation="IEZZI."),)},
)


def _write(path: Path, data: dict[str, object]) -> Path:
    path.write_text(json.dumps(data), encoding="utf-8")
    return path


def test_references_load_from_the_file_and_keep_their_order(tmp_path: Path) -> None:
    book = load_references(
        _write(
            tmp_path / "r.json",
            {"_comment": "ignored", "common": [{"id": "a", "citation": "A."}], "subjects": {"X": []}},
        )
    )
    assert [item.id for item in book.common] == ["a"]
    assert book.subjects == {"X": ()}


def test_a_repeated_reference_id_stops_the_startup(tmp_path: Path) -> None:
    file = _write(
        tmp_path / "r.json",
        {"common": [{"id": "a", "citation": "A."}], "subjects": {"X": [{"id": "a", "citation": "B."}]}},
    )
    with pytest.raises(ValueError, match="repeats a reference id"):
        load_references(file)


def test_a_topic_resolves_from_its_list_and_keeps_its_position() -> None:
    topic = resolve_topic(SUBJECTS, "Matemática", "t2018", 1)
    assert (topic.subject, topic.kind, topic.index, topic.text) == ("Matemática", "t2018", 1, "Funções")
    assert resolve_topic(SUBJECTS, "Matemática", "p2026", 0).text == "Álgebra"


@pytest.mark.parametrize(
    ("subject", "kind", "index", "problem"),
    [
        ("Culinária", "t2018", 0, "subject-not-found"),
        ("Matemática", "t2018", 2, "topic-not-found"),
        ("Matemática", "t2018", -1, "topic-not-found"),
        ("Biologia", "p2026", 0, "topic-not-found"),
    ],
)
def test_an_unknown_topic_is_a_404_in_portuguese(subject: str, kind: str, index: int, problem: str) -> None:
    with pytest.raises(AppError) as raised:
        resolve_topic(SUBJECTS, subject, kind, index)  # type: ignore[arg-type]
    assert raised.value.status_code == 404
    assert raised.value.kind == problem
    assert raised.value.detail


def test_a_subject_may_cite_the_common_references_and_its_own() -> None:
    assert [item.id for item in allowed_references(SUBJECTS, BOOK, "Matemática")] == ["bncc", "iezzi"]
    assert [item.id for item in allowed_references(SUBJECTS, BOOK, "Biologia")] == ["bncc"]
    with pytest.raises(AppError):
        allowed_references(SUBJECTS, BOOK, "Culinária")


def test_cite_keeps_only_allowed_ids_in_order_without_repeats() -> None:
    allowed = allowed_references(SUBJECTS, BOOK, "Matemática")
    chosen = cite(allowed, ["iezzi", "nao-existe", "bncc", "iezzi"])
    assert [item.id for item in chosen] == ["iezzi", "bncc"]
    assert cite(allowed, []) == []


def test_a_subject_key_that_the_catalog_does_not_have_is_refused_at_startup() -> None:
    from api.modules.catalog import ReferenceBook, check_reference_subjects

    book = ReferenceBook(common=(), subjects={"Lingua Inglesa": ()})
    with pytest.raises(ValueError, match="Lingua Inglesa"):
        check_reference_subjects(book, ["Língua Inglesa"])
    check_reference_subjects(ReferenceBook(common=(), subjects={"Física": ()}), ["Física"])
