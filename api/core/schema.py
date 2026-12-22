"""Base model of the API: camelCase on the wire (`duration_sec` is `durationSec`), snake_case in code."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel

#: Text the user typed in a field: surrounding spaces are not part of the content.
Trimmed = Annotated[str, StringConstraints(strip_whitespace=True)]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)
