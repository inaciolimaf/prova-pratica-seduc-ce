"""The coach: a suggestion, the reasons and alternatives for one field of the lesson plan.

Public interface: the router, mounted by `api.core.main`. It reads the lesson the way the panel does
(`LessonContext` from `api.modules.panel`); the references are the curated ones (`api.modules.catalog`).
"""

from api.modules.coach.routes import router

__all__ = ["router"]
