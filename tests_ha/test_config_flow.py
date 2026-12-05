from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.pond_heatpump_price_planner.const import DEFAULT_OPTIONS, DOMAIN

from .conftest import CLIMATE, INLET, LINKS, OUTDOOR, OUTLET, POND, POWER, PRICE

SETTINGS = {k: v for k, v in DEFAULT_OPTIONS.items() if k != "water_type"}


async def test_full_flow_creates_entry(hass: HomeAssistant, pond_states) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "user"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Pond", "water_type": "pond"}
    )
    assert result["step_id"] == "water_pond"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "pond_temperature": POND,
            "heat_pump": CLIMATE,
            "power": POWER,
            "inlet_temperature": INLET,
            "outdoor_temperature": OUTDOOR,
        },  # fmt: skip
    )
    assert result["step_id"] == "prices"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"price": PRICE})
    assert result["step_id"] == "solar"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["step_id"] == "cop"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"outlet_temperature": OUTLET})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Pond"
    assert result["data"]["price"] == PRICE and result["data"]["outlet_temperature"] == OUTLET
    assert "name" not in result["data"] and "weather" not in result["data"]
    assert "water_type" not in result["data"]
    assert result["options"] == DEFAULT_OPTIONS and result["options"]["water_type"] == "pond"


async def test_pool_flow_uses_the_pool_step_and_stores_the_type(hass: HomeAssistant, pond_states) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Pool", "water_type": "pool"}
    )
    assert result["step_id"] == "water_pool"
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {"pond_temperature": POND, "heat_pump": CLIMATE, "power": POWER, "outdoor_temperature": OUTDOOR},
    )
    for step in ("prices", "solar", "cop"):
        assert result["step_id"] == step
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Pool" and result["data"]["pond_temperature"] == POND
    assert result["options"] == {**DEFAULT_OPTIONS, "water_type": "pool"}
    assert result["result"].unique_id == CLIMATE


async def test_price_sensor_without_list_is_refused(hass: HomeAssistant, pond_states) -> None:
    hass.states.async_set("sensor.plain_price", "0.31")
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Pond", "water_type": "pond"}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "pond_temperature": POND,
            "heat_pump": CLIMATE,
            "power": POWER,
            "outdoor_temperature": OUTDOOR,
        },
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"price": "sensor.plain_price"}
    )
    assert result["type"] is FlowResultType.FORM and result["errors"] == {"price": "price_not_recognised"}


async def test_same_heat_pump_twice_is_aborted(hass: HomeAssistant, pond_states) -> None:
    MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, version=2).add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], {"name": "Pond", "water_type": "pond"}
    )
    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            "pond_temperature": POND,
            "heat_pump": CLIMATE,
            "power": POWER,
            "outdoor_temperature": OUTDOOR,
        },
    )
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "already_configured"


async def options_settings(hass: HomeAssistant, entry: MockConfigEntry, water_type: str) -> dict:
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "init"
    assert "water_type" in result["data_schema"].schema
    return await hass.config_entries.options.async_configure(result["flow_id"], {"water_type": water_type})


async def test_options_flow(hass: HomeAssistant, pond_states) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2)
    entry.add_to_hass(hass)
    result = await options_settings(hass, entry, "pond")
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "settings_pond"
    assert "water_type" not in result["data_schema"].schema
    new = {**SETTINGS, "price_multiplier": 1.21, "price_addition": 0.1357, "overshoot": 1.6}
    result = await hass.config_entries.options.async_configure(result["flow_id"], new)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["price_multiplier"] == 1.21
    assert entry.options["overshoot"] == 1.6
    assert entry.options["water_type"] == "pond"


async def test_options_flow_with_presets(hass: HomeAssistant, pond_states) -> None:
    attrs = hass.states.get(CLIMATE).attributes
    hass.states.async_set(CLIMATE, "heat", {**attrs, "preset_modes": ["quiet_heat", "quick_heat"]})
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2)
    entry.add_to_hass(hass)
    result = await options_settings(hass, entry, "pond")
    assert "preset_capacity" in result["data_schema"].schema
    half = {**SETTINGS, "preset_efficient": "quiet_heat"}
    result = await hass.config_entries.options.async_configure(result["flow_id"], half)
    assert result["type"] is FlowResultType.FORM and result["errors"] == {
        "preset_capacity": "presets_incomplete"
    }
    both = {**half, "preset_capacity": "quick_heat"}
    result = await hass.config_entries.options.async_configure(result["flow_id"], both)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["preset_capacity"] == "quick_heat"


async def test_options_flow_without_presets_has_no_preset_fields(hass: HomeAssistant, pond_states) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2)
    entry.add_to_hass(hass)
    result = await options_settings(hass, entry, "pond")
    assert "preset_capacity" not in result["data_schema"].schema


async def test_options_flow_changes_the_water_type(hass: HomeAssistant, pond_states) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2)
    entry.add_to_hass(hass)
    result = await options_settings(hass, entry, "pool")
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "settings_pool"
    result = await hass.config_entries.options.async_configure(result["flow_id"], SETTINGS)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["water_type"] == "pool"
    await hass.async_block_till_done()
    await hass.config_entries.async_unload(entry.entry_id)


async def test_reconfigure_removes_an_emptied_link(hass: HomeAssistant, pond_states) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=DEFAULT_OPTIONS, version=2)
    entry.add_to_hass(hass)
    result = await entry.start_reconfigure_flow(hass)
    assert result["step_id"] == "reconfigure_pond"
    pond_step = {k: LINKS[k] for k in ("pond_temperature", "heat_pump", "power", "outdoor_temperature")}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], pond_step)  # inlet emptied
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"price": PRICE})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"outlet_temperature": OUTLET})
    assert result["type"] is FlowResultType.ABORT and result["reason"] == "reconfigure_successful"
    assert "inlet_temperature" not in entry.data and entry.data["price"] == PRICE
    await hass.async_block_till_done()
    await hass.config_entries.async_unload(entry.entry_id)  # the reload after reconfigure set it up


async def test_reconfigure_of_a_pool_uses_the_pool_step(hass: HomeAssistant, pond_states) -> None:
    options = {**DEFAULT_OPTIONS, "water_type": "pool"}
    entry = MockConfigEntry(domain=DOMAIN, unique_id=CLIMATE, data=LINKS, options=options, version=2)
    entry.add_to_hass(hass)
    result = await entry.start_reconfigure_flow(hass)
    assert result["type"] is FlowResultType.FORM and result["step_id"] == "reconfigure_pool"
