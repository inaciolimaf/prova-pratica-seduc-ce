"""Base model of the API: camelCase on the wire (`duration_sec` is `durationSec`), snake_case in code."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, ValidationError
from pydantic.alias_generators import to_camel

#: Text the user typed in a field: surrounding spaces are not part of the content.
Trimmed = Annotated[str, StringConstraints(strip_whitespace=True)]
#: Text the server sends to the user or stores: trimmed and never empty.
NonEmpty = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
#: Free text that goes into a paid model prompt: capped, so one request cannot make a large call.
Notes = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
PanelQuestion = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
DrillTranscript = Annotated[str, StringConstraints(strip_whitespace=True, max_length=20000)]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


def validation_problems(error: ValidationError) -> list[str]:
    """Where a value broke which rule, as text for the log: `field: rule`. Never the value itself."""
    return [
        f"{'.'.join(str(part) for part in item['loc'])}: {item['msg']}"
        for item in error.errors(include_input=False, include_context=False, include_url=False)
    ]
