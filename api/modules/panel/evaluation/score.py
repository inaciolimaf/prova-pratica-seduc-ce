"""Grades and the final score, computed here and never by the model. The rules are the legacy page's."""

import math

PEDAGOGICAL_MAX = 1.5
SPECIFIC_MAX = 3.5
#: Below this score (out of 25) the candidate is eliminated.
ELIMINATION_SCORE = 12.5
#: The rubric has five aspects, a to e, per examiner.
ASPECTS = 5


def as_number(value: object) -> float:
    if isinstance(value, bool):
        return 0.0
    if isinstance(value, int | float):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value.replace(",", ".").strip())
        except ValueError:
            return 0.0
    return 0.0


def round2(value: float) -> float:
    """Two decimals, rounding halves up, as the legacy `Math.round(x * 100) / 100`."""
    return math.floor(value * 100 + 0.5) / 100


def clamp_grade(value: object, maximum: float) -> float:
    number = as_number(value)
    if not math.isfinite(number):
        return 0.0
    return max(0.0, min(maximum, round2(number)))
