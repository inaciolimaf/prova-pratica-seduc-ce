"""Finds the JSON inside a model answer: tolerant to ```json fences and to prose around it."""

import json
import re
from typing import Annotated

from pydantic import BeforeValidator

_OPENERS = re.compile(r"[\[{]")


def find_json[T](text: str, kind: type[T]) -> T | None:
    """The first JSON value of type `kind` in `text`, wherever it starts; `None` if there is none."""
    decoder = json.JSONDecoder()
    for match in _OPENERS.finditer(text):
        try:
            value, _ = decoder.raw_decode(text, match.start())
        except json.JSONDecodeError:
            continue
        if isinstance(value, kind):
            return value
    return None


def _blank(value: object) -> object:
    return "" if value is None else value


#: A text field of a model answer: a `null` the model wrote for "nothing" becomes "".
ModelText = Annotated[str, BeforeValidator(_blank)]
