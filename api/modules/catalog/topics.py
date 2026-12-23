"""Resolves a topic `{subject, kind, index}` and the references a subject may cite. Unknown: 404 in pt-BR."""

from api.core.errors import AppError
from api.modules.catalog.references.load import ReferenceBook
from api.modules.catalog.schemas import ReferenceDto, SubjectDto, TopicDto, TopicKind


def subject_or_404(subjects: tuple[SubjectDto, ...], name: str) -> SubjectDto:
    for subject in subjects:
        if subject.name == name:
            return subject
    raise AppError(
        status_code=404,
        title="Disciplina não encontrada",
        detail="Esta disciplina não existe no catálogo.",
        kind="subject-not-found",
    )


def resolve_topic(subjects: tuple[SubjectDto, ...], subject: str, kind: TopicKind, index: int) -> TopicDto:
    found = subject_or_404(subjects, subject)
    topics = found.themes2018 if kind == "t2018" else found.syllabus2026
    if not 0 <= index < len(topics):
        raise AppError(
            status_code=404,
            title="Tema não encontrado",
            detail="Este tema não existe nesta disciplina.",
            kind="topic-not-found",
        )
    return TopicDto(subject=subject, kind=kind, index=index, text=topics[index])


def allowed_references(
    subjects: tuple[SubjectDto, ...], book: ReferenceBook, subject: str
) -> tuple[ReferenceDto, ...]:
    """The common references and the subject's own: the only ids a generated item may cite."""
    subject_or_404(subjects, subject)
    return (*book.common, *book.subjects.get(subject, ()))


def cite(allowed: tuple[ReferenceDto, ...], ids: list[str]) -> list[ReferenceDto]:
    """The allowed references named by `ids`, in the order given, without repeats. Other ids are dropped."""
    by_id = {item.id: item for item in allowed}
    chosen: list[ReferenceDto] = []
    for reference_id in ids:
        item = by_id.get(reference_id)
        if item is not None and item not in chosen:
            chosen.append(item)
    return chosen
