"""The examining panel: an AI that plays the 3 examiners (pedagogue and 2 subject teachers).

Public interface: the router, mounted by `api.core.main`. The prompts are product text, copied verbatim
from the legacy page (`prompts/texts.py`); grading and the final score are computed here, not by the model.
"""

from api.modules.panel.routes import router

__all__ = ["router"]
