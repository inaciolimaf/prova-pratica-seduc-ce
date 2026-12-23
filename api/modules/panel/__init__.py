"""The examining panel: an AI that plays the 3 examiners (pedagogue and 2 subject teachers).

Public interface: the router, mounted by `api.core.main`, and the lesson the candidate gave (`LessonContext`,
with `lesson_context`, the way the model reads it), which the coach uses. The prompts are product text,
copied verbatim from the legacy page (`prompts/texts.py`); grading and the final score are computed here,
not by the model.
"""

from api.modules.panel.prompts.context import lesson_context
from api.modules.panel.routes import router
from api.modules.panel.schemas import LessonContext

__all__ = ["LessonContext", "lesson_context", "router"]
