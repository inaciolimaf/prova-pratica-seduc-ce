"""Reads the JSON inside a model answer, tolerant to what models do in practice: fences and prose around the
object, camelCase or snake_case keys, a list written as one string, numbers and labels written as text, a list
longer than the rule allows. The DTOs still check what reaches the user; this module only gets the answer into
their shape. A refused answer is logged with the rule it broke, never with the text of the answer."""

import json
import math
import re
import unicodedata
from typing import Annotated, Any

from pydantic import AfterValidator, BeforeValidator, ValidationError

from api.core.log import log
from api.core.schema import validation_problems

_log = log(__name__)
_OPENERS = re.compile(r"[\[{]")
_CAMEL_BOUNDARY = re.compile(r"(?<=[a-z0-9])(?=[A-Z])")
_BLANK_LINE = re.compile(r"\n\s*\n")
_BULLET = re.compile(r"^\s*(?:[-*•]|\d+[.)])\s+")
_SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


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


def rejected(feature: str, reason: str | ValidationError) -> None:
    """Logs why a model answer is refused (`feature` names the answer) and returns `None` for the parser."""
    problems = validation_problems(reason) if isinstance(reason, ValidationError) else [reason]
    _log.warning("llm.answer_rejected", feature=feature, problems=problems)
    return None


def snake_case(key: str) -> str:
    return _CAMEL_BOUNDARY.sub("_", key).lower()


def snake_keys(value: Any) -> Any:
    """The same answer with every key in snake_case, at any depth: `keyConcepts` reads as `key_concepts`."""
    if isinstance(value, dict):
        return {snake_case(str(key)): snake_keys(item) for key, item in value.items()}
    if isinstance(value, list):
        return [snake_keys(item) for item in value]
    return value


def model_object(text: str, feature: str) -> dict[str, Any] | None:
    """The answer's JSON object with snake_case keys; a refusal (logged) when there is no object."""
    raw = find_json(text, dict)
    if raw is None:
        rejected(feature, "no-json")
        return None
    converted: dict[str, Any] = snake_keys(raw)
    return converted


def fold(text: str) -> str:
    """A label compared without case, accents or the spaces around it: `" Introdução "` is `"introducao"`."""
    decomposed = unicodedata.normalize("NFKD", text.strip().lower())
    return "".join(char for char in decomposed if not unicodedata.combining(char))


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
        # "a." + "b." would read "a.; b.": drop the item's own end mark before joining.
        return "; ".join(_text(item).rstrip(" ;.") for item in value)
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


def _minute(value: object) -> int:
    """A minute as a whole number. A float or a numeric text is rounded to the nearest minute ("2,5" is 3)."""
    if isinstance(value, bool):
        raise ValueError("minuto esperado")
    if isinstance(value, str):
        number = float(value.strip().replace(",", "."))
    elif isinstance(value, int | float):
        number = float(value)
    else:
        raise ValueError("minuto esperado")
    if not math.isfinite(number):
        raise ValueError("minuto esperado")
    return math.floor(number + 0.5)


def _ids(value: object) -> list[str]:
    """Reference ids: a list, or one text with the ids separated by commas; nothing is `[]`."""
    if value is None:
        return []
    if isinstance(value, str):
        return [part.strip() for part in value.split(",") if part.strip()]
    if isinstance(value, list):
        return [_text(item).strip() for item in value if _text(item).strip()]
    raise ValueError("lista de ids esperada")


def _paragraphs(text: str, minimum: int) -> list[str]:
    """The blank-line paragraphs, else the lines, if there are enough of them."""
    for parts in (_BLANK_LINE.split(text), text.split("\n")):
        items = [_BULLET.sub("", part).strip() for part in parts]
        items = [item for item in items if item]
        if len(items) >= minimum:
            return items
    return []


def _split(text: str, minimum: int, maximum: int) -> list[str]:
    """A text that should be a list: its paragraphs or lines, else its sentences, grouped to `maximum`."""
    found = _paragraphs(text, minimum)
    if found:
        return found
    sentences = [sentence for sentence in _SENTENCE_END.split(text.strip()) if sentence]
    if len(sentences) < minimum:
        return sentences
    groups = min(maximum, len(sentences))
    count = len(sentences)
    return [" ".join(sentences[i * count // groups : (i + 1) * count // groups]) for i in range(groups)]


def text_list(minimum: int, maximum: int) -> BeforeValidator:
    """A list of texts of `minimum`..`maximum` items. Blank items are dropped and a longer list is cut to
    `maximum`; a single text is split into its paragraphs or sentences; fewer than `minimum` is refused."""

    def read(value: object) -> list[str]:
        if isinstance(value, str):
            raw = _split(value, minimum, maximum)
        elif isinstance(value, list):
            raw = [_text(item) for item in value]
        else:
            raise ValueError("lista esperada na resposta do modelo")
        items = [item.strip() for item in raw if item.strip()][:maximum]
        if len(items) < minimum:
            raise ValueError(f"menos de {minimum} itens")
        return items

    return BeforeValidator(read)


def bounded[T](minimum: int, maximum: int) -> AfterValidator:
    """A list of objects of `minimum`..`maximum` items: a longer one is cut, a shorter one refused."""

    def check(items: list[T]) -> list[T]:
        cut = items[:maximum]
        if len(cut) < minimum:
            raise ValueError(f"menos de {minimum} itens")
        return cut

    return AfterValidator(check)


#: The field types of a model answer: text (`null` is "", a list is joined), a yes/no flag, reference ids and
#: a minute. They are read leniently; the DTO that leaves the server keeps the strict rules.
ModelText = Annotated[str, BeforeValidator(_text)]
ModelFlag = Annotated[bool, BeforeValidator(_flag)]
ModelIds = Annotated[list[str], BeforeValidator(_ids)]
ModelMinute = Annotated[int, BeforeValidator(_minute)]
