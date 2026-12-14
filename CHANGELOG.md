# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project uses calendar versioning like Home Assistant (`YEAR.MONTH.PATCH`) from 2026.11.0 on;
earlier releases used [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Installation docs: the integration is in the default Marketplace and HACS catalog, so it is found by
  searching; adding the repository by link or as a custom repository is no longer described.

## [2026.12.5] - 2026-12-14

### Fixed

- Without a water temperature a stopped heat pump no longer gets the start offset while the inlet is at or above
  the target, so it stays off instead of starting on target + 2 K; inlet changes are applied without a pond
  reading too (#90).
- A sensor state of `nan` or `inf` counts as a missing value. A `nan` water temperature used to switch off
  the safety rules and break the setpoint; it now gives the fallback for a missing water temperature (#87).
- The COP calculation no longer writes the shared data and model parameters from the executor thread; the
  result is applied in the event loop (#88).
- The preset backfill from the recorder no longer changes the stored samples from the recorder thread (#89).

## [2026.12.4] - 2026-12-14

### Fixed

- Without a water temperature (sensor unavailable or silent for 6 hours) the setpoint no longer follows a rising
  inlet temperature: the heat pump keeps heating on low power, but only up to the target, and a repair issue
  (a notification) names the missing sensor (#85).
- The time zone is no longer built from its name on the event loop: the price and PV parsers take a ready-made
  `tzinfo` (#83).
- The heat loss fit is stored in the event loop instead of from the executor thread that calculates the COP (#84).

## [2026.12.3] - 2026-12-06

### Fixed

- The recorder and storage modules are imported at module level, so nothing is imported in the event loop.
- The heat pump illustration shows on the documentation site again.
- The README, the setup tables and the how-it-works page describe the temperature lift ΔT and the cooling by ΔT.

## [2026.12.2] - 2026-12-05

### Added

- Cooling by ΔT: a table on the card with the modelled cooling per ΔT class, with and without the insulation
  cover, and the saving; the cooling coefficient sensor gets the attribute `cooling_by_lift` (#79).

## [2026.12.1] - 2026-12-05

### Added

- Water type: choose between a pond and a swimming pool in the first setup step, and change it later in the
  options. Dialogs, entity names, state texts, icons and the card (pool illustration) follow the choice;
  entity IDs, the learned model and the planning stay the same. Existing installations become a pond (#75).
- Card: animated koi in the pond and a swim ring in the pool (#75).
- Pond-method COP: the last valid heat-loss fit is stored and used when too few off-hours are available for a
  new fit, for example during long frost periods. New attributes `loss_source` (`fresh` / `stored` / `none`),
  `loss_fitted_at`, `loss_hours` and `loss_hours_needed` show where the value comes from (#63).
- Installation docs: the Marketplace catalog, adding by link and the HACS routes (#76).

### Changed

- The integration is now called *Pond/Pool Heat Pump Price Planner* (#74).
- New integration icon for both ponds and pools: a thermometer in the water instead of the koi (#75).
- The COP and the heating rate now follow the temperature lift ΔT (water minus outdoor temperature) instead of
  the outdoor temperature alone (#73, #77). The card shows the COP as a cross table by power state and ΔT
  with an explanation of ΔT. The attributes of the COP sensor are renamed: `by_outdoor`, `hours_by_outdoor` →
  `by_lift`, `hours_by_lift`; `outdoor_slope`, `outdoor_factor`, `outdoor_reference`, `outdoor_range`,
  `outdoor_fit_hours`, `outdoor_cells` → `lift_slope`, `lift_factor`, `lift_reference`, `lift_range`,
  `lift_fit_hours`, `lift_cells`. The heating-rate sensors give the rate at ΔT = 5 K.

## [2026.12.0] - 2026-12-02

### Added

- Room above the band: new option `overshoot` (1–2 × band, default 1). The planner may store heat above the
  band, up to target + overshoot × band, when cheap quarters come before expensive ones; between the band and
  this ceiling only a small penalty applies. The above-band safety rule switches off at the ceiling, and the
  thermostat shows it as the attribute `ceiling` (#69).
- Card: the water flow can also be a switch entity (#66).

### Fixed

- The measured mode and thermal power now update as soon as the heat pump starts or stops, instead of staying
  at 0 W for up to a quarter (#67).

## [2026.11.10] - 2026-11-30

### Added

- Boost low: a fifth mode, the capacity preset at low power, chosen by the planner on cost. New option
  `offset_boost_low`, a *Heating rate boost low* sensor and the mode state `boost_low`. Until it has been
  learned its gain is 0.9 × that of low. A heat pump on the capacity preset below `high_w` now counts as boost
  low instead of low, so low is no longer influenced by it (#64).
- COP per state: `by_power` and `hours_by_power` of the COP sensors have four keys, `low`, `high`,
  `boost_low` and `boost`. COP hours stored by an earlier version get their capacity-preset time from the
  stored quarter samples on the first start (#64).
- Cooling with and without the insulation cover in the card: the cooling coefficient sensor gets
  `k_cover_used`, `k_cover_learned`, `cooling_open_k_day`, `cooling_cover_k_day` and `cover_saving` (#64).

### Changed

- Installation guide: install from the Marketplace with *Add from link* (Home Assistant 2026.11 and
  later), HACS for older versions (#59).

### Fixed

- Formulas render on the documentation site (#61).

## [2026.11.9] - 2026-11-29

### Added

- Documentation site on GitHub Pages, with screenshots of Home Assistant from a made-up demo installation
  (#56).

## [2026.11.8] - 2026-11-29

### Changed

- The setpoint follows the time-weighted mean of the inlet temperature over 15 minutes with a hysteresis,
  instead of the last reading. A sensor that flips between two whole degrees no longer makes the setpoint
  jump, and a new setpoint is only sent when this base changes (#54).

### Added

- Shortfall detection: the mode sensor and the thermostat show `shortfall` and `shortfall_since` when high or
  boost runs on low power, and a repair issue follows after two hours (#54).

## [2026.11.7] - 2026-11-24

### Changed

- CI: the test dependencies are installed with `--require-hashes` (#51).

## [2026.11.6] - 2026-11-24

### Changed

- CI: Dependabot updates go to `develop`, grouped per ecosystem and without major versions; the minimum
  Home Assistant test version stays fixed, and the test dependencies are locked including transitive ones (#51).

## [2026.11.5] - 2026-11-24

### Added

- Boost mode for cold weather: with an efficient and a capacity preset set in the options (for example
  `quiet_heat` and `quick_heat`), the planner can choose a fourth mode, boost, per quarter. The integration
  switches the heat pump's preset itself, only when it changes, and back to the efficient preset when
  control is turned off. Each quarter sample stores the preset, so boost learns its own power and heating
  rate and high is no longer mixed with capacity-preset data; older quarters get their preset from the
  recorder once. New options `preset_efficient`, `preset_capacity` and `offset_boost`, a `preset` attribute
  on the mode sensor, a *Heating rate boost* sensor, and red boost bars in the card (#37).

### Fixed

- The heat pump drawing of the card showed a stopped heat pump when no `fan`, `compressor` or `flow` entity
  was configured. These parts now follow the measured mode of the planner, and the water flow the circulation
  sensor linked in the integration (#36).
- A failed service call from the card (thermostat, band, switches) is logged in the browser console instead of
  ending as an unhandled error (#39).

### Changed

- CI: pinned dependencies and action versions, Dependabot updates, and the Home Assistant tests run on both the
  minimum supported version and the latest release (#39).

## [2026.11.4] - 2026-11-20

### Added

- The plan chart keeps the history visible left of now: the measured mode per quarter (lighter bars), the
  prices and the expensive quarters; the tooltip of a past quarter shows its mode and price. The
  `pond_history` attribute carries the measured `mode` and the `price` of each quarter (#34).

## [2026.11.3] - 2026-11-20

### Added

- Flow COP with whole-degree water sensors: option *COP: inlet temperature* (heat pump inlet or the pond
  sensor), an outlet correction learned while the heat pump is off and water flows (or set by hand with
  *COP: outlet correction*), and an optional link to a circulation sensor. The flow COP shows the inlet, the
  correction, its source and the calibration hours (#32).

### Fixed

- After a start-up the flow method waited for the first change of each water temperature before counting;
  it now starts from the current values (#32).

## [2026.11.2] - 2026-11-20

### Fixed

- The flow-method COP got no value: the hourly timer runs just after the full hour, and the finished hour was
  dropped instead of stored. Every finished hour is now kept, also when a sensor update crosses the hour
  first (#30).

## [2026.11.1] - 2026-11-20

### Added

- Option *Language* (automatic, English, Nederlands): entity names, readable texts for the reason, setpoint
  result and price status (`reason_text`, `apply_result_text`, `price_status_text`) and the card in that
  language, independent of the Home Assistant language. The card has its own `language` option that
  overrides it; texts, dates and numbers follow the chosen language (#28).

## [2026.11.0] - 2026-11-20

### Fixed

- The card shows times of day in 24-hour format, also when Home Assistant uses English (it showed AM/PM).
  The lower label of the price axis shows the euro sign too (#26).

## [0.5.1] - 2026-11-18

### Changed

- The documentation names the heat pump the planner is in use with (a W'eau pond heat pump) and where the
  default offsets come from.

### Fixed

- A stopped heat pump is started with a higher setpoint: new option `offset_start` (default +2 K) for low and
  high while the power is below `low_w`; once the heat pump runs, the mode's setpoint is sent at once. Before,
  the planner planned low but a stopped heat pump did not start on the low setpoint (#24).

## [0.5.0] - 2026-11-18

### Added

- The plan chart shows the measured pond temperature up to now (solid) and the prediction from now
  (dashed) (#22).
- A hairline with a tooltip in the plan chart: time, temperature, mode, price, expensive quarter and solar
  surplus of the quarter under the pointer; also with the keyboard (#22).

### Changed

- The plan chart always spans `hours`: it ends where the known prices end and starts `hours` before that
  (#22).
- `pond_history` covers 48 hours instead of 24 (#22).

## [0.4.0] - 2026-11-18

### Added

- The card shows the pond temperature of the last 24 hours in the thermostat, from the new attribute
  `pond_history` of the mode sensor (#21).
- The plan chart has a "Plan:" title, the date at every midnight and vertical lines every 6 hours in local
  time (#21).
- Screenshots of the card in the README (shown by HACS and the marketplace) and in the docs, made from the
  real card with `scripts/screenshot_card.py` (#18).

### Changed

- The card explains why there is no plan instead of hiding the chart (#20).
- "Planned energy" is now called "planned electricity": it is electrical energy, not heat (#21).

### Fixed

- A plan is made again as soon as Home Assistant has started and whenever the pond, price or heat pump
  entity becomes available; before, there was no plan for up to 15 minutes after a restart (#20).
- The pond temperature only counts as missing when the sensor is unavailable or quiet for more than 6 hours;
  sensors that only report changes were treated as missing after 30 minutes (#20).
- The thermostat uses the native climate properties of Home Assistant 2026.11, without deprecation warnings
  (#20).
- The card now switches to its two- and three-column layout: the card element was inline and its width was
  measured as 0. On wide cards the key figures fill the empty cell next to the thermostat, and the plan chart
  keeps its height and text size (#18).
- Better contrast of the pond temperature and the predicted temperature line in dark themes (#18).

## [0.3.0] - 2026-11-18

### Added

- Plan chart of the card: 48 hours option and a legend below the chart (#14).
- The card is resizable in sections dashboards and adapts its layout to its width: one, two or three
  columns (#16).
- Documentation: a template price sensor for a normal and off-peak (day/night) tariff following the Dutch
  rules (off-peak 23:00–7:00 on weekdays, weekends and recognised holidays all day, holidays calculated per
  year), tested against Home Assistant's template engine (#15).

### Changed

- The band is shown in °C (number entity and card) instead of K; the value is unchanged (#14).

## [0.2.0] - 2026-11-17

### Added

- Built-in Lovelace card `custom:pond-heatpump-planner-card`: animated heat pump drawing with pond, pump,
  refrigerant circuit and power cord; thermostat gauge with the band and a band slider; plan chart; key
  figures; switches; model. Loaded automatically, English and Dutch (#10).
- The `plan` attribute shows per quarter whether the price is known and the solar surplus; the model status
  sensor shows the linked entities (#10).

### Changed

- The target temperature is now a thermostat (climate entity) with the pond temperature and whether the
  heat pump is heating, usable in the thermostat card and by voice assistants. Range 5–28 °C. The target
  number entity is removed automatically; the stored target is kept (#12).

## [0.1.0] - 2026-11-17

### Added

- Thermal model of the pond, learned every night from quarter-hour samples (42 days), seeded from the
  recorder; follows an insulation cover within a week.
- Planner: cost-optimal off/low/high per quarter over 24–36 h (dynamic programming), with prices from common
  price sensors, an optional price forecast, the weather forecast and optional solar surplus.
- Expensive-quarter surcharge, tuned every night on the last 14 days.
- Safety rules with hysteresis, setpoint control relative to the heat pump's inlet temperature, dry run,
  and a repair issue when the heat pump does not follow.
- COP by the flow method and the pond method (or their average), heat loss (W/K) and thermal power (W).
- Config flow in four steps, reconfigure, options, sensors, settings entities, diagnostics; English and Dutch.
- Documentation: installation guide, configuration and entity reference, how it works, COP formulas,
  dashboard examples, troubleshooting, FAQ, architecture with UML diagrams.
- Integration icon (pond with a koi), light and dark variants.

### Requirements

- Home Assistant 2026.3 or later.

[Unreleased]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.5...HEAD
[2026.12.5]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.4...v2026.12.5
[2026.12.4]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.3...v2026.12.4
[2026.12.3]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.2...v2026.12.3
[2026.12.2]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.1...v2026.12.2
[2026.12.1]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.12.0...v2026.12.1
[2026.12.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.10...v2026.12.0
[2026.11.10]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.9...v2026.11.10
[2026.11.9]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.8...v2026.11.9
[2026.11.8]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.7...v2026.11.8
[2026.11.7]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.6...v2026.11.7
[2026.11.6]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.5...v2026.11.6
[2026.11.5]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.4...v2026.11.5
[2026.11.4]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.3...v2026.11.4
[2026.11.3]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.2...v2026.11.3
[2026.11.2]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.1...v2026.11.2
[2026.11.1]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v2026.11.0...v2026.11.1
[2026.11.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.5.1...v2026.11.0
[0.5.1]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/abroeders/pond-heatpump-price-planner/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/abroeders/pond-heatpump-price-planner/releases/tag/v0.1.0
