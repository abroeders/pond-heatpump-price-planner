# Water type: pond or swimming pool

- Issue: #75
- Status: **approved**
- Date: 2026-12-05
- Follows: `2026-11-17-entities-and-configuration.md`, `2026-11-17-repository-scaffold.md`

## 1. Purpose

The integration works just as well for a swimming pool as for a pond, but every text talks about a pond and
its fish. This design adds a *water type* (`pond` or `pool`) per config entry. Texts, entity names, icons and
the card follow it. Model, planner, control and safety do not look at it: the learned model already adapts to
whatever body of water it heats.

## 2. Setting

- New key `water_type` in `entry.options`, values `pond` (default) and `pool` (`WaterType` enum in `const.py`).
- Config flow: the first step (`user`) asks for the name and the water type only. It then continues with a
  type-specific sensor step, `water_pond` or `water_pool`. Both use the same schema (`STEP_POND` today, renamed
  `STEP_WATER`) but have their own translated title, description and field labels.
- Reconfigure: `reconfigure_pond` / `reconfigure_pool`, chosen from the current type.
- Options: `init` shows the water type as a select field at the top and redirects to `settings_pond` /
  `settings_pool` with the existing options schema. Changing the type reloads the entry, like any other option.
- Migration: config entry minor version 2.1 → 2.2 adds `water_type: pond` to the options. Nothing else
  changes, so existing installations behave exactly as before.

Home Assistant translates field labels per step, without placeholders. Separate steps per type are therefore
the only way to give a pool owner pool wording in the dialogs. The schemas are shared, so this adds
translation strings but no logic.

## 3. Entity names, states and attributes

Entity keys stay as they are, so unique IDs (`{entry_id}_{key}`) and entity IDs never change. Only the
**translation key** depends on the type:

| Entity key              | pond translation key    | pool translation key         |
|-------------------------|-------------------------|------------------------------|
| `predicted_temperature` | `predicted_temperature` | `predicted_temperature_pool` |
| `cop_pond`              | `cop_pond`              | `cop_pool`                   |
| `pond_volume`           | `pond_volume`           | `pool_volume`                |
| `cop_method`            | `cop_method`            | `cop_method_pool`            |
| `thermostat`, `mode`    | unchanged (reason texts: see below) | `thermostat_pool`, `mode_pool` |

A small `TranslationKeys` strategy (`water_type.py`, pure Python) maps `(key, water_type)` to the translation
key; `PlannerEntity` uses it instead of setting `_attr_translation_key = key`. `PlannerTexts` (language.py)
looks names and attribute texts up via the same mapping, so the fixed-language option keeps working.

State and attribute texts that mention the pond (`cop_method` state `pond`, reason `no_pond_temperature`)
get pool variants under the pool translation keys. The option value `pond` of the `cop_inlet` selector gets
a separate selector translation key `cop_inlet_pool`. The stored values (`pond`, `no_pond_temperature`) stay
the same; only their displayed text differs.

Wording in English / Dutch: *pond / vijver* ↔ *pool / zwembad*; "for the fish" is dropped in pool texts.

## 4. Icons

New `icons.json` with an icon per translation key, so the icon follows the type:

| Entity                  | pond                    | pool                    |
|-------------------------|-------------------------|-------------------------|
| `predicted_temperature` | `mdi:fish`              | `mdi:pool-thermometer`  |
| `pond_volume`           | `mdi:waves`             | `mdi:pool`              |
| `cop_pond`              | `mdi:fish`              | `mdi:pool`              |
| `thermostat`            | `mdi:heat-pump`         | `mdi:heat-pump`         |

Other entities keep their current (device-class) icons.

**Brand icon.** The integration icon belongs to the domain and is the same for every entry. The koi is
replaced by a neutral design: a blue water surface with ripples and a warm thermometer rising from it, in
the same flat style. Sources `brand/icon.svg` and `brand/dark_icon.svg`, PNGs via `scripts/render_icons.py`.

## 5. Card

- The main sensor (`mode`) gets the attribute `water_type`. The card reads it in `viewmodel.ts`.
- `localize.ts` gets pool variants of the texts that mention the pond (`pond`, legends, history title,
  waiting reason), chosen by a `waterType` argument of the localizer.
- `illustration.ts` draws a pool when `water_type` is `pool`: a rectangular basin with tiled edge and a
  ladder, no fish or plants. The heat pump, pump and pipes stay the same. Without the attribute (older
  integration version) the card shows the pond.

## 6. Code structure

| File                    | Change |
|-------------------------|--------|
| `const.py`              | `WaterType`, `OPT_WATER_TYPE`, default `pond` |
| `water_type.py` (new)   | `TranslationKeys`: `(key, WaterType) → translation key` |
| `config_flow.py`        | name + type step, type-specific sensor/reconfigure/settings steps |
| `__init__.py`           | migration 2.1 → 2.2 |
| `entity.py`             | translation key via `TranslationKeys` |
| `language.py`           | lookups via `TranslationKeys` |
| `sensor.py`             | `water_type` attribute on `mode` |
| `strings.json`, `translations/en.json`, `nl.json` | pool variants |
| `icons.json` (new)      | icons per translation key |
| `frontend/src/*`        | localizer, viewmodel, pool illustration; rebuilt bundle |
| `brand/*`               | neutral icon |

Design pattern: **Strategy** (translation keys per water type), listed in `docs/architecture.md`.

## 7. Tests

- `tests/`: `TranslationKeys` for both types; every pool translation key exists in en and nl, and every
  translation key has an icon.
- `tests_ha/`: config flow for pond and pool (correct step ids, stored `water_type`), options change of type
  (entity names change, entity IDs and unique IDs do not), migration 2.1 → 2.2.
- `frontend/`: localizer and illustration for both types, fallback to pond without the attribute.

## 8. Documentation

The documentation site (MkDocs, every page in `mkdocs.yml` `nav`) covers both water types:

- General wording becomes "pond or pool" / "water" on all pages (`README.md`, `installation.md`,
  `configuration.md`, `fixed-tariff.md`, `entities.md`, `card.md`, `dashboard.md`, `how-it-works.md`,
  `cop.md`, `faq.md`, `troubleshooting.md`). Facts about the reference installation stay "pond".
- `installation.md`: the new first step with the water type. `configuration.md`: the water type option and
  what changing it does (names and icons only, entity IDs stay).
- `entities.md`: entity names for both types (pond / pool column) and their icons.
- `card.md`: the pool illustration, with a screenshot rendered by `scripts/screenshot_card.py`.
- `faq.md`: new question "Does it work for a swimming pool?".
- Site logo and favicon follow the new brand icon automatically (`docs/hooks.py` copies `brand/icon.svg`). The main README is updated the same way.

UML in `docs/architecture.md`: class diagram (`TranslationKeys`, `PlannerEntity`, `PlannerTexts`), config
flow sequence diagram, design-principles table.

## 9. Out of scope

- Different defaults, limits or behaviour per water type.
- Renaming the domain, entity keys or internal identifiers (`pond_temperature` etc.).
- A per-entry brand icon (not possible in Home Assistant).
