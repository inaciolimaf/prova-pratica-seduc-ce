"""The prompts that are pinned as reviewed snapshots, built from fixed inputs. Shared by the golden tests and
`make golden-update` (`tests/golden/update.py`), so the file and the test always come from the same builder."""

from collections.abc import Callable

from api.modules.catalog import ReferenceDto, TopicDto
from api.modules.coach.prompts import plan_step_prompt
from api.modules.panel.prompts.builders import evaluation_prompt, plan_review_prompt
from api.modules.panel.prompts.drills import drill_feedback_prompt, drill_question_prompt
from api.modules.panel.schemas import DrillFeedbackRequest, EvaluationRequest, LessonContext
from api.modules.study.prompts import guide_prompt, lesson_prompt
from tests.factories import evaluation_body, lesson

TOPIC = TopicDto(subject="Matemática", kind="t2018", index=0, text="Frações equivalentes")
ALLOWED = (
    ReferenceDto(id="bncc", citation="BRASIL. Base Nacional Comum Curricular. Brasília: MEC, 2018."),
    ReferenceDto(id="lima-matematica-em", citation="LIMA, Elon Lages et al. A matemática do ensino médio."),
)


def _lesson() -> LessonContext:
    return LessonContext.model_validate(lesson())


def snapshots() -> dict[str, Callable[[], str]]:
    """File name in `golden_prompts/` → the builder of its prompt."""
    return {
        "plan_review.txt": lambda: plan_review_prompt(_lesson()),
        "evaluation.txt": lambda: evaluation_prompt(EvaluationRequest.model_validate(evaluation_body())),
        "study_guide.txt": lambda: guide_prompt(TOPIC, ALLOWED),
        "model_lesson.txt": lambda: lesson_prompt(TOPIC, ALLOWED),
        "coach_objectives.txt": lambda: plan_step_prompt(_lesson(), "objectives", "Identificar frações", ()),
        "coach_references.txt": lambda: plan_step_prompt(_lesson(), "references", "", ALLOWED),
        "drill_feedback_answer.txt": lambda: drill_feedback_prompt(
            DrillFeedbackRequest.model_validate(
                {
                    "context": lesson(),
                    "drill": "answer",
                    "transcript": "Frações equivalentes são frações com o mesmo valor.",
                    "durationSec": 95,
                    "question": "Como você verifica a aprendizagem?",
                }
            )
        ),
        "drill_question.txt": lambda: drill_question_prompt(_lesson()),
    }
