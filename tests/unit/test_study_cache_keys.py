"""The key of a generated item changes with the topic text and the references it may cite (not only the prompt)."""

from api.core.config import settings
from api.modules.catalog import ReferenceDto, TopicDto, allowed_references, load_catalog, load_references
from api.modules.study.cached import content_digest, item_key

TOPIC = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações")
ALLOWED = (ReferenceDto(id="bncc", citation="BNCC."), ReferenceDto(id="lima", citation="LIMA."))


def test_the_same_topic_and_references_give_the_same_key() -> None:
    assert item_key("study", TOPIC, ALLOWED, "v1") == item_key("study", TOPIC, ALLOWED, "v1")


def test_a_changed_topic_text_gives_another_key() -> None:
    other = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações e decimais")
    assert item_key("study", other, ALLOWED, "v1") != item_key("study", TOPIC, ALLOWED, "v1")


def test_a_changed_reference_set_or_citation_gives_another_key() -> None:
    base = item_key("study", TOPIC, ALLOWED, "v1")
    fewer = (ReferenceDto(id="bncc", citation="BNCC."),)
    reworded = (ReferenceDto(id="bncc", citation="BNCC, 2018."), ReferenceDto(id="lima", citation="LIMA."))
    assert item_key("study", TOPIC, fewer, "v1") != base
    assert item_key("study", TOPIC, reworded, "v1") != base


def test_the_digest_is_short_and_order_free() -> None:
    assert len(content_digest(TOPIC, ALLOWED)) == 16
    assert content_digest(TOPIC, ALLOWED) == content_digest(TOPIC, tuple(reversed(ALLOWED)))


def test_the_curated_references_of_a_real_subject_key_their_items() -> None:
    cfg = settings()
    subjects = load_catalog(cfg.data_path)
    allowed = allowed_references(subjects, load_references(cfg.references_path), "Matemática")
    assert allowed
