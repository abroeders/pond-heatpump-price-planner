"""Sensors: the plan, the COP and the pond, and diagnostics of the model."""

from __future__ import annotations

import math
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfEnergy, UnitOfPower, UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import OPT_COP_INLET, OPT_LANGUAGE, OPT_WATER_TYPE, SET_COP_METHOD, SET_COVER, SET_FLOW
from .coordinator import PlannerCoordinator, PlannerData
from .core.cooling import cooling_by_lift
from .core.cop import CopResult
from .core.efficiency import LIFT_REF, MIN_CELL_HOURS, LinearEfficiency
from .core.model import MODES, cooling_summary
from .entity import PlannerEntity

PLAN_ATTRIBUTE_QUARTERS = 144
POND_HISTORY_HOURS = 48  # the plan chart can show up to about 37 h of history
MIN_CALIBRATION_HOURS = 6.0  # below this the learned outlet offset is flagged as still calibrating


def _ts(epoch: float | None) -> datetime | None:
    return datetime.fromtimestamp(epoch, UTC) if epoch else None


def _loss_attrs(c: PlannerCoordinator) -> dict[str, Any]:
    """Where the heat-loss fit of the pond method comes from, or why there is none."""
    sel = _d(c).loss_selection
    if sel is None:
        return {}
    return {
        "loss_source": sel.source,
        "loss_fitted_at": _ts(sel.fit.fitted_at) if sel.fit else None,
        "loss_hours": sel.hours,
        "loss_hours_needed": sel.hours_needed,
    }


def _round(value: float | None, digits: int) -> float | None:
    return round(value, digits) if value is not None else None


def _plan_list(c: PlannerCoordinator) -> list[dict[str, Any]]:
    plan = c.data.plan
    if plan is None:
        return []
    known = c.data.known_quarters
    surplus = c.data.surplus
    out = []
    for i, m in enumerate(plan.modes[:PLAN_ATTRIBUTE_QUARTERS]):
        item = {
            "start": _ts(plan.start + i * 900).isoformat(),
            "mode": m,
            "temp": round(plan.temps[i], 2),
            "price": round(plan.prices[i], 4),
            "known": i < known,
        }
        if surplus is not None and i < len(surplus):
            item["surplus"] = round(surplus[i], 3)
        out.append(item)
    return out


def _pond_history(c: PlannerCoordinator) -> list[dict[str, Any]]:
    """Pond temperature at the end of each stored quarter of the last 48 hours, with the measured mode
    and the price of that quarter when they are known."""
    since = time.time() - POND_HISTORY_HOURS * 3600
    out = []
    for s in c.store.samples:
        if s.pond is None or s.t + 900 < since:
            continue
        item: dict[str, Any] = {"time": _ts(s.t + 900).isoformat(), "temp": round(s.pond, 2)}
        mode = c.classifier.mode(s.power, s.preset)
        if mode is not None:
            item["mode"] = mode
        if s.price is not None:
            item["price"] = round(s.price, 4)
        out.append(item)
    return out


def _cop_attrs(result: CopResult | None, c: PlannerCoordinator) -> dict[str, Any]:
    if result is None:
        return {}
    return {
        "by_lift": {k: _round(v, 2) for k, v in result.by_lift.items()},
        "by_power": {k: _round(v, 2) for k, v in result.by_power.items()},
        "hours": round(result.hours, 1),
        "hours_by_lift": {k: round(v, 1) for k, v in result.hours_by_lift.items()},
        "hours_by_power": {k: round(v, 1) for k, v in result.hours_by_power.items()},
        "window_days": c.options["cop_window"],
    }


