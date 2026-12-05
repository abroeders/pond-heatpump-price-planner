"""Modelled cooling of the pond per temperature lift (ΔT) class, with and without the insulation cover."""

from __future__ import annotations

from .cop import LIFT_BINS
from .model import ModelParams

# Representative ΔT of each class in K: the mid point, 2.5 K for the open "<5" and 17.5 K for the open ">=15".
BIN_LIFT = {"<5": 2.5, "5-10": 7.5, "10-15": 12.5, ">=15": 17.5}


def cooling_by_lift(params: ModelParams) -> dict[str, dict[str, float | None]]:
    """K/day without heating per ΔT class: `24 × (k × ΔT − offset)` without and with the cover.

    A negative value means the pond gains heat (the offset). `saving` is the share the cover saves and None
    when there is no cooling without the cover.
    """
    k_cover = params.k(True)
    table: dict[str, dict[str, float | None]] = {}
    for name, _low, _high in LIFT_BINS:
        lift = BIN_LIFT[name]
        open_day = 24 * (params.k_open * lift - params.offset)
        cover_day = 24 * (k_cover * lift - params.offset)
        table[name] = {
            "lift": lift,
            "open": open_day,
            "cover": cover_day,
            "saving": 1 - cover_day / open_day if open_day > 0 else None,
        }
    return table
