"""Translation keys per water type, and the translation and icon files that must cover them."""

import json
from pathlib import Path

import pytest
from water_type import POOL_KEYS, TranslationKeys

INTEGRATION = Path(__file__).parent.parent / "custom_components" / "pond_heatpump_price_planner"
ICON_KEYS = ("predicted_temperature", "pond_volume", "cop_pond", "thermostat")  # entities with an own icon


def load(name: str) -> dict:
    return json.loads((INTEGRATION / name).read_text(encoding="utf-8"))


def entity_keys(translations: dict) -> set[str]:
    return {key for platform in translations["entity"].values() for key in platform}


def test_pond_keys_are_the_entity_keys():
    keys = TranslationKeys("pond")
    assert all(keys.key(k) == k for k in (*POOL_KEYS, "next_start", "band"))


def test_pool_keys_replace_the_pond_texts():
    keys = TranslationKeys("pool")
    assert keys.key("cop_pond") == "cop_pool"
    assert keys.key("pond_volume") == "pool_volume"
    assert keys.key("thermostat") == "thermostat_pool"
    assert keys.key("mode") == "mode_pool"
    assert keys.key("next_start") == "next_start"


def test_unknown_water_type_is_a_pond():
    assert TranslationKeys("lake").key("mode") == "mode"


@pytest.mark.parametrize("name", ["strings.json", "translations/en.json", "translations/nl.json"])
def test_every_pool_key_is_translated(name):
    translations = load(name)
    pool_entities = {v for k, v in POOL_KEYS.items() if k != "cop_inlet"}
    assert pool_entities <= entity_keys(translations)
    assert POOL_KEYS["cop_inlet"] in translations["selector"]


def values(node) -> list[str]:
    if isinstance(node, dict):
        return [v for child in node.values() for v in values(child)]
    return [node.lower()]


@pytest.mark.parametrize(
    ("name", "words"), [("translations/en.json", ("pond", "fish")), ("translations/nl.json", ("vijver",))]
)
def test_pool_texts_have_no_pond_or_fish(name, words):
    translations = load(name)
    steps = {**translations["config"]["step"], **translations["options"]["step"]}
    texts = {k: v for k, v in steps.items() if k.endswith("_pool")}
    for platform in translations["entity"].values():
        texts |= {k: v for k, v in platform.items() if k in POOL_KEYS.values()}
    texts["cop_inlet_pool"] = translations["selector"]["cop_inlet_pool"]
    assert len(texts) == 10
    for key, node in texts.items():
        assert not [t for t in values(node) if any(w in t for w in words)], key


def test_en_json_is_strings_json():
    assert load("translations/en.json") == load("strings.json")


def test_every_translation_key_has_an_icon():
    icons = {key for platform in load("icons.json")["entity"].values() for key in platform}
    for water_type in ("pond", "pool"):
        keys = TranslationKeys(water_type)
        assert {keys.key(k) for k in ICON_KEYS} <= icons
