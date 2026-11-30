# Capacity low: a fifth mode and the COP per state

- Issue: #64
- Status: **approved** (2026-11-30)
- Date: 2026-11-30
- Follows: `2026-11-24-capacity-preset.md` (#37), §9 "Possible fifth mode"

## 1. Purpose

A heat pump with an efficient and a capacity preset has five heating states. The integration controls four
of them today:

| State | Preset | Mode today | Mode after this design |
|---|---|---|---|
| off | efficient | off | off |
| efficient low | efficient | low | low |
| efficient high | efficient | high | high |
| capacity low | capacity | – | **boost_low** (new) |
| capacity high | capacity | boost | boost |

This design adds **boost_low**: the capacity preset at low power. The planner chooses it per quarter on cost,
like the other modes. It also splits the COP per power level into the four heating states, so the
efficiency of each state is visible and can be used for smarter switching later.

### Measurements (W'eau, 24–30 Nov 2026, outdoor 0–5 °C, flow method)

| State | Power | Heat |
|---|---|---|
| efficient low (`quiet_heat`) | ~ 503 W | ~ 2.35 kW |
| capacity low (`quick_heat`) | ~ 521 W | ~ 2.2 kW |

The heat figures are rough (whole-degree inlet and outlet). Capacity low looks about 10 % less efficient
than efficient low. At high, the capacity preset drew 5–10 % more power without a measurable heat gain.

## 2. Decisions

| Question | Decision |
|---|---|
| Name | `boost_low`. The existing `low`, `high` and `boost` keep their names, so states, history and automations do not break. Labels: "Boost low" / "Boost laag". |
| Available | When both presets are set (as boost). It does not depend on *allow high*: it runs at low power. |
| Parameters before learning | `power = power["low"]`, `gain = gain["low"] × 0.9`. Boost low is then strictly worse than low, and the planner only picks it once learning shows otherwise. |
| Flow COP of older hours | Backfilled from the stored quarter samples, which already carry the preset (#37). |
| Safety | Never picks boost low itself. A plan mode boost low counts as at least low. |
| Choice | On cost only. Rules such as "capacity only when efficient cannot hold the band" are out of scope. |

## 3. Modes

| Mode | Preset | Setpoint | Available |
|---|---|---|---|
| off | efficient | off offset | always |
| low | efficient | low offset | always |
| high | efficient | high offset | unless high is disabled |
| boost_low | capacity | boost low offset (default: the low offset, 0) | when both presets are set |
| boost | capacity | boost offset | when both presets are set and high is allowed |

- `MODES` becomes `("off", "low", "high", "boost", "boost_low")`. Appending keeps the index of the existing
  modes, which the planner's int8 policy uses.
- One new constant in `core/model.py` names the modes on the capacity preset:
  `CAPACITY_MODES = ("boost", "boost_low")`. The preset strategy, the planner's preset penalty and the COP
  use it, so no other code needs a list of capacity modes.
- `HEATING` in `setpoint.py` gets boost_low, so the start offset also applies to it.

## 4. Planner

- **Mode set:** `PlanRequest.allow_boost` is renamed `allow_capacity` (true when both presets are set).
  `allowed("boost_low")` is `allow_capacity`; `allowed("boost")` stays `allow_high and allow_capacity`.
- **Preset penalty:** `_preset_change(prev, mode)` becomes "both running and exactly one is in
  `CAPACITY_MODES`". So low ↔ boost_low, high ↔ boost_low, low ↔ boost and high ↔ boost cost
  `preset_penalty`; boost_low ↔ boost and low ↔ high do not.
- **Start from off:** a start straight into boost_low is allowed; the start factor applies as for the other
  modes.
- **Horizon heat value, summary:** unchanged. Boost low counts as running.

## 5. Model and learning

### Classifier

`ModeClassifier.mode(power, preset)`:

| Condition | Mode |
|---|---|
| power below the low threshold | off |
| capacity preset, power below the high threshold | boost_low |
| capacity preset, power at or above the high threshold | boost |
| otherwise | low or high by power, as now |

An unknown preset counts as efficient, as now. The samples already store the preset (#37), and the backfill of
#37 has already filled the quarters since 24 Nov, so those quarters become boost_low without a new backfill.

### Parameters

- `ModelParams.power` and `gain` get a `boost_low` key. Defaults: `power["boost_low"] = power["low"]` and
  `gain["boost_low"] = gain["low"] × BOOST_LOW_GAIN_RATIO` (0.9). Stored parameters without the key get the
  same defaults in `__post_init__`.
- In `learning.py`, while `boost_low` is not in `fitted`, its gain follows the learned low gain × 0.9, as
  boost follows high today.

### Learning

- `FITTED_MODES` gets boost_low.
- `Hour` gets `p_boost_low` and `w_boost_low`.
- `SlowFit` fits `gain_boost_low` when there are at least `min_mode_hours` hours with boost low, otherwise it
  subtracts the known boost low heat. The power of boost low is the median of its samples, as for the other
  modes.
- `CoolingFit` and the pond-method "heat pump off" filter also take `w_boost_low` into account.
- To keep this from growing with every mode, `Hour` gets the per-mode values as a dict keyed by mode
  (`p: dict[str, float]`, `w: dict[str, float]`) instead of one field per mode. The fits then loop over
  `FITTED_MODES`. This is a refactor of `learning.py` and the pond method in `cop.py`; the behaviour of
  low, high and boost is unchanged.
- **Result:** low is no longer influenced by the quick-heat hours of 24–30 Nov, and boost low gets its own
  parameters.

## 6. COP per state

### Levels

`CopResult.by_power` and `hours_by_power` get four keys: `low`, `high`, `boost_low`, `boost`. A key with too
few hours is `None`, as now. The attribute names stay the same, so existing dashboards keep working.

### Pond method

The level of an hour is the mode with the largest share of its electricity (`w` per mode), instead of
"high if high + boost > low".

### Flow method

`CopBucket` gets `capacity_s`: the counted seconds on the capacity preset. The level of a bucket is:

| Condition | Level |
|---|---|
| mean power at or above the high threshold | boost if `capacity_s > seconds / 2`, else high |
| otherwise | boost_low if `capacity_s > seconds / 2`, else low |

- The coordinator adds counted seconds to `capacity_s` when the climate entity's preset is the capacity
  preset. Without presets configured it stays 0.
- Buckets from older versions read `capacity_s = 0`.
- **Backfill:** on the first start after the upgrade, `capacity_s` of stored buckets is filled from the
  stored quarter samples, which keep their preset for 42 days (`RETENTION_DAYS`) and were already
  backfilled in #37. The share of the hour's quarters on the capacity preset is multiplied by the bucket's
  counted seconds. This needs no recorder, so it does not depend on the recorder's retention. A store flag
  (`bucket_presets_backfilled`) makes this run once. Buckets without samples keep `capacity_s = 0`.
- `cop_flow` gets the capacity check through the bucket; its `high_w` parameter is unchanged.

### Model check

`model_check` keeps comparing low with high only.

## 7. Control

- **Preset:** `CapacityPreset.preset(mode)` returns the capacity preset for every mode in `CAPACITY_MODES`.
  The controller already sends the preset only when it differs from the current one, so boost_low ↔ boost
  sends no preset, only the setpoint.
- **Setpoint:** `DEFAULT_OFFSETS["boost_low"] = 0`, a new option `offset_boost_low` (default 0) next to
  `offset_boost`, shown only when presets are available, as the boost offset.
- **Safety:**
  - `MODE_RANK["boost_low"] = 1`, the same as low: it is a low-power mode.
  - Far below the band: unchanged (boost, high or low).
  - Below the band: a plan mode boost_low is kept. Without presets it cannot occur.
  - The safety layer never chooses boost_low itself.
- **Mismatch check:** unchanged; it only compares off with running.
- **Control off:** unchanged; the efficient preset is restored once.

## 8. Options, entities and card

- **Options:** `offset_boost_low` in the heat pump step, en + nl translations.
- **Mode sensor:** the enum options get `boost_low`, with translations for the state.
- **Measured mode** and `pond_history` items can be `boost_low`.
- **Model sensor:** *Heating rate boost low* (`heating_rate_boost_low`) with `gain` and `power_kw`, only when
  presets are configured, like *Heating rate boost*.
- **COP sensors:** `by_power` and `hours_by_power` with four keys (§6).
- **Diagnostics:** the plan string uses `b` for boost_low.
- **Card:**
  - `boost_low` in the frontend `MODES` and `Mode`; it counts as running.
  - Plan chart: bar height as low (0.5), own colour (purple, `#8e24aa`), in the plan and the past, with a
    legend entry that appears only when boost low occurs, and translations.
  - Model section: the boost low heating rate when it exists.
  - COP section: the four states, each with its hours, when present.

### Cooling with and without the insulation cover

The model learns cooling separately for an open pond (`k_open`) and with the cover (`k_cover`). The card
shows only the coefficient for the current cover state today. It will show both, in a unit that is easy to
read.

- **Sensor:** *Cooling coefficient* keeps its state (k for the current cover state) and gets these attributes,
  computed in the backend so the card stays simple:

  | Attribute | Meaning |
  |---|---|
  | `k_open`, `k_cover` | as now; `k_cover` is `None` until learned |
  | `k_cover_used` | the k the model uses with the cover: learned, or `k_open × 0.6` |
  | `k_cover_learned` | whether `k_cover` has been learned |
  | `cooling_open_k_day` | cooling in K/day without cover and without heating, at the current pond and outdoor temperature: `24 × (k_open × (pond − outdoor) − offset)` |
  | `cooling_cover_k_day` | the same with `k_cover_used` |
  | `cover_saving` | `1 − cooling_cover_k_day / cooling_open_k_day`, as a fraction |

  The K/day values and the saving are `None` without a pond or outdoor temperature, or when the pond is not
  warmer than the outside air (no cooling to show).
- **Card, model section:** the single *Cooling* row becomes three rows:

  ```
  Cooling without cover  1.9 K/day (0.0120 /h)
  Cooling with cover     1.1 K/day (0.0071 /h)  [estimate]
  Cover saves            41 %
  ```

  - "estimate" (nl "schatting") appears while `k_cover` has not been learned.
  - Without K/day values the rows show only the coefficient, and the saving row is hidden.
  - The row of the current cover state is marked (bold), so it is clear which one the planner uses now.
  - Translations en + nl.

## 9. Structure

```mermaid
classDiagram
  class ModeClassifier {
    +low_w: float
    +high_w: float
    +capacity_preset: str|None
    +mode(power, preset) str|None
  }
  class CapacityPreset {
    +efficient: str
    +capacity: str
    +preset(mode) str
  }
  class PlanRequest {
    +allow_high: bool
    +allow_capacity: bool
    +preset_penalty: float
    +allowed(mode) bool
  }
  class Hour {
    +p: dict~str, float~
    +w: dict~str, float~
  }
  class CopBucket {
    +capacity_s: float
  }
  class CopResult {
    +by_power: dict~str, float|None~
    +hours_by_power: dict~str, float~
  }
  CapacityPreset ..> CAPACITY_MODES
  PlanRequest ..> CAPACITY_MODES
  CopResult ..> CAPACITY_MODES
```

```mermaid
stateDiagram-v2
  state "efficient preset" as E {
    off
    low
    high
  }
  state "capacity preset" as C {
    boost_low
    boost
  }
  low --> boost_low: preset penalty
  high --> boost: preset penalty
  boost_low --> boost: no preset change
  off --> boost_low: start
```

## 10. Tests

- **Planner:**
  - without `allow_capacity` the plan never contains boost_low or boost;
  - with default parameters boost_low is never chosen (dominated by low);
  - with learned parameters that make boost_low cheaper per kelvin in a price pattern, the plan picks it;
  - the preset penalty applies between low and boost_low, not between boost_low and boost;
  - `allow_high = False` still allows boost_low.
- **Classifier:** capacity preset below the high threshold gives boost_low, at or above gives boost; an
  unknown preset counts as efficient.
- **Learning:**
  - `gain_boost_low` and `power["boost_low"]` are learned from boost low hours;
  - low is no longer influenced by boost low hours;
  - before learning, the boost low gain follows low × 0.9;
  - stored parameters without `boost_low` load with the defaults.
- **COP:**
  - pond and flow method give four levels with hours;
  - a bucket mostly on the capacity preset counts as boost_low or boost by power;
  - an old bucket without `capacity_s` counts as efficient;
  - the backfill fills `capacity_s` from the preset history once.
- **Control:** boost_low sends the capacity preset; boost_low ↔ boost sends no preset; the boost low offset is
  used.
- **Safety:** below the band a plan mode boost_low is kept; far below never gives boost_low.
- **Card:** boost_low bars, legend and colour; counts as running; parser accepts it; COP section shows four
  states.
- **Cooling:** the sensor attributes in K/day and the saving, with a learned and an unlearned `k_cover`, and
  `None` when the pond is not warmer than outside; the card shows both rows, the estimate marker, the marked
  current state, and only coefficients without K/day values.
- **Docs:** `configuration.md`, `entities.md`, `card.md`, `how-it-works.md`, architecture UML (classes,
  mode state diagram, design-principles table), changelog.

## 11. Out of scope

- Choosing states on anything other than cost.
- Cooling presets.
- Modelling defrost cycles.
- Using the COP per state in the planner directly (it uses the learned gains).
