"""Reading numbers from sensor states and attributes."""

from __future__ import annotations

import math
from typing import Any


def finite_float(value: Any) -> float | None:
    """The value as a float, or None when it is not a number or not finite.

    `float("nan")` and `float("inf")` parse, but they defeat every comparison of the safety rules and break
    the setpoint rounding, so a state like that counts as missing.
    """
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None
