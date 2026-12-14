"""The coordinator of one planner: timers, listeners, the planning cycle, nightly learning and the COP.

Entities observe the coordinator (`PlannerData`); all computation is delegated to the core.
See docs/design/2026-11-17-entities-and-configuration.md §4.
"""

from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import dataclass, field, replace
from datetime import datetime
from functools import partial
from typing import Any

from homeassistant.components.climate import ATTR_PRESET_MODE, ATTR_TARGET_TEMP_STEP
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import STATE_ON, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import Event, EventStateChangedData, HomeAssistant, State, callback
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_change,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator

from .const import (
    CONF_AIR_INLET,
    CONF_CIRCULATION,
    CONF_CLIMATE,
    CONF_ENERGY,
    CONF_INLET,
    CONF_OUTDOOR,
    CONF_OUTLET,
    CONF_POND,
    CONF_POWER,
    CONF_PRICE,
    CONF_PRICE_FORECAST,
    DEFAULT_OPTIONS,
    DOMAIN,
    LEARN_TIME,
    OPT_ALLOW_HIGH,
    OPT_COP_INLET,
    OPT_COP_OUTLET_CORRECTION,
    OPT_COP_WINDOW,
    OPT_HIGH_W,
    OPT_HORIZON,
    OPT_LOW_W,
    OPT_MARGIN,
    OPT_OFFSET_BOOST,
    OPT_OFFSET_BOOST_LOW,
    OPT_OFFSET_HIGH,
    OPT_OFFSET_LOW,
    OPT_OFFSET_OFF,
    OPT_OFFSET_START,
    OPT_OVERSHOOT,
    OPT_PRESET_CAPACITY,
    OPT_PRESET_EFFICIENT,
    OPT_RUN_THRESHOLD,
    OPT_SETTLE,
    OPT_START_PENALTY,
    OPT_SURCHARGE,
    OPT_SURCHARGE_AUTO,
    PREDICTION_HOURS,
    REPLAN_DEBOUNCE,
    SET_BAND,
    SET_CONTROL,
    SET_COP_METHOD,
    SET_COVER,
    SET_FLOW,
    SET_TARGET,
    SET_VOLUME,
    TARGET_MAX,
    TARGET_MIN,
    TUNING_DAYS,
)
from .control import ApplyResult, HeatPumpController
from .core.cop import (
    CopResult,
    FlowAccumulator,
    LossFit,
    LossSelection,
    OutletOffset,
    backfill_bucket_presets,
    capacity_kwh_per_k,
    combine,
    cop_flow,
    cop_pond,
    fit_loss,
    heat_loss_w_per_k,
    loss_hours,
    model_check,
    outlet_offset,
    select_loss,
    thermal_power_w,
)
from .core.costs import EnergyCosts
from .core.efficiency import (
    EFFICIENCY_DAYS,
    ConstantEfficiency,
    LiftEfficiency,
    LinearEfficiency,
    combine_efficiency,
    fit_efficiency,
)
from .core.learning import FitReport, Learner, LearningContext, hourly
from .core.model import ModeClassifier, ModelParams
from .core.planner import DynamicProgrammingPlanner, Plan, PlanRequest
from .core.preset import CapacityPreset, preset_strategy
from .core.pricing import day_ahead_known_until
from .core.safety import NO_POND_TEMPERATURE, Decision, SafetyGuard, ShortfallTracker
from .core.samples import QUARTER, PowerIntegrator, Sample, quarter_start
from .core.seeding import SeedEntities
from .core.setpoint import FilteredBase, OffsetSetpoint
from .core.tracking import PredictionTracker
from .core.tuning import TuningResult, tune_surcharge
from .core.values import finite_float
from .history import async_backfill_presets, async_seed_store
from .inputs import InputReader
from .language import PlannerTexts
from .storage import PlannerStore

_LOGGER = logging.getLogger(__name__)

REPLAN_SOURCES = (CONF_POND, CONF_CLIMATE, CONF_PRICE, CONF_PRICE_FORECAST)
MISSING = (STATE_UNAVAILABLE, STATE_UNKNOWN)


def _number(state: State | None) -> float | None:
    if state is None or state.state in MISSING:
        return None
    return finite_float(state.state)


def _circulation(state: State | None) -> bool | None:
    """Whether water flows through the heat pump; None when unknown (then it is assumed to flow)."""
    if state is None or state.state in MISSING:
        return None
    return state.state == STATE_ON