def _efficiency_attrs(c: PlannerCoordinator) -> dict[str, Any]:
    """The lift (water − outdoor) dependence of the heating rate (#77) and the COP per lift bin and level."""
    eff = c.params.efficiency
    result = _d(c).cop
    linear = eff if isinstance(eff, LinearEfficiency) else None
    lift = c.lift()
    ranged = linear is not None and math.isfinite(linear.lift_lo) and math.isfinite(linear.lift_hi)
    cells: dict[str, dict[str, dict[str, Any]]] = {}
    if result is not None:
        for (name, level), hours in result.hours_by_cell.items():
            if hours > 0:
                cells.setdefault(name, {})[level] = {
                    "cop": _round(result.by_cell.get((name, level)), 2),
                    "raw_cop": _round(result.raw_by_cell.get((name, level)), 2),
                    "enough": hours >= MIN_CELL_HOURS,
                    "hours": round(hours, 1),
                    "lift": _round(result.lift_by_cell.get((name, level)), 1),
                }
    return {
        "lift_slope": round(-linear.beta * 100, 2) if linear else None,
        "lift_now": _round(lift, 1),
        "lift_factor": round(eff.factor(lift), 3) if lift is not None else None,
        "lift_reference": LIFT_REF,
        "lift_range": [round(linear.lift_lo, 1), round(linear.lift_hi, 1)] if linear and ranged else None,
        "lift_fit_hours": round(linear.hours, 1) if linear else None,
        "lift_cells": cells,
    }


def _rate_attrs(c: PlannerCoordinator, mode: str) -> dict[str, Any]:
    lift = c.lift()
    return {
        "gain": c.params.gain[mode],
        "power_kw": c.params.power[mode],
        "rate_now": _round(c.params.rate(mode, lift), 4) if lift is not None else None,
    }


def _cooling_attrs(c: PlannerCoordinator) -> dict[str, Any]:
    """Cooling with and without the insulation cover at the current pond and outdoor temperature."""
    summary = cooling_summary(c.params, _d(c).pond, c.inputs.outdoor())
    for key, digits in (("cooling_open_k_day", 2), ("cooling_cover_k_day", 2), ("cover_saving", 3)):
        summary[key] = _round(summary[key], digits)
    summary["cooling_by_lift"] = {
        name: {key: _round(value, 3 if key == "saving" else 2) for key, value in cell.items()}
        for name, cell in cooling_by_lift(c.params).items()
    }
    return summary


def _calibration(c: PlannerCoordinator) -> dict[str, Any]:
    """Inlet and outlet correction of the flow method (#32)."""
    o = _d(c).outlet_offset
    if o is None:
        return {}
    return {
        "inlet": c.options[OPT_COP_INLET],
        "outlet_offset": _round(o.offset, 2),
        "offset_source": o.source,
        "calibration_hours": round(o.hours, 1),
        "calibrating": o.source != "manual" and o.hours < MIN_CALIBRATION_HOURS,
    }


@dataclass(frozen=True, kw_only=True)
class PlannerSensorDescription(SensorEntityDescription):
    value_fn: Callable[[PlannerCoordinator], Any]
    attrs_fn: Callable[[PlannerCoordinator], dict[str, Any]] | None = None


def _d(c: PlannerCoordinator) -> PlannerData:
    return c.data


def _reason(c: PlannerCoordinator) -> str | None:
    return _d(c).decision.reason if _d(c).decision else None


def _apply_result(c: PlannerCoordinator) -> str | None:
    return _d(c).applied.reason if _d(c).applied else None


