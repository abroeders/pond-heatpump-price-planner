# Entities

All entities belong to one device per planner. Entity IDs are derived from the device name, e.g.
`sensor.pond_mode` for a planner named "Pond" (or `sensor.pool_mode` for one named "Pool"). The keys below are
the stable part of the unique ID. The water type (pond or pool) only changes a few names and icons, see
[Pond and pool names](#pond-and-pool-names).

![The device page of a planner with its entities](images/ha-device.png)

## Thermostat

| Key | Type | Meaning |
|---|---|---|
| `thermostat` | climate | the water as a thermostat: current temperature = pond or pool temperature, target temperature (5–28 °C, step 0.1), HVAC action *heating* when the applied mode is low or high and *idle* when off. Only the HVAC mode *heat* exists; whether the planner controls the heat pump is the `control` switch. Attributes: `mode`, `reason`, `reason_text`, `band`, `ceiling` (target + overshoot × band: above it the safety rule switches off), `control`. |

Set the target with the thermostat card, the more-info dialog, `climate.set_temperature` or a voice assistant.
Until version 0.1.0 the target was a number entity; it is removed automatically.

## Settings

| Key | Type | Unit / options | Meaning |
|---|---|---|---|
| `band` | number | °C, 0.1–1.0, step 0.05 | the water may move this far above and below the target |
| `pond_volume` | number | m³, 1–500, step 0.25 | water volume; needed for the pond or pool COP, heat loss and thermal power |
| `flow` | number | m³/h, 0.5–20, step 0.25 | flow through the heat pump; needed for the flow COP |
| `control` | switch | on/off | off: plan and show only (dry run); on: control the heat pump |
| `insulation_cover` | switch | on/off | tells the model the cover is on; optional, the model also learns it within a week |
| `cop_method` | select | `flow`, `pond`, `average` | what the COP sensor shows |
| `relearn` | button | – | learn the model and tune the surcharge now instead of at 03:30 |

The settings are stored by the integration and survive a restart.

## Plan

| Key | Unit | Meaning | Attributes |
|---|---|---|---|
| `mode` | `off`, `low`, `high`, `boost`, `boost_low` | the mode applied (or, in dry run, that would be applied) now; `boost` and `boost_low` only with [presets](configuration.md#boost-capacity-preset) | `reason`, `reason_text`, `plan_mode`, `measured_mode`, `preset`, `control`, `would_set`, `apply_result`, `apply_result_text`, `mismatch`, `price_status`, `price_status_text`, `language`, `horizon_end`, `plan`, `pond_history` |
| `next_start` | timestamp | next quarter in which the plan switches the heat pump on | – |
| `next_stop` | timestamp | next quarter in which the plan switches it off | – |
| `planned_energy` | kWh | planned electricity (not heat) for the next 24 h | – |
| `planned_cost` | € | planned cost for the next 24 h (real prices) | `expensive_share`, `starts` |
| `predicted_temperature` | °C | predicted pond or pool temperature in 4 h | – |

**`reason`** of `mode`:

| Reason | Meaning |
|---|---|
| `plan` | the plan's mode |
| `below_band` | the water is below the band: at least low |
| `far_below_band` | more than 0.3 K below the band: boost when configured, otherwise high (or low if high is not allowed) |
| `above_band` | above the band: off |
| `no_pond_temperature` | the temperature sensor is unavailable, or has not reported for 6 h: low, with the setpoint capped at the target; a repair issue names the sensor |
| `no_plan` | no plan could be made: simple thermostat |

**`apply_result`**: `sent`, `unchanged`, `dry_run`, `heat_pump_off` (the heat pump itself is switched off),
`unavailable`, `error`. `sent` also when only the preset was changed.

**`preset`**: the preset that belongs to the mode (sent with control on), or empty without presets.

**`measured_mode`**: off, low or high from the mean power. On the capacity preset the mode is boost low
below `high_w` and boost from `high_w`.

**`plan`**: one entry per quarter with `start`, `mode`, `temp` (predicted water temperature at the end of the
quarter), `price` (effective €/kWh), `known` (false where the price comes from the price forecast) and, with
solar configured, `surplus` (kW). It is not stored in the recorder.

**`pond_history`**: the pond or pool temperature of the last 48 h, one entry per quarter with `time` (end of the
quarter) and `temp`, plus `mode` (the measured mode: off, low, high, boost low or boost from the mean power and the
preset of the quarter) and `price` (effective €/kWh of the quarter) when they are known. The card draws the last 24 h in the thermostat and the history part of the plan chart (temperature, mode bars, prices). It is not stored in the recorder.

**`price_status`**:

| Value | Meaning |
|---|---|
| `ok` | known prices |
| `forecast_only` | only forecast prices |
| `limited_prices` | fewer than 4 h of prices, extended with their mean |
| `no_prices` | no prices |

**`reason_text`**, **`apply_result_text`**, **`price_status_text`**: the code of `reason`, `apply_result` and
`price_status` as a readable text in the [language](configuration.md#language) of the planner, e.g.
`volgens plan` for `plan` in Dutch. Use the codes in automations; the texts are for display. They are not
stored in the recorder.

**`language`**: the language option of the planner (`auto`, `en`, `nl`); the card follows it.

## COP and water

See [COP, heat loss and thermal power](cop.md) for the formulas.

| Key | Unit | Meaning | Attributes |
|---|---|---|---|
| `cop` | – | COP by the chosen method over the COP window | `by_lift`, `by_power`, `hours`, `hours_by_lift`, `hours_by_power`, `window_days`, `method`, and the ΔT attributes below |
| `cop_flow` | – | COP by the flow method | as above, `flow`, `inlet`, `outlet_offset`, `offset_source` (`learned`, `manual`, `none`), `calibration_hours`, `calibrating` (see [COP](cop.md#calibrating-whole-degree-sensors)) |
| `cop_pond` | – | COP by the pond method (the pool method for a pool) | as above, `loss_a_w`, `loss_b_w_per_k`, `loss_source` (`fresh`, `stored`, `none`), `loss_fitted_at`, `loss_hours`, `loss_hours_needed` (see [COP](cop.md#heat-loss)) |
| `heat_loss` | W/K | heat lost per kelvin water–outdoor difference (model) | `loss_a_w`, `loss_b_w_per_k`, `cover` |
| `thermal_power` | W | heat delivered to the water now (model) | `flow_mean_w`, `mode` |

**`by_power`** and **`hours_by_power`** have four keys: `low`, `high`, `boost_low` and `boost` (the last two
only get a value on the capacity preset). The attribute names are the same as before.

A COP is unknown until there are at least 24 counted hours in the window, and a breakdown group shows no
value below 24 hours. The pond or pool values need `pond_volume`; the flow COP needs `flow` and the water outlet
link.

**`by_lift`** and **`hours_by_lift`** have four keys, the ΔT bins (water minus outdoor temperature): `<5`, `5-10`, `10-15` and `>=15` K. They replace `by_outdoor` and `hours_by_outdoor` (#77).

**ΔT attributes** (COP sensor `cop` only, also before a COP is known; see [Temperature lift and COP](cop.md#temperature-lift-and-cop)). They describe
the correction of the heating rate that is in use, which comes from the configured COP method. They replace the `outdoor_*` attributes (#77).

| Attribute | Meaning |
|---|---|
| `lift_slope` | change of the heating rate per kelvin ΔT in %/K, signed (e.g. −2.1: the COP falls with the lift); empty without a fit |
| `lift_now` | current ΔT: water (pond sensor, else heat pump inlet) − outdoor temperature, in K; empty when unknown; not recorded in the history |
| `lift_factor` | factor *f* at the current ΔT; empty when the water or outdoor temperature is unknown |
| `lift_reference` | reference lift (5 K): the heating rates are the rates at this ΔT |
| `lift_range` | `[low, high]` ΔT between which *f* changes; empty without a fit |
| `lift_fit_hours` | hours in the cells the fit is made from; empty without a fit |
| `lift_cells` | COP per cell, `{bin: {level: {...}}}` with `cop` (empty under 12 hours), `raw_cop` (heat / electricity, whatever the hours), `enough` (12 hours or more), `hours` and the mean `lift`, for cells with hours; not recorded in the history |

## Diagnostics

| Key | Unit | Meaning | Attributes |
|---|---|---|---|
| `cooling_coefficient` | 1/h | cooling of the water to the outdoor air, for the current cover state | `k_open`, `k_cover` (empty until learned), `k_cover_used`, `k_cover_learned`, `cooling_open_k_day`, `cooling_cover_k_day`, `cover_saving` (see below) |
| `heating_rate_low` | K/h | how fast low power warms the water, at a ΔT of 5 K | `gain`, `power_kw`, `rate_now` |
| `heating_rate_high` | K/h | the same for high power | `gain`, `power_kw`, `rate_now` |
| `heating_rate_boost` | K/h | the same for boost; only with [presets](configuration.md#boost-capacity-preset) | `gain`, `power_kw`, `rate_now` |
| `heating_rate_boost_low` | K/h | the same for boost low; only with [presets](configuration.md#boost-capacity-preset) | `gain`, `power_kw`, `rate_now` |
| `prediction_error` | K | mean absolute error of the 4-hour prediction over the last 24 h | `checked` |
| `model_status` | timestamp | when the model was last learned | `reports`, `model_check`, `samples`, `links` (the linked entities; the card uses them as defaults) |
| `surcharge` | €/kWh | the surcharge on expensive quarters in use | `auto`, `costs` per candidate, `days`, `reason`, `at` |

**Cooling with and without the insulation cover.** The state of `cooling_coefficient` is *k* for the current
cover state. `k_cover` is empty until the model has learned it; `k_cover_used` is the value the model uses
with the cover (learned, or `k_open` × 0.6) and `k_cover_learned` says which. `cooling_open_k_day` and
`cooling_cover_k_day` are the cooling in K/day without heating, at the current water and outdoor temperature:
24 × (*k* × (water − outdoor) − offset). `cover_saving` is the share the cover saves
(1 − `cooling_cover_k_day` / `cooling_open_k_day`, a fraction). These three are empty without a water or
outdoor temperature, or when the water is not warmer than the outside air.

`cooling_by_lift` holds the same cooling per ΔT class (`<5`, `5-10`, `10-15`, `>=15` K; the classes of the COP
table) at the mid point of the class: `lift`, `open` and `cover` in K/day and `saving` (a fraction, empty when
there is no cooling without the cover). A negative value means the pond gains heat. It is always present,
independent of the current temperatures, and the card shows it as a table.

*Download diagnostics* on the device page gives the links, options, settings, model, last reports and a
summary of the plan.

## Pond and pool names

The keys are the same for both water types. Only the names and icons that mention the water differ, and the
water type in the [options](configuration.md#water-type) switches between them. The entity IDs and the
history stay as they were.

| Key | Name for a pond | Name for a pool | Icon pond / pool |
|---|---|---|---|
| `thermostat` / `thermostat_pool` | Thermostat | Thermostat | `mdi:heat-pump` / `mdi:heat-pump` |
| `mode` / `mode_pool` | Mode | Mode | – |
| `predicted_temperature` / `predicted_temperature_pool` | Predicted pond temperature in 4 h | Predicted pool temperature in 4 h | `mdi:fish` / `mdi:pool-thermometer` |
| `cop_pond` / `cop_pool` | COP pond method | COP pool method | `mdi:fish` / `mdi:pool` |
| `pond_volume` / `pool_volume` | Pond volume | Pool volume | `mdi:waves` / `mdi:pool` |
| `cop_method` / `cop_method_pool` | COP method | COP method | – |

The name is the same for `thermostat`, `mode` and `cop_method`; their translation keys for a pool differ
because the texts of the `reason` attribute (*no pool temperature*) and the state *Pool method* of the COP
method mention the pool.