def _became_available(event: Event[EventStateChangedData]) -> bool:
    old, new = event.data.get("old_state"), event.data.get("new_state")
    return new is not None and new.state not in MISSING and (old is None or old.state in MISSING)


@dataclass(frozen=True)
class CopUpdate:
    """The result of one COP calculation. It is made in the executor and applied in the event loop (#88)."""

    cop: CopResult | None
    cop_flow: CopResult | None
    cop_pond: CopResult | None
    outlet_offset: OutletOffset | None
    efficiency: LiftEfficiency
    efficiency_flow: LinearEfficiency | None
    efficiency_pond: LinearEfficiency | None
    loss: LossFit | None
    loss_selection: LossSelection | None
    model_check: str | None
    flow_mean_w: float | None
    fresh_loss_fit: LossFit | None  # to be stored by the caller


@dataclass
class PlannerData:
    """What the entities show."""

    plan: Plan | None = None
    decision: Decision | None = None
    applied: ApplyResult | None = None
    measured_mode: str | None = None
    mismatch: bool = False
    shortfall: bool = False
    shortfall_since: float | None = None
    price_status: str = "no_prices"
    known_quarters: int = 0  # quarters of the plan with a known (not forecast) price
    surplus: list[float] | None = None  # solar surplus per quarter (kW), when solar is configured
    pond: float | None = None
    cop: CopResult | None = None
    cop_flow: CopResult | None = None
    outlet_offset: OutletOffset | None = None
    cop_pond: CopResult | None = None
    efficiency: LiftEfficiency = field(default_factory=ConstantEfficiency)
    efficiency_flow: LinearEfficiency | None = None
    efficiency_pond: LinearEfficiency | None = None
    loss: LossFit | None = None
    loss_selection: LossSelection | None = None
    heat_loss_w_per_k: float | None = None
    thermal_power_w: float | None = None
    flow_mean_w: float | None = None
    prediction_error: float | None = None
    surcharge: float = 0.0
    model_check: str | None = None
    updated: float = 0.0
    extra: dict[str, Any] = field(default_factory=dict)


