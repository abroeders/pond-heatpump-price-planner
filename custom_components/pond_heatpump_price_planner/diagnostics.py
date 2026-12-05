"""Download diagnostics: options, model, last reports and a plan summary."""

from __future__ import annotations

import math
from dataclasses import asdict
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .coordinator import PlannerCoordinator
from .core.efficiency import LinearEfficiency, OutdoorEfficiency


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    c: PlannerCoordinator = entry.runtime_data
    plan = c.data.plan
    return {
        "links": dict(entry.data),
        "options": c.options,
        "settings": c.settings,
        "params": c.params.to_dict(),
        "efficiency": _efficiency(c.params.efficiency),
        "efficiency_flow": _efficiency(c.data.efficiency_flow),
        "efficiency_pond": _efficiency(c.data.efficiency_pond),
        "extra": c.store.extra,
        "samples": len(c.store.samples),
        "cop_buckets": len(c.store.buckets),
        "outlet_offset": vars(c.data.outlet_offset) if c.data.outlet_offset else None,
        "decision": vars(c.data.decision) if c.data.decision else None,
        "applied": vars(c.data.applied) if c.data.applied else None,
        "price_status": c.data.price_status,
        "plan": {
            "modes": "".join(
                {"off": ".", "low": "l", "high": "H", "boost": "B", "boost_low": "b"}[m] for m in plan.modes
            ),
            "energy_kwh": plan.energy_kwh,
            "cost": plan.cost,
            "starts": plan.starts,
            "expensive_share": plan.expensive_share,
        }
        if plan
        else None,
        "prediction_error": c.data.prediction_error,
        "model_check": c.data.model_check,
    }


def _efficiency(eff: OutdoorEfficiency | None) -> dict[str, Any] | None:
    if eff is None:
        return None
    if not isinstance(eff, LinearEfficiency):
        return {"type": type(eff).__name__}
    data = asdict(eff)
    return {
        "type": "LinearEfficiency",
        **{k: (v if isinstance(v, str) or math.isfinite(v) else None) for k, v in data.items()},
    }
