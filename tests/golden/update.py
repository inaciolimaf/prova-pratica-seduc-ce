"""Rewrites the golden prompt snapshots from the current prompt builders: `make golden-update`.

The snapshots are the reviewed prompts. Run this only after a change that is meant to change the prompt,
then read the diff of `tests/golden/golden_prompts/` before committing it.
"""

from pathlib import Path

from api.modules.panel.prompts.builders import evaluation_prompt, plan_review_prompt
from api.modules.panel.schemas import EvaluationRequest, LessonContext
from tests.factories import evaluation_body, lesson

GOLDEN = Path(__file__).parent / "golden_prompts"


def main() -> None:
    snapshots = {
        "plan_review.txt": plan_review_prompt(LessonContext.model_validate(lesson())),
        "evaluation.txt": evaluation_prompt(EvaluationRequest.model_validate(evaluation_body())),
    }
    for name, text in snapshots.items():
        (GOLDEN / name).write_text(text, encoding="utf-8")
        print(f"{(GOLDEN / name).relative_to(Path.cwd())} written")


if __name__ == "__main__":
    main()