class PlannerCoordinator(DataUpdateCoordinator[PlannerData]):
    """Owns the state of one config entry and runs its cycles."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(
            hass, _LOGGER, name=f"{DOMAIN} {entry.title}", config_entry=entry, update_interval=None
        )
        self.entry = entry
        self.links: dict[str, Any] = dict(entry.data)
        self.options: dict[str, Any] = {**DEFAULT_OPTIONS, **entry.options}
        self.texts = PlannerTexts(None, {})  # loaded in async_setup_entry
        self.store = PlannerStore(hass, entry.entry_id)
        self.inputs = InputReader(hass, self.links, self.options)
        self.presets = preset_strategy(
            self.options.get(OPT_PRESET_EFFICIENT), self.options.get(OPT_PRESET_CAPACITY)
        )
        self.classifier = ModeClassifier(
            float(self.options[OPT_LOW_W]),
            float(self.options[OPT_HIGH_W]),
            self.presets.capacity if isinstance(self.presets, CapacityPreset) else None,
        )
        self.planner = DynamicProgrammingPlanner()
        self.learner = Learner()
        self.guard = SafetyGuard()
        self.controller = HeatPumpController(
            hass,
            entry.entry_id,
            self.links[CONF_CLIMATE],
            OffsetSetpoint(
                {
                    "off": self.options[OPT_OFFSET_OFF],
                    "low": self.options[OPT_OFFSET_LOW],
                    "high": self.options[OPT_OFFSET_HIGH],
                    "boost": self.options[OPT_OFFSET_BOOST],
                    "boost_low": self.options[OPT_OFFSET_BOOST_LOW],
                    "start": self.options[OPT_OFFSET_START],
                }
            ),
            shortfall=ShortfallTracker(settle=float(self.options[OPT_SETTLE]) * 60),
            presets=self.presets,
        )
        self.inlet_base = FilteredBase()
        self.power = PowerIntegrator()
        self.flow = FlowAccumulator(
            float(self.options[OPT_RUN_THRESHOLD]), float(self.options[OPT_SETTLE]) * 60
        )
        self.tracker = PredictionTracker()
        self.data = PlannerData()
        self._lock = asyncio.Lock()
        self._unsubs: list = []
        self._replan_handle = None
        self._last_mode: str | None = None
        self._last_base: float | None = None  # the filtered inlet base at the last inlet reading
        self._started = True  # whether the compressor runs (power at least low_w)

    # --- lifecycle ---------------------------------------------------------------------------------
    @property
    def settings(self) -> dict[str, Any]:
        return self.store.settings

    @property
    def target(self) -> float:
        """Target temperature, within the limits of the climate entity."""
        return min(max(float(self.settings[SET_TARGET]), TARGET_MIN), TARGET_MAX)

    @property
    def ceiling(self) -> float:
        """Highest pond temperature the plan may store heat up to: target + overshoot × band."""
        overshoot = min(max(float(self.options[OPT_OVERSHOOT]), 1.0), 2.0)
        return round(self.target + overshoot * float(self.settings[SET_BAND]), 2)

    @property
    def params(self) -> ModelParams:
        return self.store.params

    @property
    def capacity(self) -> bool:
        """Whether the capacity preset can be used: both presets configured."""
        return isinstance(self.presets, CapacityPreset)

    def _on_capacity_preset(self, preset: str | None) -> bool:
        return isinstance(self.presets, CapacityPreset) and preset == self.presets.capacity

    @property
    def boost(self) -> bool:
        """Whether the boost mode is available: both presets configured and high allowed."""
        return isinstance(self.presets, CapacityPreset) and bool(self.options[OPT_ALLOW_HIGH])

    def preset(self) -> str | None:
        """Current preset of the heat pump."""
        state = self.hass.states.get(self.links[CONF_CLIMATE])
        return state.attributes.get(ATTR_PRESET_MODE) if state is not None else None

    async def async_start(self) -> None:
        await self.store.async_load()
        self.params.efficiency = self.data.efficiency
        await async_seed_store(
            self.hass,
            self.store,
            SeedEntities(
                self.links[CONF_POND],
                self.links[CONF_OUTDOOR],
                self.links[CONF_POWER],
                self.links[CONF_CLIMATE],
            ),
            time.time(),
        )
        await async_backfill_presets(self.hass, self.store, self.links[CONF_CLIMATE], time.time())
        self._backfill_bucket_presets()
        now = time.time()
        power = self.inputs.power_w()
        if power is not None:
            self.power.add(now, power)
            self.flow.update(now, power=power)
        self.flow.update(now, **self._flow_state())
        if (inlet := self.inputs.inlet()) is not None:
            self.inlet_base.add(now, inlet)
            self._last_base = self._filtered_base(now)
        watched = [
            self.links.get(k)
            for k in (
                CONF_POWER,
                CONF_INLET,
                CONF_OUTLET,
                CONF_ENERGY,
                CONF_OUTDOOR,
                CONF_AIR_INLET,
                CONF_CIRCULATION,
                *REPLAN_SOURCES,
            )
        ]
        self._unsubs += [
            async_track_state_change_event(self.hass, [e for e in watched if e], self._on_state),
            async_track_time_change(self.hass, self._on_quarter, minute=[0, 15, 30, 45], second=5),
            async_track_time_change(self.hass, self._on_hour, minute=0, second=1),
            async_track_time_change(
                self.hass, self._on_night, hour=LEARN_TIME[0], minute=LEARN_TIME[1], second=0
            ),
        ]
        await self._async_update_cop(now)
        if self.params.learned_at is None and len(self.store.samples) >= 96 * 14:
            self.hass.async_create_task(self.async_learn())
        await self.async_replan()
        # the linked sensors may not exist yet while Home Assistant starts: plan again once it has started
        self._unsubs.append(async_at_started(self.hass, self._on_started))

    def _backfill_bucket_presets(self) -> None:
        """Once: fill capacity_s of stored COP buckets from the preset of the stored samples."""
        if self.store.extra.get("bucket_presets_backfilled") or not isinstance(self.presets, CapacityPreset):
            return
        filled = backfill_bucket_presets(self.store.buckets, self.store.samples, self.presets.capacity)
        self.store.extra["bucket_presets_backfilled"] = True
        self.store.schedule_save()
        if filled:
            _LOGGER.info("Filled the capacity preset time of %d stored COP hours", filled)

    def _flow_state(self) -> dict[str, Any]:
        """Current water, pond and outdoor values and the circulation, for the flow method at start-up."""
        outdoor_key = CONF_AIR_INLET if self.links.get(CONF_AIR_INLET) else CONF_OUTDOOR
        keys = {"t_in": CONF_INLET, "t_out": CONF_OUTLET, "pond": CONF_POND, "outdoor": outdoor_key}
        out: dict[str, Any] = {
            name: _number(self.hass.states.get(self.links.get(key) or "")) for name, key in keys.items()
        }
        out["circulation"] = _circulation(self.hass.states.get(self.links.get(CONF_CIRCULATION) or ""))
        out["capacity"] = self._on_capacity_preset(self.preset())
        return {k: v for k, v in out.items() if v is not None}

    async def _on_started(self, _hass: HomeAssistant) -> None:
        await self.async_replan()

    async def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        if self._replan_handle is not None:
            self._replan_handle()
        await self.store.async_save()

    async def _async_update_data(self) -> PlannerData:
        return self.data

    # --- listeners ---------------------------------------------------------------------------------
    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        state = event.data["new_state"]
        if state is None:
            return
        value = None if state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN) else finite_float(state.state)
        t = time.time()
        entity_id = event.data["entity_id"]
        if entity_id == self.links.get(CONF_CIRCULATION):
            self.flow.update(t, circulation=_circulation(state))
            return
        if entity_id == self.links.get(CONF_CLIMATE):
            self.flow.update(t, capacity=self._on_capacity_preset(state.attributes.get(ATTR_PRESET_MODE)))
            self._refresh_measured(self.inputs.power_w())
        if entity_id in {self.links.get(k) for k in REPLAN_SOURCES} and _became_available(event):
            self.schedule_replan()  # a source came back: do not wait for the next quarter
        if entity_id == self.links.get(CONF_POWER):
            self.power.add(t, value)
            if value is not None:
                self.flow.update(t, power=value)
            self._refresh_measured(value)
            # started: drop the start setpoint at once. A stop is handled at the next quarter, so a short
            # power dip (e.g. defrosting) does not send the start setpoint.
            if self._running(value) and not self._started and self.data.decision is not None:
                self._started = True
                if self.settings[SET_CONTROL]:
                    self.hass.async_create_task(self._async_reapply())
        if entity_id == self.links.get(CONF_INLET) and value is not None:
            self.flow.update(t, t_in=value)
            self.inlet_base.add(t, value)
            base = self._filtered_base(t)
            if base != self._last_base:
                self._last_base = base
                if self.data.decision is not None and self.settings[SET_CONTROL]:
                    self.hass.async_create_task(self._async_reapply())
        if entity_id == self.links.get(CONF_OUTLET) and value is not None:
            self.flow.update(t, t_out=value)
        if entity_id == self.links.get(CONF_POND) and value is not None:
            self.flow.update(t, pond=value)
        if entity_id == self.links.get(CONF_ENERGY) and value is not None:
            self.flow.update(t, energy=value)
        outdoor_key = CONF_AIR_INLET if self.links.get(CONF_AIR_INLET) else CONF_OUTDOOR
        if entity_id == self.links.get(outdoor_key) and value is not None:
            self.flow.update(t, outdoor=value)

    @callback
    def _refresh_measured(self, power: float | None) -> None:
        """Follow a start or stop at once in the measured mode and thermal power, not at the replan."""
        measured = self.classifier.mode(power, self.preset())
        d = self.data
        if not d.updated or measured == d.measured_mode:  # before the first plan, the replan sets it
            return
        d.measured_mode = measured
        d.thermal_power_w = thermal_power_w(
            self.params,
            measured or "off",
            capacity_kwh_per_k(self.settings[SET_VOLUME]),
            self.lift(),
        )
        self.async_set_updated_data(d)

    async def _on_quarter(self, now: datetime) -> None:
        t = now.timestamp()
        q = quarter_start(t) - QUARTER  # the quarter that just ended
        pond = self.inputs.pond()
        self.store.add(
            Sample(
                t=q,
                pond=pond,
                outdoor=self.inputs.outdoor(),
                power=self.power.mean(q, q + QUARTER),
                cover=bool(self.settings[SET_COVER]),
                price=self.inputs.price_now(q),
                preset=self.preset(),
            )
        )
        self.power.prune(q)
        self.tracker.observe(t, pond)
        await self.async_replan()

    async def _on_hour(self, now: datetime) -> None:
        for bucket in self.flow.close_hour(now.timestamp()):
            self.store.add_bucket(bucket)
        await self._async_update_cop(now.timestamp())
        self.async_set_updated_data(self.data)

    async def _on_night(self, now: datetime) -> None:
        await self.async_learn()

    # --- planning ----------------------------------------------------------------------------------
    def schedule_replan(self) -> None:
        """Replan shortly after a setting changed (debounced)."""
        if self._replan_handle is not None:
            self._replan_handle()

        async def _run(_now: datetime) -> None:
            self._replan_handle = None
            await self.async_replan()

        self._replan_handle = async_call_later(self.hass, REPLAN_DEBOUNCE, _run)

    def lift(self) -> float | None:
        """Current water (pond sensor, else heat pump inlet) minus outdoor temperature; None when unknown."""
        water = self.inputs.pond()
        if water is None:
            water = self.inputs.inlet()
        outdoor = self.inputs.outdoor()
        return water - outdoor if water is not None and outdoor is not None else None

    def _surcharge(self) -> float:
        if self.options[OPT_SURCHARGE_AUTO]:
            return float(self.store.extra.get("tuning", {}).get("surcharge", 0.0))
        return float(self.options[OPT_SURCHARGE])

    async def async_replan(self) -> None:
        async with self._lock:
            now = time.time()
            start = quarter_start(now)
            target, band = self.target, float(self.settings[SET_BAND])
            pond = self.inputs.pond()
            power = self.inputs.power_w()
            measured = self.classifier.mode(power, self.preset())
            prices = self.inputs.prices(start)
            forecast = await self.inputs.async_outdoor_forecast(now)
            outdoor = forecast.quarters(start, prices.quarters, self.inputs.outdoor())
            surplus = self.inputs.surplus(start, prices.quarters, power or 0.0)
            costs = EnergyCosts(
                prices.buy,
                feed_in=prices.feed_in if surplus is not None else None,
                surplus_kw=surplus,
                expensive_surcharge=self._surcharge(),
            )
            plan: Plan | None = None
            if pond is not None:
                request = PlanRequest(
                    start=start,
                    pond=pond,
                    mode_now=self._last_mode or measured or "off",
                    target=target,
                    band=band,
                    params=self.params,
                    outdoor=outdoor,
                    costs=costs,
                    margin=float(self.options[OPT_MARGIN]),
                    cover=bool(self.settings[SET_COVER]),
                    start_penalty=float(self.options[OPT_START_PENALTY]),
                    allow_high=bool(self.options[OPT_ALLOW_HIGH]),
                    allow_capacity=self.capacity,
                    preset_penalty=float(self.options[OPT_START_PENALTY]),
                    overshoot=float(self.options[OPT_OVERSHOOT]),
                )
                try:
                    plan = await self.hass.async_add_executor_job(self.planner.make_plan, request)
                except ValueError as err:
                    _LOGGER.warning("Planning failed: %s", err)
            decision = self.guard.decide(
                plan_mode=plan.mode if plan else None,
                pond=pond,
                pond_age=self.inputs.age(CONF_POND, now),
                target=target,
                band=band,
                ceiling=self.ceiling,
                allow_high=bool(self.options[OPT_ALLOW_HIGH]),
                allow_capacity=self.capacity,
                previous=self._last_mode or "off",
            )
            self._started = self._running(power)
            applied = await self.controller.async_apply(
                decision,
                self._setpoint_base(now),
                pond if pond is not None else target,
                bool(self.settings[SET_CONTROL]),
                now,
                self._started,
            )
            if applied.reason in ("sent", "unchanged"):
                self._last_mode = decision.mode
            elif not self.settings[SET_CONTROL]:
                self._last_mode = measured
            if self.hass.is_running:  # while Home Assistant starts, sensors may not exist yet
                self.controller.check_pond_sensor(
                    decision.reason == NO_POND_TEMPERATURE, self.links.get(CONF_POND)
                )
            mismatch = self.controller.check_following(measured, now) if self.settings[SET_CONTROL] else False
            shortfall = self.controller.check_power(measured, now) if self.settings[SET_CONTROL] else False
            if plan is not None:
                i = min(PREDICTION_HOURS * 4, len(plan.temps)) - 1
                self.tracker.predict(start + (i + 1) * QUARTER, plan.temps[i])

            d = self.data
            d.plan, d.decision, d.applied, d.measured_mode, d.mismatch = (
                plan,
                decision,
                applied,
                measured,
                mismatch,
            )
            d.shortfall = shortfall
            d.shortfall_since = self.controller.shortfall.since if shortfall else None
            d.price_status, d.pond, d.surcharge = prices.status, pond, self._surcharge()
            d.known_quarters, d.surplus = prices.known, surplus
            d.prediction_error = self.tracker.mean_abs_error()
            capacity = capacity_kwh_per_k(self.settings[SET_VOLUME])
            d.thermal_power_w = thermal_power_w(self.params, measured or "off", capacity, self.lift())
            d.heat_loss_w_per_k = heat_loss_w_per_k(self.params, bool(self.settings[SET_COVER]), capacity)
            d.updated = now
            self.async_set_updated_data(d)

    def _filtered_base(self, now: float) -> float | None:
        state = self.hass.states.get(self.controller.climate_entity)
        step = float(state.attributes.get(ATTR_TARGET_TEMP_STEP) or 1) if state is not None else 1.0
        return self.inlet_base.base(now, step)

    def _setpoint_base(self, now: float) -> float | None:
        """The inlet base for the setpoint: filtered, or the raw reading until there is one."""
        base = self._filtered_base(now)
        return base if base is not None else self.inputs.inlet()

    def _running(self, power_w: float | None) -> bool:
        """Whether the compressor runs; without a power reading assume it does (no start setpoint)."""
        return power_w is None or self.classifier.mode(power_w) != "off"

    async def _async_reapply(self) -> None:
        """The inlet temperature changed: the setpoint for the same decision may change too."""
        async with self._lock:
            pond = self.inputs.pond()
            decision = self.data.decision
            if decision is None or (pond is None and decision.cap is None):
                return  # without a pond reading only the capped fallback follows the inlet (#85, #90)
            self.data.applied = await self.controller.async_apply(
                decision,
                self._setpoint_base(time.time()),
                pond if pond is not None else self.target,
                bool(self.settings[SET_CONTROL]),
                time.time(),
                self._started,
            )
        self.async_set_updated_data(self.data)

    # --- settings ----------------------------------------------------------------------------------
    async def async_set_setting(self, key: str, value: Any) -> None:
        self.store.set_setting(key, value)
        if key == SET_CONTROL and not value:
            await self.controller.async_release()
        if key in (SET_TARGET, SET_BAND, SET_COVER, SET_CONTROL):
            self.schedule_replan()
        if key in (SET_VOLUME, SET_FLOW, SET_COP_METHOD, SET_COVER):
            await self._async_update_cop(time.time())
            capacity = capacity_kwh_per_k(self.settings[SET_VOLUME])
            self.data.heat_loss_w_per_k = heat_loss_w_per_k(
                self.params, bool(self.settings[SET_COVER]), capacity
            )
            self.data.thermal_power_w = thermal_power_w(
                self.params, self.data.measured_mode or "off", capacity, self.lift()
            )
        self.async_set_updated_data(self.data)

    # --- COP ---------------------------------------------------------------------------------------
    async def _async_update_cop(self, now: float) -> None:
        """Recalculate COP and pond loss in the executor, then apply the result in the event loop."""
        update = await self.hass.async_add_executor_job(self._calculate_cop, now)
        self._apply_cop(update)

    def _apply_cop(self, update: CopUpdate) -> None:
        """Publish a COP calculation (event loop): the executor never writes shared state or the store."""
        d = self.data
        d.efficiency_flow, d.efficiency_pond, d.efficiency = (
            update.efficiency_flow,
            update.efficiency_pond,
            update.efficiency,
        )
        self.params.efficiency = update.efficiency
        d.cop_flow, d.cop_pond, d.loss, d.outlet_offset = (
            update.cop_flow,
            update.cop_pond,
            update.loss,
            update.outlet_offset,
        )
        d.loss_selection, d.cop, d.model_check = update.loss_selection, update.cop, update.model_check
        d.flow_mean_w = update.flow_mean_w
        if update.fresh_loss_fit is not None:
            self.store.set_loss_fit(update.fresh_loss_fit)  # schedules a save: must run in the event loop

    def _calculate_cop(self, now: float) -> CopUpdate:
        """Calculate COP and pond loss (executor). Only reads; the caller applies the result (#84, #88)."""
        window = float(self.options[OPT_COP_WINDOW])
        capacity = capacity_kwh_per_k(self.settings[SET_VOLUME])
        flow = self.settings[SET_FLOW]
        method = self.settings[SET_COP_METHOD]
        buckets, samples = self.store.buckets, self.store.samples  # replaced, never changed in place
        offset = outlet_offset(buckets, now, self.options.get(OPT_COP_OUTLET_CORRECTION))
        flow_result = cop_flow(
            buckets,
            flow,
            now,
            window,
            float(self.options[OPT_HIGH_W]),
            inlet=self.options[OPT_COP_INLET],
            offset=offset.offset or 0.0,
        )
        hours = hourly(samples, self.hass.config.time_zone, self.classifier)
        fresh = fit_loss(hours, capacity, now) if capacity else None
        selection = select_loss(fresh, self.store.loss_fit, capacity, loss_hours(hours, now))
        loss = selection.fit
        pond_result = cop_pond(hours, loss, capacity, now, window)
        eff_flow_result = cop_flow(
            buckets,
            flow,
            now,
            EFFICIENCY_DAYS,
            float(self.options[OPT_HIGH_W]),
            inlet=self.options[OPT_COP_INLET],
            offset=offset.offset or 0.0,
        )
        eff_pond_result = cop_pond(hours, loss, capacity, now, EFFICIENCY_DAYS)
        efficiency_flow = fit_efficiency(eff_flow_result, "flow")
        efficiency_pond = fit_efficiency(eff_pond_result, "pond")
        efficiency = combine_efficiency(method, efficiency_flow, efficiency_pond)
        counted = [b for b in buckets if now - window * 86400 <= b.t < now and b.seconds]
        seconds = sum(b.seconds for b in counted)
        heat = sum(b.heat_per_flow_kwh for b in counted)
        return CopUpdate(
            cop=combine(method, flow_result, pond_result),
            cop_flow=flow_result,
            cop_pond=pond_result,
            outlet_offset=offset,
            efficiency=efficiency,
            efficiency_flow=efficiency_flow,
            efficiency_pond=efficiency_pond,
            loss=loss,
            loss_selection=selection,
            model_check=model_check(replace(self.params, efficiency=efficiency), flow_result, pond_result),
            flow_mean_w=heat * flow / seconds * 3.6e6 if flow and seconds else None,
            fresh_loss_fit=fresh,
        )

    # --- learning ----------------------------------------------------------------------------------
    async def async_learn(self) -> None:
        """Nightly: learn the model, then tune the surcharge (both in the executor)."""
        now = time.time()
        tz = self.hass.config.time_zone
        ctx = LearningContext(
            list(self.store.samples),
            now=now,
            tz=tz,
            classifier=self.classifier,
            cover=bool(self.settings[SET_COVER]),
            efficiency=self.params.efficiency,
        )
        params, reports = await self.hass.async_add_executor_job(self.learner.learn, self.params, ctx)
        params.efficiency = self.data.efficiency
        self.store.set_params(params)
        self.store.extra["reports"] = [_report_dict(r) for r in reports]
        if self.options[OPT_SURCHARGE_AUTO]:
            result: TuningResult = await self.hass.async_add_executor_job(
                partial(
                    tune_surcharge,
                    list(self.store.samples),
                    params,
                    self.target,
                    float(self.settings[SET_BAND]),
                    partial(day_ahead_known_until, tz=tz),
                    now,
                    days=TUNING_DAYS,
                    start_penalty=float(self.options[OPT_START_PENALTY]),
                    horizon_hours=float(self.options[OPT_HORIZON]),
                )
            )
            self.store.extra["tuning"] = {
                "surcharge": result.surcharge,
                "costs": {str(k): round(v, 2) for k, v in result.costs.items()},
                "days": round(result.days, 1),
                "reason": result.reason,
                "at": now,
            }
        self.store.schedule_save()
        await self._async_update_cop(now)
        await self.async_replan()


def _report_dict(report: FitReport) -> dict[str, Any]:
    return {
        "kind": report.kind,
        "accepted": report.accepted,
        "reason": report.reason,
        "hours": report.hours,
        "new": report.new,
    }
