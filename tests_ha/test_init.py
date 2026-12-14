import threading
import time
from unittest.mock import patch

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from custom_components.pond_heatpump_price_planner.const import (
    DEFAULT_OPTIONS,
    DOMAIN,
    SET_TARGET,
    SET_VOLUME,
)
from custom_components.pond_heatpump_price_planner.core.cop import LossFit
from custom_components.pond_heatpump_price_planner.storage import PlannerStore

from .conftest import CLIMATE, LINKS


async def setup(hass: HomeAssistant, options: dict | None = None) -> MockConfigEntry:
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Pond",
        unique_id=CLIMATE,
        data=LINKS,
        options=options or DEFAULT_OPTIONS,
        version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def state(hass: HomeAssistant, domain: str, key: str):
    from homeassistant.helpers import entity_registry as er

    entity_id = er.async_get(hass).async_get_entity_id(domain, DOMAIN, f"{hass.data['_entry_id']}_{key}")
    return hass.states.get(entity_id) if entity_id else None


async def test_setup_creates_entities_and_plans_in_dry_run(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    calls = async_mock_service(hass, "climate", "set_temperature")
    await entry.runtime_data.async_replan()
    hass.data["_entry_id"] = entry.entry_id
    assert entry.state is ConfigEntryState.LOADED
    mode = state(hass, "sensor", "mode")
    assert mode.state in ("off", "low", "high")
    assert mode.attributes["control"] is False
    assert mode.attributes["would_set"] is not None
    assert len(mode.attributes["plan"]) > 0
    assert isinstance(mode.attributes["pond_history"], list)
    assert state(hass, "climate", "thermostat").attributes["temperature"] == 15.0
    assert state(hass, "switch", "control").state == "off"
    assert state(hass, "select", "cop_method").state == "average"
    assert not calls  # dry run: nothing is sent


async def test_mode_sensor_publishes_the_pond_history(hass: HomeAssistant, pond_states) -> None:
    import time

    from custom_components.pond_heatpump_price_planner.core.samples import Sample

    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    coordinator = entry.runtime_data
    now = time.time() // 900 * 900
    coordinator.store.replace_samples(
        sorted(
            [Sample(t=now - 50 * 3600, pond=13.0, outdoor=5, power=0)]
            + [
                Sample(t=now - 900 * i, pond=14.0 + i / 100, outdoor=5, power=0, price=0.25)
                for i in range(2, 5)
            ]
            + [Sample(t=now - 900, pond=14.01, outdoor=5, power=None)]
            + [Sample(t=now - 1800 - 1, pond=None, outdoor=5, power=0)],
            key=lambda x: x.t,
        )
    )
    coordinator.async_set_updated_data(coordinator.data)
    await hass.async_block_till_done()
    history = state(hass, "sensor", "mode").attributes["pond_history"]
    assert [p["temp"] for p in history] == [14.04, 14.03, 14.02, 14.01]  # older than 48 h and gaps left out
    assert history[0]["mode"] == "off" and history[0]["price"] == 0.25
    assert "mode" not in history[-1] and "price" not in history[-1]  # unknown power and price are left out


async def test_control_on_sends_the_setpoint(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    calls = async_mock_service(hass, "climate", "set_temperature")  # after setup: loading climate replaces it
    hass.data["_entry_id"] = entry.entry_id
    # a setpoint that fits no mode, so the planner always sends one (13 = off would be "unchanged" at night)
    hass.states.async_set(CLIMATE, "heat", {**hass.states.get(CLIMATE).attributes, "temperature": 20})
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    assert calls and calls[-1].data["entity_id"] == CLIMATE
    assert calls[-1].data["temperature"] in (13, 17)  # off, or low/high with the start offset (not running)


async def test_start_setpoint_until_the_heat_pump_runs(hass: HomeAssistant, pond_states) -> None:
    from .conftest import POND, POWER

    hass.states.async_set(POND, "14.6", {"device_class": "temperature", "unit_of_measurement": "°C"})
    entry = await setup(hass)
    calls = async_mock_service(hass, "climate", "set_temperature")
    hass.data["_entry_id"] = entry.entry_id
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    assert entry.runtime_data.data.decision.mode in ("low", "high")  # below the band of 15 ± 0.25
    assert calls[-1].data["temperature"] == 17  # inlet 15 + start offset 2: the heat pump is off (5 W)
    hass.states.async_set(CLIMATE, "heat", {**hass.states.get(CLIMATE).attributes, "temperature": 17})
    hass.states.async_set(POWER, "120", {"device_class": "power", "unit_of_measurement": "W"})
    await hass.async_block_till_done()
    assert calls[-1].data["temperature"] == 17  # still below low_w (150 W): not started yet
    hass.states.async_set(POWER, "380", {"device_class": "power", "unit_of_measurement": "W"})
    await hass.async_block_till_done()
    assert calls[-1].data["temperature"] in (15, 16)  # running: the mode's setpoint at once


async def test_thermostat_sets_target_and_shows_heating(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    thermostat = state(hass, "climate", "thermostat")
    assert thermostat.state == "heat"
    assert thermostat.attributes["current_temperature"] == 14.9
    assert thermostat.attributes["max_temp"] == 28 and thermostat.attributes["min_temp"] == 5
    decision = entry.runtime_data.data.decision.mode
    assert thermostat.attributes["hvac_action"] == ("idle" if decision == "off" else "heating")
    await hass.services.async_call(
        "climate", "set_temperature", {"entity_id": thermostat.entity_id, "temperature": 16.5}, blocking=True
    )
    assert entry.runtime_data.settings["target"] == 16.5
    assert state(hass, "climate", "thermostat").attributes["temperature"] == 16.5
    await hass.services.async_call(
        "climate", "set_hvac_mode", {"entity_id": thermostat.entity_id, "hvac_mode": "heat"}, blocking=True
    )
    assert state(hass, "climate", "thermostat").state == "heat"


async def test_plans_as_soon_as_the_pond_sensor_appears(hass: HomeAssistant, pond_states) -> None:
    from datetime import timedelta

    from homeassistant.util import dt as dt_util
    from pytest_homeassistant_custom_component.common import async_fire_time_changed

    from .conftest import POND

    hass.states.async_set(POND, "unavailable")
    entry = await setup(hass)
    coordinator = entry.runtime_data
    assert coordinator.data.plan is None and coordinator.data.decision.reason == "no_pond_temperature"
    hass.states.async_set(POND, "14.8", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await hass.async_block_till_done()  # let the state listener schedule the replan
    assert coordinator._replan_handle is not None
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=5))  # past the 2 s debounce
    await hass.async_block_till_done()
    assert coordinator.data.plan is not None
    assert coordinator.data.decision.reason != "no_pond_temperature"


async def test_band_is_in_celsius(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    band = state(hass, "number", "band")
    assert band.attributes["unit_of_measurement"] == "°C" and band.state == "0.25"


async def test_old_target_number_is_removed(hass: HomeAssistant, pond_states) -> None:
    from homeassistant.helpers import entity_registry as er

    entry = MockConfigEntry(
        domain=DOMAIN, title="Pond", unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2
    )
    entry.add_to_hass(hass)
    registry = er.async_get(hass)
    old = registry.async_get_or_create("number", DOMAIN, f"{entry.entry_id}_target", config_entry=entry)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert registry.async_get(old.entity_id) is None


async def test_stored_target_above_the_maximum_is_capped(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    await entry.runtime_data.async_set_setting("target", 30.0)
    assert entry.runtime_data.target == 28.0


async def test_unload(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_version_1_entry_is_not_migrated(hass: HomeAssistant, pond_states) -> None:
    entry = MockConfigEntry(domain=DOMAIN, title="Old", data={}, version=1)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    assert entry.state is ConfigEntryState.MIGRATION_ERROR


async def setup_in(hass: HomeAssistant, system: str, option: str) -> MockConfigEntry:
    hass.config.language = system
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Pond",
        unique_id=CLIMATE,
        data=LINKS,
        options={**DEFAULT_OPTIONS, "language": option},
        version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    hass.data["_entry_id"] = entry.entry_id
    return entry


async def test_language_option_fixes_names_and_texts(hass: HomeAssistant, pond_states) -> None:
    entry = await setup_in(hass, "en", "nl")
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    mode = state(hass, "sensor", "mode")
    assert mode.attributes["friendly_name"] == "Pond Stand"
    assert state(hass, "climate", "thermostat").attributes["friendly_name"] == "Pond Thermostaat"
    assert mode.attributes["language"] == "nl"
    assert mode.attributes["reason"] == "plan" and mode.attributes["reason_text"] == "volgens plan"
    assert mode.attributes["apply_result_text"] == "proefdraaien, niets verstuurd"
    assert state(hass, "climate", "thermostat").attributes["reason_text"] == "volgens plan"


async def test_english_option_in_a_dutch_home_assistant(hass: HomeAssistant, pond_states) -> None:
    entry = await setup_in(hass, "nl", "en")
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    mode = state(hass, "sensor", "mode")
    assert mode.attributes["friendly_name"] == "Pond Mode"
    assert mode.attributes["reason_text"] == "following the plan"


async def test_automatic_language_leaves_names_to_home_assistant(hass: HomeAssistant, pond_states) -> None:
    from homeassistant.helpers import entity_registry as er

    entry = await setup_in(hass, "en", "auto")
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    mode = state(hass, "sensor", "mode")
    assert mode.attributes["language"] == "auto"
    assert mode.attributes["reason_text"] == "following the plan"
    assert er.async_get(hass).async_get(mode.entity_id).translation_key == "mode"


async def test_changing_the_language_renames_without_new_entity_ids(hass: HomeAssistant, pond_states) -> None:
    entry = await setup_in(hass, "en", "auto")
    before = state(hass, "sensor", "mode").entity_id
    hass.config_entries.async_update_entry(entry, options={**entry.options, "language": "nl"})
    await hass.async_block_till_done()  # the update listener reloads the entry
    mode = state(hass, "sensor", "mode")
    assert mode.entity_id == before
    assert mode.attributes["friendly_name"] == "Pond Stand"


async def test_changing_the_water_type_renames_without_new_ids(hass: HomeAssistant, pond_states) -> None:
    from homeassistant.helpers import entity_registry as er

    entry = await setup_in(hass, "en", "en")
    registry = er.async_get(hass)
    keys = ("mode", "thermostat", "predicted_temperature", "cop_pond", "pond_volume", "cop_method")
    domains = {"mode": "sensor", "thermostat": "climate", "predicted_temperature": "sensor"}
    domains |= {"cop_pond": "sensor", "pond_volume": "number", "cop_method": "select"}
    before = {k: state(hass, domains[k], k).entity_id for k in keys}
    unique_ids = {e.unique_id for e in er.async_entries_for_config_entry(registry, entry.entry_id)}
    assert state(hass, "number", "pond_volume").attributes["friendly_name"] == "Pond Pond volume"

    hass.config_entries.async_update_entry(entry, options={**entry.options, "water_type": "pool"})
    await hass.async_block_till_done()  # the update listener reloads the entry

    assert {k: state(hass, domains[k], k).entity_id for k in keys} == before
    assert unique_ids == {e.unique_id for e in er.async_entries_for_config_entry(registry, entry.entry_id)}
    assert state(hass, "number", "pond_volume").attributes["friendly_name"] == "Pond Pool volume"
    assert state(hass, "sensor", "cop_pond").attributes["friendly_name"] == "Pond COP pool method"
    mode = state(hass, "sensor", "mode")
    assert mode.attributes["water_type"] == "pool"
    assert registry.async_get(mode.entity_id).translation_key == "mode_pool"
    assert registry.async_get(before["pond_volume"]).translation_key == "pool_volume"


async def test_entry_of_minor_version_1_is_migrated_to_a_pond(hass: HomeAssistant, pond_states) -> None:
    options = {k: v for k, v in DEFAULT_OPTIONS.items() if k != "water_type"}
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Pond",
        unique_id=CLIMATE,
        data=LINKS,
        options=options,
        version=2,
        minor_version=1,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    assert entry.version == 2 and entry.minor_version == 2
    assert entry.options == {**options, "water_type": "pond"}
    assert entry.data == LINKS


async def test_entry_without_language_option_is_automatic(hass: HomeAssistant, pond_states) -> None:
    options = {k: v for k, v in DEFAULT_OPTIONS.items() if k != "language"}
    entry = MockConfigEntry(
        domain=DOMAIN, title="Pond", unique_id=CLIMATE, data=LINKS, options=options, version=2
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    hass.data["_entry_id"] = entry.entry_id
    assert state(hass, "sensor", "mode").attributes["language"] == "auto"


async def test_flow_cop_shows_its_inlet_and_outlet_correction(hass: HomeAssistant, pond_states) -> None:
    entry = await setup_in(hass, "en", "auto")
    attrs = state(hass, "sensor", "cop_flow").attributes
    assert attrs["inlet"] == "heat_pump"
    assert attrs["offset_source"] == "none" and attrs["outlet_offset"] is None
    assert attrs["calibrating"] is True and attrs["calibration_hours"] == 0
    options = {**entry.options, "cop_inlet": "pond", "cop_outlet_correction": 0.28}
    hass.config_entries.async_update_entry(entry, options=options)
    await hass.async_block_till_done()  # the update listener reloads the entry
    attrs = state(hass, "sensor", "cop_flow").attributes
    assert attrs["inlet"] == "pond"
    assert attrs["offset_source"] == "manual" and attrs["outlet_offset"] == 0.28
    assert attrs["calibrating"] is False


async def test_lift_efficiency_attributes(hass: HomeAssistant, pond_states) -> None:
    await setup_in(hass, "en", "auto")
    attrs = state(hass, "sensor", "cop").attributes
    for key in ("lift_slope", "lift_factor", "lift_range", "lift_fit_hours", "lift_cells", "lift_now"):
        assert key in attrs
    assert attrs["lift_reference"] == 5.0
    assert attrs["lift_slope"] is None and attrs["lift_cells"] == {}  # no fit without data
    assert "rate_now" in state(hass, "sensor", "heating_rate_low").attributes


PRESETS = {**DEFAULT_OPTIONS, "preset_efficient": "quiet_heat", "preset_capacity": "quick_heat"}


def with_presets(hass: HomeAssistant, preset: str = "quiet_heat") -> None:
    attrs = hass.states.get(CLIMATE).attributes
    hass.states.async_set(
        CLIMATE, "heat", {**attrs, "preset_modes": ["quiet_heat", "quick_heat"], "preset_mode": preset}
    )


async def test_boost_switches_to_the_capacity_preset_and_back(hass: HomeAssistant, pond_states) -> None:
    from .conftest import POND

    hass.states.async_set(POND, "14.3", {"device_class": "temperature", "unit_of_measurement": "°C"})
    with_presets(hass)
    entry = await setup(hass, PRESETS)
    presets = async_mock_service(hass, "climate", "set_preset_mode")
    async_mock_service(hass, "climate", "set_temperature")
    hass.data["_entry_id"] = entry.entry_id
    assert state(hass, "sensor", "heating_rate_boost") is not None
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    assert entry.runtime_data.data.decision.mode == "boost"  # far below the band
    assert presets[-1].data == {"entity_id": CLIMATE, "preset_mode": "quick_heat"}
    assert state(hass, "sensor", "mode").attributes["preset"] == "quick_heat"
    sent = len(presets)
    with_presets(hass, "quick_heat")
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    assert len(presets) == sent  # already on the capacity preset: not sent again
    await hass.services.async_call("switch", "turn_off", {"entity_id": switch.entity_id}, blocking=True)
    await hass.async_block_till_done()
    assert presets[-1].data["preset_mode"] == "quiet_heat"  # control off: back to the efficient preset


async def test_without_presets_the_preset_is_never_changed(hass: HomeAssistant, pond_states) -> None:
    from .conftest import POND

    hass.states.async_set(POND, "14.3", {"device_class": "temperature", "unit_of_measurement": "°C"})
    with_presets(hass)
    entry = await setup(hass)
    presets = async_mock_service(hass, "climate", "set_preset_mode")
    async_mock_service(hass, "climate", "set_temperature")
    hass.data["_entry_id"] = entry.entry_id
    assert state(hass, "sensor", "heating_rate_boost") is None
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    await entry.runtime_data.async_replan()
    await hass.services.async_call("switch", "turn_off", {"entity_id": switch.entity_id}, blocking=True)
    await hass.async_block_till_done()
    assert entry.runtime_data.data.decision.mode == "high"
    assert not presets


async def test_quarters_on_the_capacity_preset_show_as_boost(hass: HomeAssistant, pond_states) -> None:
    import time

    from custom_components.pond_heatpump_price_planner.core.samples import Sample

    with_presets(hass, "quick_heat")
    entry = await setup(hass, PRESETS)
    hass.data["_entry_id"] = entry.entry_id
    coordinator = entry.runtime_data
    now = time.time() // 900 * 900
    coordinator.store.replace_samples(
        [
            Sample(t=now - 1800, pond=14.0, outdoor=-4, power=1100, preset="quick_heat"),
            Sample(t=now - 900, pond=14.1, outdoor=-4, power=950, preset="quiet_heat"),
        ]
    )
    coordinator.async_set_updated_data(coordinator.data)
    await hass.async_block_till_done()
    history = state(hass, "sensor", "mode").attributes["pond_history"]
    assert [p["mode"] for p in history] == ["boost", "high"]


async def control_on(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    hass.data["_entry_id"] = entry.entry_id
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()


async def test_flipping_inlet_does_not_send_a_new_setpoint_but_a_base_change_does(
    hass: HomeAssistant, pond_states
) -> None:
    import time

    from custom_components.pond_heatpump_price_planner.core.setpoint import FilteredBase

    from .conftest import INLET, POND, POWER

    sensor = {"device_class": "temperature", "unit_of_measurement": "°C"}
    hass.states.async_set(POND, "14.6", sensor)
    hass.states.async_set(POWER, "380", {"device_class": "power", "unit_of_measurement": "W"})
    entry = await setup(hass)
    calls = async_mock_service(hass, "climate", "set_temperature")
    await control_on(hass, entry)
    coordinator = entry.runtime_data
    sent = len(calls)
    assert sent and calls[-1].data["temperature"] in (15, 16)  # inlet 15 + low or high offset

    # an inlet that has been 15 for a quarter of an hour and flips to 14 for a moment
    coordinator.inlet_base = FilteredBase()
    coordinator.inlet_base.add(time.time() - 900, 15.0)
    for value in ("14", "15", "14", "15"):
        hass.states.async_set(INLET, value, sensor)
        await hass.async_block_till_done()
    assert len(calls) == sent

    # an inlet that has really dropped
    coordinator.inlet_base = FilteredBase()
    coordinator.inlet_base.add(time.time() - 900, 10.0)
    hass.states.async_set(INLET, "10", sensor)
    await hass.async_block_till_done()
    assert len(calls) == sent + 1
    assert calls[-1].data["temperature"] in (10, 11, 12)  # inlet 10 + low, high or start offset


async def test_shortfall_attribute_and_repair_issue_show_and_clear(hass: HomeAssistant, pond_states) -> None:
    from homeassistant.helpers import issue_registry as ir

    from .conftest import POND, POWER

    hass.states.async_set(POND, "14.3", {"device_class": "temperature", "unit_of_measurement": "°C"})
    hass.states.async_set(POWER, "380", {"device_class": "power", "unit_of_measurement": "W"})
    entry = await setup(hass)
    async_mock_service(hass, "climate", "set_temperature")
    shortfall = entry.runtime_data.controller.shortfall
    shortfall.settle = 0.0
    shortfall.repair_after = 0.0
    issue_id = f"heat_pump_underpowered_{entry.entry_id}"
    await control_on(hass, entry)
    assert entry.runtime_data.data.decision.mode == "high"  # far below the band
    assert state(hass, "sensor", "mode").attributes["shortfall"] is False
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id) is None

    await entry.runtime_data.async_replan()  # second low observation on high
    await hass.async_block_till_done()
    attributes = state(hass, "sensor", "mode").attributes
    assert attributes["shortfall"] is True and attributes["shortfall_since"] is not None
    assert state(hass, "climate", "thermostat").attributes["shortfall"] is True
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id) is not None

    hass.states.async_set(POWER, "1000", {"device_class": "power", "unit_of_measurement": "W"})
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    attributes = state(hass, "sensor", "mode").attributes
    assert attributes["shortfall"] is False and attributes["shortfall_since"] is None
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id) is None


async def test_start_updates_thermal_power_without_waiting_for_the_quarter(
    hass: HomeAssistant, pond_states
) -> None:
    from .conftest import POWER

    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    await entry.runtime_data.async_replan()
    await hass.async_block_till_done()
    assert state(hass, "sensor", "thermal_power").attributes["mode"] == "off"

    hass.states.async_set(POWER, "900", {"device_class": "power", "unit_of_measurement": "W"})
    await hass.async_block_till_done()
    assert state(hass, "sensor", "thermal_power").attributes["mode"] == "high"


async def test_accepted_loss_fit_survives_a_reload_of_the_store(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    fit = LossFit(0.6, 0.2, 100, 1000.0, 24.4)
    entry.runtime_data.store.set_loss_fit(fit)
    await entry.runtime_data.store.async_save()

    reloaded = PlannerStore(hass, entry.entry_id)
    await reloaded.async_load()
    assert reloaded.loss_fit == fit


async def test_cop_pond_sensor_tells_where_the_loss_fit_comes_from(hass: HomeAssistant, pond_states) -> None:
    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    attributes = state(hass, "sensor", "cop_pond").attributes
    assert attributes["loss_source"] == "none"  # no history, so no fresh and no stored fit
    assert attributes["loss_hours"] == 0 and attributes["loss_fitted_at"] is None
    assert attributes["loss_hours_needed"] == 48


async def test_a_fresh_loss_fit_is_stored_in_the_event_loop(hass: HomeAssistant, pond_states) -> None:
    """`_update_cop` runs in the executor; the store's save timers belong to the event loop (#84)."""
    entry = await setup(hass)
    coordinator = entry.runtime_data
    coordinator.settings[SET_VOLUME] = 20.0
    fit = LossFit(0.6, 0.2, 100, 1000.0, 24.4)
    threads: list[int] = []
    real = coordinator.store.set_loss_fit

    def record(value: LossFit) -> None:
        threads.append(threading.get_ident())
        real(value)

    with (
        patch("custom_components.pond_heatpump_price_planner.coordinator.fit_loss", return_value=fit),
        patch.object(coordinator.store, "set_loss_fit", record),
    ):
        await coordinator._async_update_cop(time.time())

    assert threads == [threading.get_ident()]
    assert coordinator.store.loss_fit == fit


async def test_missing_pond_temperature_raises_a_notification_and_caps_the_setpoint(
    hass: HomeAssistant, pond_states
) -> None:
    """The heat pump keeps heating up to the target, but does not follow a rising inlet (#85)."""
    from homeassistant.helpers import issue_registry as ir

    from .conftest import INLET, POND

    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    coordinator = entry.runtime_data
    issue_id = f"pond_sensor_missing_{entry.entry_id}"
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id) is None

    calls = async_mock_service(hass, "climate", "set_temperature")
    hass.states.async_set(CLIMATE, "heat", {**hass.states.get(CLIMATE).attributes, "temperature": 20})
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    hass.states.async_set(POND, "unavailable")
    hass.states.async_set(INLET, "30", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await coordinator.async_replan()
    await hass.async_block_till_done()

    issue = ir.async_get(hass).async_get_issue(DOMAIN, issue_id)
    assert issue is not None and not issue.is_fixable
    target = coordinator.settings[SET_TARGET]
    assert calls and calls[-1].data["temperature"] <= target + 2  # not the inlet of 30 °C plus an offset

    hass.states.async_set(POND, "14.9", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await coordinator.async_replan()
    await hass.async_block_till_done()
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id) is None


async def test_a_nan_pond_temperature_counts_as_missing(hass: HomeAssistant, pond_states) -> None:
    """`nan` parses as a float, but must not switch off the safety rules or break the setpoint (#87)."""
    from .conftest import POND

    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    coordinator = entry.runtime_data
    hass.states.async_set(POND, "nan", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await coordinator.async_replan()
    await hass.async_block_till_done()
    assert coordinator.data.decision.reason == "no_pond_temperature"
    assert coordinator.data.decision.mode == "low"


async def test_the_cop_calculation_does_not_write_shared_state(hass: HomeAssistant, pond_states) -> None:
    """`_calculate_cop` runs in the executor: it only reads. `_apply_cop` publishes it in the loop (#88)."""
    entry = await setup(hass)
    coordinator = entry.runtime_data
    coordinator.settings[SET_VOLUME] = 20.0
    before = (coordinator.data.cop, coordinator.data.loss_selection, coordinator.data.model_check)
    efficiency = coordinator.params.efficiency

    update = await hass.async_add_executor_job(coordinator._calculate_cop, time.time())

    assert (coordinator.data.cop, coordinator.data.loss_selection, coordinator.data.model_check) == before
    assert coordinator.params.efficiency is efficiency
    coordinator._apply_cop(update)
    assert coordinator.data.loss_selection is update.loss_selection
    assert coordinator.params.efficiency is update.efficiency


async def test_without_a_pond_temperature_a_stopped_heat_pump_stays_stopped_above_the_target(
    hass: HomeAssistant, pond_states
) -> None:
    """At or above the cap there is no start offset, and an inlet change is applied without a pond (#90)."""
    from .conftest import INLET, POND, POWER

    entry = await setup(hass)
    hass.data["_entry_id"] = entry.entry_id
    coordinator = entry.runtime_data
    target = coordinator.settings[SET_TARGET]
    calls = async_mock_service(hass, "climate", "set_temperature")
    hass.states.async_set(CLIMATE, "heat", {**hass.states.get(CLIMATE).attributes, "temperature": 30})
    hass.states.async_set(POWER, "0", {"device_class": "power", "unit_of_measurement": "W"})  # heat pump off
    switch = state(hass, "switch", "control")
    await hass.services.async_call("switch", "turn_on", {"entity_id": switch.entity_id}, blocking=True)
    hass.states.async_set(POND, "unavailable")
    temperature = {"device_class": "temperature", "unit_of_measurement": "°C"}
    hass.states.async_set(INLET, str(target + 1), temperature)
    await coordinator.async_replan()
    await hass.async_block_till_done()
    assert calls and calls[-1].data["temperature"] <= target  # not target + 2: the pump must not start

    # the inlet cools below the target: the setpoint follows at once, although there is no pond reading
    count = len(calls)
    hass.states.async_set(INLET, str(target - 3), temperature)
    await hass.async_block_till_done()
    assert len(calls) > count and calls[-1].data["temperature"] > target - 3