SENSORS: tuple[PlannerSensorDescription, ...] = (
    PlannerSensorDescription(
        key="mode",
        device_class=SensorDeviceClass.ENUM,
        options=list(MODES),
        value_fn=lambda c: _d(c).decision.mode if _d(c).decision else None,
        attrs_fn=lambda c: {
            "reason": _reason(c),
            "reason_text": c.texts.attribute_text("mode", "reason", _reason(c)),
            "plan_mode": _d(c).plan.mode if _d(c).plan else None,
            "measured_mode": _d(c).measured_mode,
            "preset": _d(c).applied.preset if _d(c).applied else None,
            "control": bool(c.settings["control"]),
            "would_set": _d(c).applied.setpoint if _d(c).applied else None,
            "apply_result": _apply_result(c),
            "apply_result_text": c.texts.attribute_text("mode", "apply_result", _apply_result(c)),
            "mismatch": _d(c).mismatch,
            "shortfall": _d(c).shortfall,
            "shortfall_since": _ts(_d(c).shortfall_since),
            "price_status": _d(c).price_status,
            "price_status_text": c.texts.attribute_text("mode", "price_status", _d(c).price_status),
            "language": c.options[OPT_LANGUAGE],
            "water_type": c.options[OPT_WATER_TYPE],
            "horizon_end": _ts(_d(c).plan.start + len(_d(c).plan.modes) * 900) if _d(c).plan else None,
            "plan": _plan_list(c),
            "pond_history": _pond_history(c),
        },
    ),
    PlannerSensorDescription(
        key="next_start",
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda c: _ts(_d(c).plan.next_start) if _d(c).plan else None,
    ),
    PlannerSensorDescription(
        key="next_stop",
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda c: _ts(_d(c).plan.next_stop) if _d(c).plan else None,
    ),
    PlannerSensorDescription(
        key="planned_energy",
        device_class=SensorDeviceClass.ENERGY,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=1,
        value_fn=lambda c: _round(_d(c).plan.energy_kwh, 2) if _d(c).plan else None,
    ),
    PlannerSensorDescription(
        key="planned_cost",
        device_class=SensorDeviceClass.MONETARY,
        native_unit_of_measurement="EUR",
        suggested_display_precision=2,
        value_fn=lambda c: _round(_d(c).plan.cost, 2) if _d(c).plan else None,
        attrs_fn=lambda c: {
            "expensive_share": _round(_d(c).plan.expensive_share, 3) if _d(c).plan else None,
            "starts": _d(c).plan.starts if _d(c).plan else None,
        },
    ),
    PlannerSensorDescription(
        key="predicted_temperature",
        device_class=SensorDeviceClass.TEMPERATURE,
        native_unit_of_measurement=UnitOfTemperature.CELSIUS,
        suggested_display_precision=2,
        value_fn=lambda c: (
            _round(_d(c).plan.temps[min(15, len(_d(c).plan.temps) - 1)], 2) if _d(c).plan else None
        ),
    ),
    PlannerSensorDescription(
        key="cop",
        state_class=None,
        suggested_display_precision=1,
        value_fn=lambda c: _round(_d(c).cop.cop, 2) if _d(c).cop else None,
        attrs_fn=lambda c: {
            **_cop_attrs(_d(c).cop, c),
            "method": c.settings[SET_COP_METHOD],
            **_efficiency_attrs(c),
        },
    ),
    PlannerSensorDescription(
        key="cop_flow",
        suggested_display_precision=1,
        value_fn=lambda c: _round(_d(c).cop_flow.cop, 2) if _d(c).cop_flow else None,
        attrs_fn=lambda c: {**_cop_attrs(_d(c).cop_flow, c), "flow": c.settings[SET_FLOW], **_calibration(c)},
    ),
    PlannerSensorDescription(
        key="cop_pond",
        suggested_display_precision=1,
        value_fn=lambda c: _round(_d(c).cop_pond.cop, 2) if _d(c).cop_pond else None,
        attrs_fn=lambda c: {
            **_cop_attrs(_d(c).cop_pond, c),
            "loss_a_w": _round(_d(c).loss.a_kw * 1000, 0) if _d(c).loss else None,
            "loss_b_w_per_k": _round(_d(c).loss.b_kw_per_k * 1000, 0) if _d(c).loss else None,
            **_loss_attrs(c),
        },
    ),
    PlannerSensorDescription(
        key="heat_loss",
        native_unit_of_measurement="W/K",
        suggested_display_precision=0,
        value_fn=lambda c: _round(_d(c).heat_loss_w_per_k, 0),
        attrs_fn=lambda c: {
            "loss_a_w": _round(_d(c).loss.a_kw * 1000, 0) if _d(c).loss else None,
            "loss_b_w_per_k": _round(_d(c).loss.b_kw_per_k * 1000, 0) if _d(c).loss else None,
            "cover": bool(c.settings[SET_COVER]),
        },
    ),
    PlannerSensorDescription(
        key="thermal_power",
        device_class=SensorDeviceClass.POWER,
        state_class=SensorStateClass.MEASUREMENT,
        native_unit_of_measurement=UnitOfPower.WATT,
        suggested_display_precision=0,
        value_fn=lambda c: _round(_d(c).thermal_power_w, 0),
        attrs_fn=lambda c: {"flow_mean_w": _round(_d(c).flow_mean_w, 0), "mode": _d(c).measured_mode},
    ),
    PlannerSensorDescription(
        key="cooling_coefficient",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="1/h",
        suggested_display_precision=4,
        value_fn=lambda c: _round(c.params.k(bool(c.settings[SET_COVER])), 5),
        attrs_fn=_cooling_attrs,
    ),
    PlannerSensorDescription(
        key="heating_rate_low",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="K/h",
        suggested_display_precision=3,
        value_fn=lambda c: _round(c.params.rate("low", LIFT_REF), 4),
        attrs_fn=lambda c: _rate_attrs(c, "low"),
    ),
    PlannerSensorDescription(
        key="heating_rate_high",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="K/h",
        suggested_display_precision=3,
        value_fn=lambda c: _round(c.params.rate("high", LIFT_REF), 4),
        attrs_fn=lambda c: _rate_attrs(c, "high"),
    ),
    PlannerSensorDescription(
        key="heating_rate_boost",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="K/h",
        suggested_display_precision=3,
        value_fn=lambda c: _round(c.params.rate("boost", LIFT_REF), 4),
        attrs_fn=lambda c: _rate_attrs(c, "boost"),
    ),
    PlannerSensorDescription(
        key="heating_rate_boost_low",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="K/h",
        suggested_display_precision=3,
        value_fn=lambda c: _round(c.params.rate("boost_low", LIFT_REF), 4),
        attrs_fn=lambda c: _rate_attrs(c, "boost_low"),
    ),
    PlannerSensorDescription(
        key="prediction_error",
        entity_category=EntityCategory.DIAGNOSTIC,
        device_class=SensorDeviceClass.TEMPERATURE_DELTA,
        native_unit_of_measurement=UnitOfTemperature.KELVIN,
        suggested_display_precision=2,
        value_fn=lambda c: _round(_d(c).prediction_error, 3),
        attrs_fn=lambda c: {"checked": len(c.tracker.errors)},
    ),
    PlannerSensorDescription(
        key="model_status",
        entity_category=EntityCategory.DIAGNOSTIC,
        device_class=SensorDeviceClass.TIMESTAMP,
        value_fn=lambda c: _ts(c.params.learned_at),
        attrs_fn=lambda c: {
            "reports": c.store.extra.get("reports", []),
            "model_check": _d(c).model_check,
            "samples": len(c.store.samples),
            "links": dict(c.links),  # linked entities, used by the Lovelace card as defaults
        },
    ),
    PlannerSensorDescription(
        key="surcharge",
        entity_category=EntityCategory.DIAGNOSTIC,
        native_unit_of_measurement="EUR/kWh",
        suggested_display_precision=2,
        value_fn=lambda c: _d(c).surcharge,
        attrs_fn=lambda c: {
            "auto": bool(c.options["surcharge_auto"]),
            **{k: v for k, v in c.store.extra.get("tuning", {}).items() if k != "surcharge"},
        },
    ),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    coordinator: PlannerCoordinator = entry.runtime_data
    needs = {"heating_rate_boost": coordinator.boost, "heating_rate_boost_low": coordinator.capacity}
    async_add_entities(PlannerSensor(coordinator, d) for d in SENSORS if needs.get(d.key, True))


class PlannerSensor(PlannerEntity, SensorEntity):
    entity_description: PlannerSensorDescription
    _unrecorded_attributes = frozenset(
        {
            "plan",
            "pond_history",
            "reports",
            "hours_by_lift",
            "hours_by_power",
            "lift_cells",
            "lift_now",
            "lift_factor",
            "reason_text",
            "apply_result_text",
            "price_status_text",
            "language",
        }
    )

    def __init__(self, coordinator: PlannerCoordinator, description: PlannerSensorDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        return self.entity_description.value_fn(self.coordinator)

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        fn = self.entity_description.attrs_fn
        return fn(self.coordinator) if fn else None
