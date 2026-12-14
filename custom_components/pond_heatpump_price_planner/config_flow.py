"""Config flow (water type, then links to other entities), reconfigure flow and options flow (tuning).

The steps for the water sensors and for the tuning values exist per water type, for their texts only.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol
from homeassistant.components.climate import ATTR_PRESET_MODES
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_NAME
from homeassistant.core import callback
from homeassistant.helpers import selector
from homeassistant.util import dt as dt_util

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
    CONF_SOLAR_FORECAST,
    CONF_SURPLUS,
    CONF_SURPLUS_TYPE,
    CONF_WEATHER,
    COP_INLETS,
    DEFAULT_NAME,
    DEFAULT_OPTIONS,
    DOMAIN,
    LANGUAGE_OPTIONS,
    OPT_ALLOW_HIGH,
    OPT_BASE_LOAD,
    OPT_COP_INLET,
    OPT_COP_OUTLET_CORRECTION,
    OPT_COP_WINDOW,
    OPT_FEED_IN_ADDITION,
    OPT_FEED_IN_MULTIPLIER,
    OPT_FORECAST_ADDITION,
    OPT_FORECAST_MULTIPLIER,
    OPT_HIGH_W,
    OPT_HORIZON,
    OPT_LANGUAGE,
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
    OPT_PRICE_ADDITION,
    OPT_PRICE_MULTIPLIER,
    OPT_RUN_THRESHOLD,
    OPT_SETTLE,
    OPT_START_PENALTY,
    OPT_SURCHARGE,
    OPT_SURCHARGE_AUTO,
    OPT_WATER_TYPE,
    SURPLUS_TYPES,
    WaterType,
)
from .core.prices import parse_intervals
from .water_type import TranslationKeys


def _entity(domain: str, device_class: str | None = None) -> selector.EntitySelector:
    if device_class:
        return selector.EntitySelector(
            selector.EntitySelectorConfig(domain=domain, device_class=device_class)
        )
    return selector.EntitySelector(selector.EntitySelectorConfig(domain=domain))


def _number(
    minimum: float, maximum: float, step: float | str, unit: str | None = None
) -> selector.NumberSelector:
    config = selector.NumberSelectorConfig(
        min=minimum, max=maximum, step=step, mode=selector.NumberSelectorMode.BOX
    )
    if unit:
        config = selector.NumberSelectorConfig(
            min=minimum,
            max=maximum,
            step=step,
            mode=selector.NumberSelectorMode.BOX,
            unit_of_measurement=unit,
        )
    return selector.NumberSelector(config)


STEP_WATER = vol.Schema(
    {
        vol.Required(CONF_POND): _entity("sensor", "temperature"),
        vol.Required(CONF_CLIMATE): _entity("climate"),
        vol.Required(CONF_POWER): _entity("sensor", "power"),
        vol.Optional(CONF_INLET): _entity("sensor", "temperature"),
        vol.Required(CONF_OUTDOOR): _entity("sensor", "temperature"),
    }
)
WATER_TYPE_SELECTOR = selector.SelectSelector(
    selector.SelectSelectorConfig(options=[w.value for w in WaterType], translation_key=OPT_WATER_TYPE)
)
STEP_USER = vol.Schema(
    {
        vol.Required(CONF_NAME, default=DEFAULT_NAME): str,
        vol.Required(OPT_WATER_TYPE, default=WaterType.POND.value): WATER_TYPE_SELECTOR,
    }
)
STEP_PRICES = vol.Schema(
    {
        vol.Optional(CONF_PRICE): _entity("sensor"),
        vol.Optional(CONF_PRICE_FORECAST): _entity("sensor"),
        vol.Optional(CONF_WEATHER): _entity("weather"),
    }
)
STEP_SOLAR = vol.Schema(
    {
        vol.Optional(CONF_SURPLUS): _entity("sensor", "power"),
        vol.Optional(CONF_SURPLUS_TYPE, default="pv_power"): selector.SelectSelector(
            selector.SelectSelectorConfig(options=list(SURPLUS_TYPES), translation_key=CONF_SURPLUS_TYPE)
        ),
        vol.Optional(CONF_SOLAR_FORECAST): _entity("sensor"),
    }
)
STEP_COP = vol.Schema(
    {
        vol.Optional(CONF_OUTLET): _entity("sensor", "temperature"),
        vol.Optional(CONF_ENERGY): _entity("sensor", "energy"),
        vol.Optional(CONF_AIR_INLET): _entity("sensor", "temperature"),
        vol.Optional(CONF_CIRCULATION): _entity("binary_sensor"),
    }
)


class PondPlannerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Links the planner to the water, the heat pump and the optional price, weather, solar and COP."""

    VERSION = 2
    MINOR_VERSION = 2

    def __init__(self) -> None:
        self._data: dict[str, Any] = {}
        self._title = DEFAULT_NAME
        self._reconfigure = False
        self._water_type = WaterType.POND

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return PondPlannerOptionsFlow()

    def _check_prices(self, user_input: dict[str, Any]) -> dict[str, str]:
        """A price sensor must publish a price list in a recognised format."""
        for key in (CONF_PRICE, CONF_PRICE_FORECAST):
            entity_id = user_input.get(key)
            if not entity_id:
                continue
            state = self.hass.states.get(entity_id)
            if state is None or not parse_intervals(state.attributes, dt_util.get_default_time_zone()):
                return {key: "price_not_recognised"}
        return {}

    async def _step(
        self,
        step_id: str,
        schema: vol.Schema,
        user_input: dict[str, Any] | None,
        next_step: Callable[[], Awaitable[ConfigFlowResult]],
        validate: Callable[[dict[str, Any]], dict[str, str]] | None = None,
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = validate(user_input) if validate else {}
            if not errors:
                for key in schema.schema:  # an emptied optional field removes the link
                    self._data.pop(str(key), None)
                self._data.update({k: v for k, v in user_input.items() if v not in (None, "")})
                return await next_step()
        return self.async_show_form(
            step_id=step_id,
            data_schema=self.add_suggested_values_to_schema(schema, user_input or self._data),
            errors=errors,
        )

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=STEP_USER)
        self._title = user_input[CONF_NAME]
        self._water_type = WaterType(user_input[OPT_WATER_TYPE])
        if self._water_type is WaterType.POOL:
            return await self.async_step_water_pool()
        return await self.async_step_water_pond()

    async def async_step_water_pond(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._water("water_pond", user_input)

    async def async_step_water_pool(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._water("water_pool", user_input)

    async def _water(self, step_id: str, user_input: dict[str, Any] | None) -> ConfigFlowResult:
        if user_input is not None:
            await self.async_set_unique_id(user_input[CONF_CLIMATE])
            self._abort_if_unique_id_configured()
        return await self._step(step_id, STEP_WATER, user_input, self.async_step_prices)

    async def async_step_prices(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._step("prices", STEP_PRICES, user_input, self.async_step_solar, self._check_prices)

    async def async_step_solar(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._step("solar", STEP_SOLAR, user_input, self.async_step_cop)

    async def async_step_cop(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._step("cop", STEP_COP, user_input, self._async_finish)

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        entry = self._get_reconfigure_entry()
        self._reconfigure = True
        self._data = dict(entry.data)
        self._water_type = WaterType(entry.options.get(OPT_WATER_TYPE, WaterType.POND))
        if self._water_type is WaterType.POOL:
            return await self.async_step_reconfigure_pool()
        return await self.async_step_reconfigure_pond()

    async def async_step_reconfigure_pond(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._step("reconfigure_pond", STEP_WATER, user_input, self.async_step_prices)

    async def async_step_reconfigure_pool(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._step("reconfigure_pool", STEP_WATER, user_input, self.async_step_prices)

    async def _async_finish(self) -> ConfigFlowResult:
        if self._reconfigure:
            return self.async_update_reload_and_abort(self._get_reconfigure_entry(), data=self._data)
        options = {**DEFAULT_OPTIONS, OPT_WATER_TYPE: self._water_type.value}
        return self.async_create_entry(title=self._title, data=self._data, options=options)


OPTIONS_SCHEMA = vol.Schema(
    {
        vol.Required(OPT_PRICE_MULTIPLIER): _number(0, 10, 0.001),
        vol.Required(OPT_PRICE_ADDITION): _number(-2, 2, "any", "EUR/kWh"),
        vol.Required(OPT_FORECAST_MULTIPLIER): _number(0, 10, 0.001),
        vol.Required(OPT_FORECAST_ADDITION): _number(-2, 2, "any", "EUR/kWh"),
        vol.Required(OPT_FEED_IN_MULTIPLIER): _number(0, 10, 0.001),
        vol.Required(OPT_FEED_IN_ADDITION): _number(-2, 2, "any", "EUR/kWh"),
        vol.Required(OPT_BASE_LOAD): _number(0, 5000, 10, "W"),
        vol.Required(OPT_START_PENALTY): _number(0, 1, 0.01, "EUR"),
        vol.Required(OPT_MARGIN): _number(0, 0.2, 0.01, "K"),
        vol.Required(OPT_OVERSHOOT): _number(1, 2, 0.1),
        vol.Required(OPT_ALLOW_HIGH): selector.BooleanSelector(),
        vol.Required(OPT_SURCHARGE_AUTO): selector.BooleanSelector(),
        vol.Required(OPT_SURCHARGE): _number(0, 2, 0.01, "EUR/kWh"),
        vol.Required(OPT_HORIZON): _number(6, 48, 1, "h"),
        vol.Required(OPT_OFFSET_OFF): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_OFFSET_LOW): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_OFFSET_HIGH): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_OFFSET_BOOST): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_OFFSET_BOOST_LOW): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_OFFSET_START): _number(-5, 5, 0.5, "K"),
        vol.Required(OPT_LOW_W): _number(0, 5000, 10, "W"),
        vol.Required(OPT_HIGH_W): _number(0, 10000, 10, "W"),
        vol.Required(OPT_COP_WINDOW): _number(7, 42, 1, "d"),
        vol.Required(OPT_RUN_THRESHOLD): _number(0, 2000, 10, "W"),
        vol.Required(OPT_SETTLE): _number(0, 120, 1, "min"),
        vol.Required(OPT_COP_INLET): selector.SelectSelector(
            selector.SelectSelectorConfig(options=list(COP_INLETS), translation_key=OPT_COP_INLET)
        ),
        vol.Optional(OPT_COP_OUTLET_CORRECTION): _number(-2, 2, 0.01, "K"),
        vol.Required(OPT_LANGUAGE): selector.SelectSelector(
            selector.SelectSelectorConfig(options=list(LANGUAGE_OPTIONS), translation_key=OPT_LANGUAGE)
        ),
    }
)


def options_schema(presets: list[str], water_type: str = WaterType.POND) -> vol.Schema:
    """The settings form; the preset fields only when the heat pump has presets."""
    schema = OPTIONS_SCHEMA
    if water_type == WaterType.POOL:
        inlet = selector.SelectSelector(
            selector.SelectSelectorConfig(
                options=list(COP_INLETS), translation_key=TranslationKeys(water_type).key(OPT_COP_INLET)
            )
        )
        schema = schema.extend({vol.Required(OPT_COP_INLET): inlet})
    if not presets:
        return schema
    choice = selector.SelectSelector(
        selector.SelectSelectorConfig(options=presets, mode=selector.SelectSelectorMode.DROPDOWN)
    )
    return schema.extend(
        {vol.Optional(OPT_PRESET_EFFICIENT): choice, vol.Optional(OPT_PRESET_CAPACITY): choice}
    )


class PondPlannerOptionsFlow(OptionsFlow):
    """The water type first, then all tuning values in one form; saving reloads the entry."""

    def __init__(self) -> None:
        self._water_type = WaterType.POND

    def _presets(self) -> list[str]:
        state = self.hass.states.get(self.config_entry.data.get(CONF_CLIMATE, ""))
        return [str(p) for p in (state.attributes.get(ATTR_PRESET_MODES) or [])] if state else []

    def _current(self) -> dict[str, Any]:
        return {**DEFAULT_OPTIONS, **self.config_entry.options}

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._water_type = WaterType(user_input[OPT_WATER_TYPE])
            if self._water_type is WaterType.POOL:
                return await self.async_step_settings_pool()
            return await self.async_step_settings_pond()
        schema = vol.Schema({vol.Required(OPT_WATER_TYPE): WATER_TYPE_SELECTOR})
        return self.async_show_form(
            step_id="init", data_schema=self.add_suggested_values_to_schema(schema, self._current())
        )

    async def async_step_settings_pond(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._settings("settings_pond", user_input)

    async def async_step_settings_pool(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return await self._settings("settings_pool", user_input)

    async def _settings(self, step_id: str, user_input: dict[str, Any] | None) -> ConfigFlowResult:
        schema = options_schema(self._presets(), self._water_type)
        if user_input is None:
            return self.async_show_form(
                step_id=step_id, data_schema=self.add_suggested_values_to_schema(schema, self._current())
            )
        errors = {}
        efficient, capacity = user_input.get(OPT_PRESET_EFFICIENT), user_input.get(OPT_PRESET_CAPACITY)
        if bool(efficient) != bool(capacity) or (efficient and efficient == capacity):
            errors[OPT_PRESET_CAPACITY] = "presets_incomplete"
        if not errors:
            return self.async_create_entry(data={**user_input, OPT_WATER_TYPE: self._water_type.value})
        return self.async_show_form(
            step_id=step_id,
            data_schema=self.add_suggested_values_to_schema(schema, user_input),
            errors=errors,
        )
