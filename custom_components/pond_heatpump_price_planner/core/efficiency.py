"""Dependence of the heating rate on the temperature lift, derived from the COP per lift bin and power level.

The lift ΔT is the water temperature minus the outdoor temperature. The heating rate of a mode is multiplied
by f(ΔT) = clamp(1 − beta · (clamp(ΔT, lo, hi) − LIFT_REF), F_MIN, F_MAX). `beta` is stored positive: the
relative COP loss per kelvin of lift (the signed slope of f is −beta). It comes from one common slope of
ln COP, with a level of its own per power level, so that the lower COP of high and boost is not mistaken
for an effect of the lift. See docs/design/2026-12-05-cop-table.md (and 2026-12-02-outdoor-efficiency.md).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import TYPE_CHECKING, Protocol

if TYPE_CHECKING:
    from .cop import CopResult

LIFT_REF = 5.0  # K: the learned gains are the gains at this lift
BETA_MAX = 0.04  # 1/K
EXTRAPOLATE_K = 2.0  # K beyond the measured cell means; flat outside
F_MIN = 0.6
F_MAX = 1.4
MIN_CELL_HOURS = 12.0
MIN_FIT_HOURS = 48.0
MIN_SPREAD_K = 3.0
EFFICIENCY_DAYS = 42  # window of the COP results the fit is made from


class LiftEfficiency(Protocol):
    def factor(self, lift: float) -> float: ...


class ConstantEfficiency:
    """No lift dependence: the default and the fallback."""

    def factor(self, lift: float) -> float:
        return 1.0

    def __repr__(self) -> str:
        return "ConstantEfficiency()"


@dataclass(frozen=True)
class LinearEfficiency:
    beta: float  # 1/K, positive: relative loss of the rate per kelvin of lift above lift_ref
    lift_ref: float = LIFT_REF
    lift_lo: float = -math.inf
    lift_hi: float = math.inf
    hours: float = 0.0  # hours in the cells the fit is made from
    source: str = ""

    def factor(self, lift: float) -> float:
        x = min(max(lift, self.lift_lo), self.lift_hi)
        return min(max(1.0 - self.beta * (x - self.lift_ref), F_MIN), F_MAX)


def fit_efficiency(result: CopResult | None, source: str) -> LinearEfficiency | None:
    """Weighted least squares of ln COP[m, b] = a_m − beta · (ΔT̄_b − LIFT_REF); None without enough spread."""
    if result is None:
        return None
    cells: dict[str, list[tuple[float, float, float]]] = {}  # level -> (lift, ln COP, hours)
    for (name, level), cop in result.by_cell.items():
        hours = result.hours_by_cell.get((name, level), 0.0)
        lift = result.lift_by_cell.get((name, level))
        if cop is None or cop <= 0 or lift is None or hours < MIN_CELL_HOURS:
            continue
        cells.setdefault(level, []).append((lift, math.log(cop), hours))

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
    beta = min(max(-sxy / sxx, 0.0), BETA_MAX)
    temps = [x for rows in cells.values() for x, _, _ in rows]
    return LinearEfficiency(
        beta=beta,
        lift_lo=min(temps) - EXTRAPOLATE_K,
        lift_hi=max(temps) + EXTRAPOLATE_K,
        hours=sum(w for rows in cells.values() for _, _, w in rows),
        source=source,
    )


def combine_efficiency(
    method: str, flow: LinearEfficiency | None, pond: LinearEfficiency | None
) -> LiftEfficiency:
    """The efficiency of the configured COP method; the average weighs the betas by fit hours."""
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
    beta = sum(f.beta * f.hours for f in known) / hours if hours > 0 else sum(f.beta for f in known) / 2
    return LinearEfficiency(
        beta=beta,
        lift_lo=min(f.lift_lo for f in known),
        lift_hi=max(f.lift_hi for f in known),
        hours=hours,
        source=method,
    )
