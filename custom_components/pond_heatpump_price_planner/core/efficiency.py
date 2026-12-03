"""Outdoor-temperature dependence of the heating rate, derived from the COP per outdoor bin and power level.

The heating rate of a mode is multiplied by f(T_out) = clamp(1 + slope · (clamp(T_out, t_lo, t_hi) − T_ref)).
The slope comes from one common relative slope of ln COP, with a level of its own per power level, so that
the lower COP of high and boost is not mistaken for an effect of the cold.
See docs/design/2026-12-02-outdoor-efficiency.md.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import TYPE_CHECKING, Protocol

if TYPE_CHECKING:
    from .cop import CopResult

T_REF = 10.0  # °C: the learned gains are the gains at this outdoor temperature
BETA_MAX = 0.04  # 1/K
EXTRAPOLATE_K = 2.0  # K beyond the measured cell means; flat outside
F_MIN = 0.6
F_MAX = 1.4
MIN_CELL_HOURS = 12.0
MIN_FIT_HOURS = 48.0
MIN_SPREAD_K = 3.0
EFFICIENCY_DAYS = 42  # window of the COP results the fit is made from


class OutdoorEfficiency(Protocol):
    def factor(self, t_out: float) -> float: ...


class ConstantEfficiency:
    """No outdoor dependence: the default and the fallback."""

    def factor(self, t_out: float) -> float:
        return 1.0

    def __repr__(self) -> str:
        return "ConstantEfficiency()"


@dataclass(frozen=True)
class LinearEfficiency:
    slope: float  # 1/K, relative to the rate at t_ref
    t_ref: float = T_REF
    t_lo: float = -math.inf
    t_hi: float = math.inf
    hours: float = 0.0  # hours in the cells the fit is made from
    source: str = ""

    def factor(self, t_out: float) -> float:
        t = min(max(t_out, self.t_lo), self.t_hi)
        return min(max(1.0 + self.slope * (t - self.t_ref), F_MIN), F_MAX)


def fit_efficiency(result: CopResult | None, source: str) -> LinearEfficiency | None:
    """Weighted least squares of ln COP[m, b] = a_m + beta · (T̄_b − T_ref); None without enough spread."""
    if result is None:
        return None
    cells: dict[str, list[tuple[float, float, float]]] = {}  # level -> (outdoor, ln COP, hours)
    for (name, level), cop in result.by_cell.items():
        hours = result.hours_by_cell.get((name, level), 0.0)
        outdoor = result.outdoor_by_cell.get((name, level))
        if cop is None or cop <= 0 or outdoor is None or hours < MIN_CELL_HOURS:
            continue
        cells.setdefault(level, []).append((outdoor, math.log(cop), hours))

    enough = any(
        len(rows) >= 2
        and max(x for x, _, _ in rows) - min(x for x, _, _ in rows) >= MIN_SPREAD_K
        and sum(w for _, _, w in rows) >= MIN_FIT_HOURS
        for rows in cells.values()
    )
    if not enough:
        return None

    # the dummy per level is eliminated by centring each level on its weighted means
    sxy = sxx = 0.0
    for rows in cells.values():
        weight = sum(w for _, _, w in rows)
        mean_x = sum(x * w for x, _, w in rows) / weight
        mean_y = sum(y * w for _, y, w in rows) / weight
        sxy += sum(w * (x - mean_x) * (y - mean_y) for x, y, w in rows)
        sxx += sum(w * (x - mean_x) ** 2 for x, _, w in rows)
    if sxx <= 0:
        return None
    beta = min(max(sxy / sxx, 0.0), BETA_MAX)
    temps = [x for rows in cells.values() for x, _, _ in rows]
    return LinearEfficiency(
        slope=beta,
        t_lo=min(temps) - EXTRAPOLATE_K,
        t_hi=max(temps) + EXTRAPOLATE_K,
        hours=sum(w for rows in cells.values() for _, _, w in rows),
        source=source,
    )


def combine_efficiency(
    method: str, flow: LinearEfficiency | None, pond: LinearEfficiency | None
) -> OutdoorEfficiency:
    """The efficiency of the configured COP method; the average weighs the slopes by fit hours."""
    if method == "flow":
        fits = [flow]
    elif method == "pond":
        fits = [pond]
    elif method == "average":
        fits = [flow, pond]
    else:
        raise ValueError(f"unknown COP method: {method}")
    known = [f for f in fits if f is not None]
    if not known:
        return ConstantEfficiency()
    if len(known) == 1:
        return known[0]
    hours = sum(f.hours for f in known)
    slope = sum(f.slope * f.hours for f in known) / hours if hours > 0 else sum(f.slope for f in known) / 2
    return LinearEfficiency(
        slope=slope,
        t_lo=min(f.t_lo for f in known),
        t_hi=max(f.t_hi for f in known),
        hours=hours,
        source=method,
    )
