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


#: Words the models write for "yes" and "no" in a flag field (in Portuguese and in English).
TRUE_WORDS = frozenset({"sim", "true", "yes", "s", "1", "verdadeiro"})
FALSE_WORDS = frozenset({"não", "nao", "false", "no", "n", "0", "falso"})


def _text(value: object) -> str:
    """A model value as the legacy page read it: numbers and booleans as written, lists joined."""
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int | float):
        return str(value)
    if isinstance(value, list):
        return "; ".join(_text(item) for item in value)
    raise ValueError("texto esperado na resposta do modelo")


def _flag(value: object) -> object:
    """`null` is "no"; "sim" and "não" (or their English words) read as the flag they name."""
    if value is None:
        return False
    if isinstance(value, str):
        word = value.strip().lower()
        if word in TRUE_WORDS:
            return True
        if word in FALSE_WORDS:
            return False
    return value


#: A text field of a model answer: `null` is "", a number or a boolean is its text, a list is joined.
ModelText = Annotated[str, BeforeValidator(_text)]
#: A yes/no field of a model answer, written as a boolean or as a word.
ModelFlag = Annotated[bool, BeforeValidator(_flag)]
