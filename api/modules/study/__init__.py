"""The study module: the study guide and the model lesson of a topic, made once and cached.

Public interface: the router, mounted by `api.core.main`. Its prompts are product text (`prompts.py`); the
counts and the 0-20 script are checked by `schemas.py`, the references by id only (`api.modules.catalog`).
"""

from api.modules.study.routes import router

__all__ = ["router"]
