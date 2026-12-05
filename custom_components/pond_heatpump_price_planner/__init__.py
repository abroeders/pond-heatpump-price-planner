"""Pond/Pool Heat Pump Price Planner: plans a pond heat pump on quarter-hour electricity prices."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .const import CARD_FILE, CARD_URL, DOMAIN, OPT_LANGUAGE, OPT_WATER_TYPE, WaterType
from .coordinator import PlannerCoordinator
from .language import PlannerTexts

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[Platform] = [
    Platform.CLIMATE,
    Platform.SENSOR,
    Platform.NUMBER,
    Platform.SWITCH,
    Platform.SELECT,
    Platform.BUTTON,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type PlannerConfigEntry = ConfigEntry[PlannerCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the Lovelace card and load it on every dashboard (no manual resource needed)."""
    await async_register_card(hass)
    return True


async def async_register_card(hass: HomeAssistant) -> bool:
    """Register the card's static path and extra module URL; skipped without http or frontend (tests)."""
    if getattr(hass, "http", None) is None or "frontend" not in hass.config.components:
        return False
    from homeassistant.components.frontend import add_extra_js_url
    from homeassistant.components.http import StaticPathConfig

    path = Path(__file__).parent / "frontend" / CARD_FILE
    await hass.http.async_register_static_paths([StaticPathConfig(CARD_URL, str(path), True)])
    version = (await async_get_integration(hass, DOMAIN)).version
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: PlannerConfigEntry) -> bool:
    """Set up a planner: load its store, start its timers and listeners, add the entities."""
    _remove_replaced_entities(hass, entry)
    coordinator = PlannerCoordinator(hass, entry)
    try:
        await coordinator.async_start()
    except Exception:
        await coordinator.async_stop()  # no timers or listeners may outlive a failed setup
        raise
    coordinator.texts = await PlannerTexts.async_load(
        hass, coordinator.options[OPT_LANGUAGE], coordinator.options[OPT_WATER_TYPE]
    )
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    return True


def _remove_replaced_entities(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """0.2.0: the target temperature number became the thermostat climate entity."""
    registry = er.async_get(hass)
    if entity_id := registry.async_get_entity_id(Platform.NUMBER, DOMAIN, f"{entry.entry_id}_target"):
        registry.async_remove(entity_id)


async def async_unload_entry(hass: HomeAssistant, entry: PlannerConfigEntry) -> bool:
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        await entry.runtime_data.async_stop()
    return unloaded


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Delete the stored samples and model when the entry is removed."""
    from .storage import PlannerStore

    await PlannerStore(hass, entry.entry_id).async_remove()


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Version 1 entries (the empty scaffold of v0.0.x) have no links: they must be added again.

    Minor version 2 added the water type; existing installations are ponds.
    """
    if entry.version == 1:
        _LOGGER.error(
            "The entry '%s' was created by a development version without links to entities. "
            "Remove it and add the integration again",
            entry.title,
        )
        return False
    if entry.version == 2 and entry.minor_version < 2:
        hass.config_entries.async_update_entry(
            entry, options={OPT_WATER_TYPE: WaterType.POND.value, **entry.options}, minor_version=2
        )
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
