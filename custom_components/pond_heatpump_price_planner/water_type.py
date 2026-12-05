"""Translation keys per water type (Strategy), independent of Home Assistant."""

from __future__ import annotations

POOL = "pool"

# entity (or selector) key → translation key of a pool; every other key is the same for both types
POOL_KEYS = {
    "predicted_temperature": "predicted_temperature_pool",
    "cop_pond": "cop_pool",
    "pond_volume": "pool_volume",
    "cop_method": "cop_method_pool",
    "thermostat": "thermostat_pool",
    "mode": "mode_pool",
    "cop_inlet": "cop_inlet_pool",
}


class TranslationKeys:
    """Maps the key of an entity to the translation key of its water type; unknown types are a pond."""

    def __init__(self, water_type: str = "pond") -> None:
        self.water_type = POOL if water_type == POOL else "pond"

    def key(self, key: str) -> str:
        if self.water_type == POOL:
            return POOL_KEYS.get(key, key)
        return key
