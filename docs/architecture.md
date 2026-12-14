# Architecture

This document describes how the integration is built. The diagrams are kept in sync with the code; each
section names the issue that introduced it. Design rationale lives in [`design/`](design/).

## 1. Overview

```mermaid
flowchart LR
    subgraph HA[Home Assistant]
        S1[pond temperature sensor]
        S2[outdoor temperature sensor]
        S3[heat pump power sensor]
        REC[(recorder)]
        ST[(.storage)]
    end
    subgraph INT[integration package]
        STORE[PlannerStore<br/>storage.py]
        HIST[RecorderHistory<br/>history.py]
        subgraph CORE[core — no Home Assistant imports]
            SAMP[samples.py]
            MODEL[model.py]
            LEARN[learning.py]
            SEED[seeding.py]
            TRACK[tracking.py]
            PRICES[prices.py<br/>timeseries.py]
            FC[forecasts.py]
            COSTS[costs.py]
            PLAN[planner.py]
            TUNE[tuning.py]
            COP[cop.py]
            SAFE[safety.py]
            SETP[setpoint.py]
        end
        CTL[HeatPumpController<br/>control.py]
    end
    S1 & S2 & S3 --> SAMP
    REC --> HIST
    HIST -- HistorySource --> SEED
    SEED --> STORE
    STORE <--> ST
    STORE --> LEARN
    LEARN --> MODEL
    SAMP --> LEARN
    PRICES & FC --> COSTS
    COSTS --> PLAN
    MODEL --> PLAN
    PLAN --> TUNE
    STORE --> TUNE
    LEARN --> COP
    MODEL --> COP
    PLAN --> SAFE
    SAFE --> CTL
    SETP --> CTL
    CTL --> HP[heat pump climate entity]
```

The integration is split in two layers:

- **`core/`** holds all computation. It is plain Python + numpy, tested on its own:
  - samples;
  - the thermal model;
  - learning;
  - seeding;
  - prediction tracking;
  - later the planner.
- **The integration package** connects the core to Home Assistant: state listeners, storage, the recorder,
  entities and services.

## 2. Design principles

| Principle / pattern | Where | Why |
|---|---|---|
| Single responsibility | one concern per module: model (`model.py`), learning (`learning.py`), seeding (`seeding.py`), tracking (`tracking.py`), persistence (`storage.py`), recorder access (`history.py`) | each part changes for one reason and is tested alone |
| Open/closed + **Strategy** | `Fitter` protocol with `SlowFit`, `CoolingFit` | a new fit (e.g. solar gain) is a new class, existing fits stay untouched |
| **Facade** | `Learner` runs the fits in order | the rest of the integration calls one method |
| **Facade** | `PlannerTexts` over Home Assistant's translation helper (#28) | entities ask for a name or a text by key; the translation files stay the only source of texts |
| **Strategy** | `TranslationKeys` maps an entity key to its translation key per water type (#75) | pond and pool get their own names, texts and icons without touching entity keys, unique IDs or logic; a new water type is a new mapping |
| Dependency inversion + **Adapter** | `seeding.seed()` depends on the `HistorySource` protocol; `RecorderHistory` adapts the recorder | the core never imports Home Assistant and is tested with a fake source |
| **Repository** | `PlannerStore` | one place that loads and saves samples, COP buckets, parameters and settings |
| **Observer** | `PlannerCoordinator` (DataUpdateCoordinator) with `PlannerEntity` subclasses | entities only read state; all logic lives in the coordinator and the core |
| **Adapter** | `InputReader` turns states and attributes of linked entities into core inputs | the core never sees Home Assistant states |
| Pure view model, presentational sections (card) | `buildViewModel`, `resolvePlanner`, chart and gauge geometry are plain TypeScript; the Lit elements only render | the card logic is unit-tested without a browser; the card has no logic of its own and only calls services |
| Entity descriptions (HA idiom, close to **Strategy**) | `PlannerSensorDescription` with `value_fn` / `attrs_fn`, `SettingNumberDescription`, `SettingSwitchDescription` | a new sensor is a new description, not a new class |
| Liskov / immutability | fits return new `ModelParams` (via `copy()`), never mutate their input | fits can be chained and compared safely |
| Interface segregation | small protocols (`Fitter.fit`, `HistorySource.series`, `Planner.make_plan`, `AttributeParser.parse`) | implementations need only what they use |
| **Strategy** + **Chain of responsibility** | `AttributeParser` implementations (`DictListParser`, `PlainListParser`) tried in turn by `parse_intervals` | a new price format is a new parser; the planner never sees attribute formats |
| **Strategy** (+ **Null object**) | `LiftEfficiency` protocol, `LinearEfficiency`, `ConstantEfficiency` (#73, #77) | the dependence of the heating rate on the temperature lift ΔT is one replaceable factor in `ModelParams`; without a fit `ConstantEfficiency` leaves model, learning and plan unchanged |
| Open/closed + **Strategy** | `Planner` protocol, `DynamicProgrammingPlanner` | another optimiser can replace it without touching callers (the tuning takes any `Planner`) |
| **Strategy** | `SetpointStrategy` protocol, `OffsetSetpoint` | another heat pump can be controlled differently without touching the controller |
| **Strategy** + **Null object** | `PresetStrategy` protocol, `CapacityPreset`, `NoPreset` | the preset per mode is a separate decision; without presets the controller needs no special case |
| Single source of truth | `CAPACITY_MODES` in `model.py`, used by `CapacityPreset`, the planner's preset penalty and the COP | the modes on the capacity preset (boost, boost low) are named once; a new capacity mode needs no list elsewhere (#64) |
| Data over fields | `Hour.p` and `Hour.w` are dicts keyed by mode; the fits loop over `FITTED_MODES` | a new mode does not add a field to `Hour` or a branch to every fit (#64) |
| Single responsibility | `FilteredBase` smooths the inlet, `ShortfallTracker` watches the power; `OffsetSetpoint` stays unaware of both | the setpoint strategy takes a plain base temperature; filtering and detection are tested without Home Assistant |
| Single responsibility | `SafetyGuard` decides, `OffsetSetpoint` translates, `HeatPumpController` sends and watches | decisions are tested without Home Assistant |
| Separation of cost and optimisation | `EnergyCosts` computes € per quarter and mode (solar surplus, feed-in, surcharge); the planner only minimises | solar, feed-in and surcharge change no planner code |

## 3. Thermal model and learning (#2)

### 3.1 Classes

```mermaid
classDiagram
    direction TB
    class Sample {
        +float t
        +Optional~float~ pond
        +Optional~float~ outdoor
        +Optional~float~ power
        +bool cover
        +Optional~float~ price
        +Optional~str~ preset
        +to_list() list
        +from_list(row)$ Sample
    }
    class PowerIntegrator {
        +add(t, value)
        +mean(start, end) Optional~float~
        +prune(before)
    }
    class ModelParams {
        +dict power
        +dict gain
        +float k_open
        +Optional~float~ k_cover
        +float offset
        +float start_factor
        +list fitted
        +LiftEfficiency efficiency
        +k(cover) float
        +rate(mode, t_out) float
        +step(temp, mode, t_out, starting, cover) float
        +copy() ModelParams
        +to_dict() dict
        +from_dict(data)$ ModelParams
    }
    class ModeClassifier {
        +float low_w
        +float high_w
        +Optional~str~ capacity_preset
        +mode(power_w, preset) Optional~str~
    }
    class CoolingByLift {
        <<function>>
        +cooling_by_lift(params) dict
    }
    class Hour {
        +float t
        +float pond
        +float outdoor
        +dict~str, float~ p
        +bool cover
        +int local_hour
        +Optional~float~ slope
        +dict~str, float~ w
        +float w_delta
        +is_night bool
    }
    class LearningContext {
        +list~Sample~ samples
        +float now
        +str tz
        +ModeClassifier classifier
        +bool cover
        +LiftEfficiency efficiency
        +hours() list~Hour~
        +window(days) list~Hour~
    }
    class LiftEfficiency {
        <<interface>>
        +factor(lift) float
    }
    class ConstantEfficiency {
        +factor(lift) float
    }
    class LinearEfficiency {
        +float beta
        +float lift_ref
        +float lift_lo
        +float lift_hi
        +float hours
        +str source
        +factor(lift) float
    }
    class Fitter {
        <<interface>>
        +str kind
        +fit(params, ctx) tuple
    }
    class SlowFit {
        +int days
        +int min_hours
        +float blend
        +fit(params, ctx) tuple
    }
    class CoolingFit {
        +int days
        +float half_life_days
        +fit(params, ctx) tuple
    }
    class Learner {
        +list~Fitter~ fitters
        +learn(params, ctx) tuple
    }
    class FitReport {
        +str kind
        +bool accepted
        +str reason
        +int hours
        +dict old
        +dict new
    }
    class PredictionTracker {
        +predict(target_t, temp)
        +observe(now, temp)
        +mean_abs_error() Optional~float~
    }
    class HistorySource {
        <<interface>>
        +series(entity_ids, start, end) dict
        +attribute(entity_id, attribute, start, end) list
    }
    class RecorderHistory {
        +series(entity_ids, start, end) dict
        +attribute(entity_id, attribute, start, end) list
    }
    class PlannerStore {
        +list~Sample~ samples
        +ModelParams params
        +Optional~LossFit~ loss_fit
        +async_load()
        +add(sample)
        +replace_samples(samples)
        +set_params(params)
        +set_loss_fit(fit)
        +async_save()
    }
    Fitter <|.. SlowFit
    Fitter <|.. CoolingFit
    Learner o-- "1..*" Fitter
    Learner ..> FitReport : collects
    Fitter ..> LearningContext : reads
    Fitter ..> ModelParams : returns new
    LiftEfficiency <|.. ConstantEfficiency
    LiftEfficiency <|.. LinearEfficiency
    ModelParams o-- "1" LiftEfficiency
    CoolingByLift ..> ModelParams : reads
    LearningContext o-- "1" LiftEfficiency
    LearningContext o-- ModeClassifier
    LearningContext o-- "*" Sample
    LearningContext ..> Hour : aggregates
    HistorySource <|.. RecorderHistory
    PlannerStore o-- "*" Sample
    PlannerStore o-- "1" ModelParams
```

Module functions: `values.finite_float` (a sensor state as a number; `nan`, `inf` and text are None, #87),
`samples.to_quarters`, `fill_presets`, `prune`, `merge` (built on `PowerIntegrator`);
`learning.hourly`; `seeding.seed` and `seeding.backfill_presets` (use a `HistorySource`);
`history.async_seed_store` and `history.async_backfill_presets` (run them in the recorder executor).

The mode of a sample comes from its power and its preset: below `low_w` off; on the capacity preset boost low
below `high_w` and boost from `high_w`; on any other (or an unknown) preset low below `high_w` and high from
it. Boost and boost low get their own gain and power; until they have been fitted, the gain of boost is 0.9 ×
the gain of high (#37) and that of boost low 0.9 × the gain of low, with the power of low (#64).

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

### 3.2 Model step

One quarter hour (Δt = 0.25 h):

```
T' = T + Δt · (gain[m] · s · power[m] − k(cover) · (T − T_out) + offset)
```

`s` is `start_factor` in the first quarter after the heat pump was off, otherwise 1.

### 3.3 Seeding on first start

```mermaid
sequenceDiagram
    participant Setup as async_setup_entry
    participant Store as PlannerStore
    participant Fn as history.async_seed_store
    participant Seed as seeding.seed
    participant Hist as RecorderHistory
    participant Rec as Recorder
    Setup->>Store: async_load()
    Setup->>Fn: async_seed_store(hass, store, entities, now)
    alt needs_seed (fewer than 96 samples)
        Fn->>Seed: seed(samples, RecorderHistory, entities, now) in recorder executor
        Seed->>Hist: series(ids, now − 42 d, now)
        Hist->>Rec: get_significant_states(...)
        Rec-->>Hist: states
        Hist-->>Seed: (epoch, value) lists
        Seed->>Hist: attribute(climate, preset_mode, now − 42 d, now)
        Hist-->>Seed: (epoch, preset) changes
        Seed->>Seed: to_quarters, merge (existing win), prune
        Seed-->>Fn: SeedResult(samples, added)
        Fn->>Store: replace_samples(samples) → delayed save
    else enough samples
        Fn-->>Setup: 0
    end
    Setup->>Fn: async_backfill_presets(hass, store, climate, now)
    opt not done before
        Fn->>Seed: backfill_presets(samples, RecorderHistory, climate, now)
        Seed->>Hist: attribute(climate, preset_mode, first sample without preset, now)
        Seed->>Seed: fill_presets on copies (samples older than the history stay without a preset)
        Seed-->>Fn: presets by quarter start
        Fn->>Store: apply_presets on the stored samples in the event loop (#89)
        Fn->>Store: extra.presets_backfilled = true → delayed save
    end
```

### 3.4 Nightly learning

```mermaid
sequenceDiagram
    participant Timer as Daily timer (03:30 local)
    participant Store as PlannerStore
    participant L as Learner
    participant Ctx as LearningContext
    participant Slow as SlowFit
    participant Cool as CoolingFit
    Timer->>Ctx: LearningContext(store.samples, now, tz, classifier, cover, efficiency)
    Timer->>L: learn(store.params, ctx)
    L->>Slow: fit(params, ctx)
    Slow->>Ctx: window(28 d), regressor w · f(w_delta)
    Ctx->>Ctx: hours() computed once (hourly aggregate)
    Slow-->>L: params′, FitReport
    L->>Cool: fit(params′, ctx)
    Cool->>Ctx: window(7 d) → night hours, same cover state
    Cool-->>L: params″, FitReport
    L-->>Timer: params″, [reports]
    Timer->>Store: set_params(params″), current efficiency re-applied
```

The timer and the wiring to the entities are added with the coordinator (#4, #5).

### 3.5 Hourly aggregation and slope window

```mermaid
flowchart LR
    Q[quarter samples] --> H["hourly means:<br/>pond, outdoor,<br/>p[mode] for low, high,<br/>boost, boost_low"]
    H --> W["window h−2 … h+2<br/>weights ⅛ ¼ ¼ ¼ ⅛"]
    W --> SL["slope = (T[h+2] − T[h−2]) / 4 h"]
    W --> RG["w[mode], w_delta"]
    SL & RG --> FIT[least squares]
```

The slope and the regressors cover the same interval. With only the middle hour as regressor, the gains
come out ~30 % too low (errors in variables). See the design of #2, §2.

## 4. Planner (#3)

### 4.1 Classes

```mermaid
classDiagram
    direction TB
    class Interval {
        +float start
        +float end
        +float value
    }
    class AttributeParser {
        <<interface>>
        +parse(attributes, tz: tzinfo) list
    }
    class DictListParser {
        +tuple keys
        +tuple value_keys
        +parse(attributes, tz: tzinfo) list
    }
    class PlainListParser {
        +parse(attributes, tz: tzinfo) list
    }
    class PriceTransform {
        +float multiplier
        +float addition
        +apply(value) float
    }
    class OutdoorForecast {
        +list points
        +quarters(start, n, measured) list
    }
    class SolarSurplus {
        +float base_load_kw
        +quarters(start, n, measured_kw, forecast, forecast_now_kw) list
    }
    class EnergyCosts {
        +list price
        +Optional~list~ feed_in
        +Optional~list~ surplus_kw
        +float expensive_surcharge
        +planning_prices() ndarray
        +matrix(params, planning) ndarray
    }
    class PlanRequest {
        +float start
        +float pond
        +str mode_now
        +float target
        +float band
        +ModelParams params
        +list outdoor
        +EnergyCosts costs
        +float margin
        +bool cover
        +float start_penalty
        +bool allow_high
        +bool allow_capacity
        +float preset_penalty
        +float overshoot
        +ceiling float
        +quarters int
        +allowed(mode) bool
    }
    class Plan {
        +list modes
        +list temps
        +list prices
        +float energy_kwh
        +float cost
        +int starts
        +float expensive_share
        +Optional~float~ next_start
        +Optional~float~ next_stop
        +mode str
    }
    class Planner {
        <<interface>>
        +make_plan(request) Plan
    }
    class DynamicProgrammingPlanner {
        +make_plan(request) Plan
    }
    class TuningResult {
        +float surcharge
        +dict costs
        +float days
        +str reason
    }
    AttributeParser <|.. DictListParser
    AttributeParser <|.. PlainListParser
    AttributeParser ..> Interval : points → intervals
    SolarSurplus ..> Interval : forecast
    Planner <|.. DynamicProgrammingPlanner
    DynamicProgrammingPlanner ..> PlanRequest : reads
    DynamicProgrammingPlanner ..> Plan : creates
    PlanRequest o-- EnergyCosts
    PlanRequest ..> CAPACITY_MODES : preset penalty
    PlanRequest o-- ModelParams
    TuningResult <.. Planner : tune_surcharge replays with
```

Module functions: `parse_intervals` (tries the parsers in turn), `quarter_values`, `close_intervals`,
`solar_intervals`, `surplus_now`, `summarize`, `tune_surcharge`.

### 4.2 Planning cycle (core part)

```mermaid
sequenceDiagram
    participant Caller as coordinator (#4, #5)
    participant Prices as prices.parse_intervals
    participant TS as timeseries.quarter_values
    participant FC as OutdoorForecast / SolarSurplus
    participant Costs as EnergyCosts
    participant DP as DynamicProgrammingPlanner
    Caller->>Prices: price sensor attributes (+ forecast sensor)
    Prices-->>Caller: intervals
    Caller->>TS: intervals → price per quarter, PriceTransform
    Caller->>FC: weather forecast, outdoor sensor, PV forecast, surplus sensor
    FC-->>Caller: outdoor and surplus per quarter
    Caller->>Costs: EnergyCosts(price, feed_in, surplus, surcharge)
    Caller->>DP: make_plan(PlanRequest)
    DP->>Costs: matrix(params, planning=True) and matrix(params)
    DP->>DP: backward induction over grid × previous mode
    DP->>DP: forward read-out from the measured pond temperature
    DP-->>Caller: Plan (only the first quarter is executed)
```

### 4.3 Dynamic programming

```mermaid
flowchart TB
    T["for t = N−1 … 0"] --> P["for previous mode p, next mode m"]
    P --> S["T′ = step(grid, m, outdoor[t], starting = p off and m on), rate from rates[t, m, i] = rate(m) · f(T_i − outdoor[t])"]
    S --> C["cost = energy[t, m] (+ surcharge) + start penalty + preset penalty (capacity mode ↔ low/high) + band penalty(T′) + V[t+1, m](T′)"]
    C --> M["V[t, p] = min over m; policy[t, p] = argmin"]
    M --> T
    V0["V[N] = −(T − target) · heat value"] --> T
```

### 4.4 Nightly surcharge tuning

```mermaid
sequenceDiagram
    participant Timer as Daily timer
    participant Tune as tune_surcharge
    participant DP as Planner
    Timer->>Tune: samples (14 days, with prices), params, target, band
    loop candidate in 0, 0.15, 0.30, 0.50, 1.00 €/kWh
        loop every hour of the window
            Tune->>DP: make_plan(prices known at that time, surcharge)
            DP-->>Tune: plan
            Tune->>Tune: execute 4 quarters in the model, add real cost
        end
        Tune->>Tune: reject if the pond left the band
    end
    Tune-->>Timer: TuningResult (lowest real cost, ties: smallest)
```

## 5. COP, heat loss and thermal power (#8)

Formulas: [`cop.md`](cop.md).

### 5.1 Classes

```mermaid
classDiagram
    direction TB
    class FlowAccumulator {
        +float run_threshold_w
        +float settle_s
        +update(t, power, t_in, t_out, outdoor, energy, pond, circulation, capacity)
        +close_hour(t) List~CopBucket~
    }
    class CopBucket {
        +float t
        +float seconds
        +float heat_per_flow_kwh
        +float elec_kwh
        +float out_ks, in_ks, pond_ks, pond_s
        +float lift_ks, lift_s
        +float cal_s, cal_ks
        +float capacity_s
        +float has_sums
        +power_w Optional~float~
        +outdoor Optional~float~
        +lift Optional~float~
        +hours float
        +to_list() list
        +from_list(row)$ CopBucket
    }
    class OutletOffset {
        +Optional~float~ offset
        +float hours
        +str source
    }
    class LossFit {
        +float a_kw
        +float b_kw_per_k
        +int hours
        +Optional~float~ fitted_at
        +Optional~float~ capacity
        +loss_kw(delta) float
        +to_dict() dict
        +from_dict(data)$ Optional~LossFit~
    }
    class LossSelection {
        +Optional~LossFit~ fit
        +str source  fresh, stored, none
        +int hours
        +int hours_needed
    }
    class CopResult {
        +Optional~float~ cop
        +float hours
        +dict by_lift  <5, 5-10, 10-15, >=15 K
        +dict by_power  low, high, boost_low, boost
        +dict hours_by_lift
        +dict hours_by_power
        +dict by_cell  lift bin × level, None under 12 h
        +dict raw_by_cell  heat / electricity, any hours
        +dict hours_by_cell
        +dict lift_by_cell  mean ΔT of the cell
    }
    class Hour {
        <<from learning.py>>
    }
    class ModelParams {
        <<from model.py>>
    }
    FlowAccumulator ..> CopBucket : creates per hour
    CopBucket ..> OutletOffset : outlet_offset
    CopBucket ..> CopResult : cop_flow(inlet, offset)
    OutletOffset ..> CopResult : corrects the outlet
    Hour ..> LossFit : fit_loss
    LossFit ..> LossSelection : select_loss(fresh, stored)
    LossSelection o-- "0..1" LossFit
    Hour ..> CopResult : cop_pond
    LossFit ..> CopResult : cop_pond
    CopResult ..> CopResult : combine(method)
    ModelParams ..> CopResult : model_check
```

Module functions: `capacity_kwh_per_k`, `heat_loss_w_per_k`, `thermal_power_w` (from `ModelParams`),
`cop_flow`, `loss_hours`, `fit_loss`, `select_loss` (fresh fit, else the stored one rescaled to the current
capacity, else none, #63), `cop_pond`, `combine` (flow, pond or average), `model_check`.

### 5.2 Flow method: from state changes to COP

```mermaid
sequenceDiagram
    participant HA as state listeners (#5)
    participant Acc as FlowAccumulator
    participant Store as PlannerStore
    participant Calc as cop_flow / cop_pond / combine
    HA->>Acc: update(t, power / t_in / t_out / outdoor / energy)
    Acc->>Acc: integrate the previous state up to t (step function)
    Acc->>Acc: count only if running and settled, split counter increases
    Acc->>Acc: crossing an hour: keep the finished bucket (#30)
    HA->>Acc: close_hour(t) just after every full hour
    Acc-->>HA: CopBuckets of all hours finished since the last call
    HA->>Store: keep bucket (42 days)
    HA->>Calc: outlet_offset(buckets, now, manual)
    HA->>Calc: cop_flow(buckets, flow, now, window, inlet, offset)
    HA->>Calc: fit_loss(hours, capacity)
    HA->>Calc: select_loss(fresh, store.loss_fit, capacity, loss_hours(hours))
    Calc-->>HA: LossSelection (fit, source, hours, hours needed)
    HA->>Calc: cop_pond(hours, selection.fit, capacity, now, window)
    HA->>Calc: combine(method, flow result, pond result)
    Calc-->>HA: CopResult for the sensors
    HA->>Calc: cop_flow / cop_pond over 42 days (EFFICIENCY_DAYS)
    HA->>Calc: fit_efficiency(result, source) for each: ln COP per cell on ΔT
    HA->>Calc: combine_efficiency(method, flow fit, pond fit)
    Calc-->>HA: LiftEfficiency
    HA->>HA: params.efficiency = efficiency
    HA->>HA: replan with f(T_i − outdoor[t]) per quarter and grid temperature
```

The calculation above (`_calculate_cop`) runs in the executor. It only reads and returns a frozen `CopUpdate`
(COP, loss, efficiency, model check and the fresh loss fit). Back in the event loop `_apply_cop` publishes it
and stores the fit (`set_loss_fit` schedules a save, and the planner thread reads `params`: neither may be
touched from a worker thread, #84, #88):

```mermaid
sequenceDiagram
    participant EL as event loop
    participant Exec as executor (_calculate_cop)
    participant Store as PlannerStore
    EL->>Exec: _calculate_cop(now)
    Exec-->>EL: CopUpdate
    EL->>EL: _apply_cop: data fields, params.efficiency
    opt fresh fit accepted
        EL->>Store: set_loss_fit(fresh)
    end
```

The time zone is passed to `parse_intervals` and `solar_intervals` as a ready-made `tzinfo`
(`dt_util.get_default_time_zone()`): building a `ZoneInfo` from a name can read from disk (#83).

The efficiency is not stored: it is derived from the COP after every COP update and re-applied to every new
`ModelParams` (after loading and after learning).

### 5.3 Counting state of the flow method

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Settling: power above run threshold
    Settling --> Counting: settle time passed and both water temperatures known
    Settling --> Idle: power below run threshold
    Counting --> Idle: power below run threshold
    Counting --> Counting: update (integrate heat, electricity, outlet, inlet and pond)
    Idle --> Calibrating: 30 min off, water flowing, outlet and pond known (#32)
    Calibrating --> Idle: circulation off
    Calibrating --> Settling: power above run threshold
    Calibrating --> Calibrating: update (integrate pond − outlet)
```

### 5.4 Live thermal power (#67)

The measured mode and the thermal power follow a start or stop at once, not only at the quarter's replan.

```mermaid
sequenceDiagram
    participant HA as power sensor / climate entity
    participant Co as PlannerCoordinator
    participant MC as ModeClassifier
    participant S as thermal_power sensor
    HA->>Co: state change (_on_state)
    Co->>Co: _refresh_measured(power)
    Co->>MC: mode(power, preset)
    MC-->>Co: measured mode
    alt before the first plan, or mode unchanged
        Note over Co: nothing is published
    else mode changed
        Co->>Co: thermal_power_w(params, mode, capacity, outdoor)
        Co->>S: async_set_updated_data
    end
```

## 6. Control and safety (#4)

Design: [`design/2026-11-17-control-and-safety.md`](design/2026-11-17-control-and-safety.md).

### 6.1 Classes

```mermaid
classDiagram
    direction LR
    class SafetyGuard {
        +SafetySettings settings
        -set _active
        +decide(plan_mode, pond, pond_age, target, band, ceiling, allow_high, allow_capacity, previous) Decision
    }
    class SafetySettings {
        +float far_below
        +float hysteresis
        +float stale_after
    }
    class Decision {
        +str mode
        +str reason
        +Optional~float~ cap
    }
    class SetpointStrategy {
        <<interface>>
        +setpoint(mode, inlet, pond, min_temp, max_temp, step, running) float
    }
    class OffsetSetpoint {
        +dict offsets  off, low, high, boost, boost_low, start
        +setpoint(mode, inlet, pond, min_temp, max_temp, step, running) float
    }
    class FilteredBase {
        +float window_s
        +float min_s
        +float hysteresis
        +add(t, value)
        +mean(now) Optional~float~
        +base(now, step) Optional~float~
    }
    class PresetStrategy {
        <<interface>>
        +preset(mode) Optional~str~
    }
    class CapacityPreset {
        +str efficient
        +str capacity
        +preset(mode) str
    }
    class NoPreset {
        +preset(mode) None
    }
    class CAPACITY_MODES {
        <<constant>>
        boost, boost_low
    }
    class MismatchTracker {
        +float grace
        +float repair_after
        +applied(mode, now)
        +observe(measured, now) tuple
    }
    class ShortfallTracker {
        +float settle
        +int count
        +float repair_after
        +Optional~float~ since
        +applied(mode, now)
        +observe(measured, now) tuple
    }
    class HeatPumpController {
        +str climate_entity
        +setpoint_for(decision, inlet, pond, running) Optional~float~
        +async_apply(decision, inlet, pond, control, now, running) ApplyResult
        +async_set_preset(preset) bool
        +async_release()
        +check_following(measured_mode, now) bool
        +check_power(measured_mode, now) bool
        +check_pond_sensor(missing, entity)
    }
    class ApplyResult {
        +Optional~float~ setpoint
        +bool sent
        +str reason
        +Optional~str~ preset
    }
    SafetyGuard o-- SafetySettings
    SafetyGuard ..> Decision : returns
    SetpointStrategy <|.. OffsetSetpoint
    PresetStrategy <|.. CapacityPreset
    PresetStrategy <|.. NoPreset
    CapacityPreset ..> CAPACITY_MODES
    HeatPumpController o-- SetpointStrategy
    HeatPumpController o-- PresetStrategy
    HeatPumpController o-- MismatchTracker
    HeatPumpController o-- ShortfallTracker
    HeatPumpController ..> ApplyResult : returns
    HeatPumpController ..> Decision : applies
```

### 6.2 Safety rules

```mermaid
stateDiagram-v2
    [*] --> Plan
    Plan --> BelowBand: pond < target − band
    BelowBand --> FarBelow: pond < target − band − 0.3
    FarBelow --> BelowBand: pond ≥ target − band − 0.25
    BelowBand --> Plan: pond ≥ target − band + 0.05
    Plan --> AboveBand: pond > ceiling
    AboveBand --> Plan: pond ≤ ceiling − 0.05
    Plan --> NoData: pond unknown > 30 min
    NoData --> Plan: pond known
    Plan --> NoPlan: no valid plan
    NoPlan --> Plan: plan available
```

### 6.3 Applying a decision

```mermaid
sequenceDiagram
    participant Co as coordinator (#5)
    participant Guard as SafetyGuard
    participant Ctl as HeatPumpController
    participant SP as OffsetSetpoint
    participant PS as PresetStrategy
    participant HP as climate entity
    participant IR as issue registry
    Co->>Guard: decide(plan mode, pond, ...)
    Guard-->>Co: Decision
    Co->>Ctl: async_apply(decision, inlet, pond, control, now, running)
    Note over Ctl: decision.cap (no pond temperature): inlet and pond are clamped to the cap first (#85); at or above the cap there is no start offset (#90)
    Ctl->>SP: setpoint(mode, inlet, pond, min, max, step, running)
    Note over SP: not running and a heating mode: start offset (+2)
    SP-->>Ctl: setpoint
    Ctl->>PS: preset(mode)
    Note over PS: CapacityPreset: boost and boost_low → capacity, other modes → efficient<br/>NoPreset: None
    PS-->>Ctl: preset
    alt dry run, HVAC off or unavailable
        Ctl-->>Co: ApplyResult(setpoint, sent=false, reason, preset)
    else
        opt preset differs and the heat pump offers it
            Ctl->>HP: climate.set_preset_mode
        end
        opt setpoint differs
            Ctl->>HP: climate.set_temperature
        end
        Ctl-->>Co: ApplyResult(setpoint, sent, reason, preset)
    end
    Co->>Ctl: check_following(measured mode, now)
    opt no follow for 2 h
        Ctl->>IR: create repair issue
    end
    Co->>Ctl: check_power(measured mode, now)
    opt high or boost on low power (low or boost low) for 2 h
        Ctl->>IR: create repair issue (heat_pump_underpowered)
    end
    Co->>Ctl: check_pond_sensor(reason is no_pond_temperature, sensor) (#85)
    opt water temperature missing
        Ctl->>IR: create repair issue (pond_sensor_missing, notification only)
    end
```

### 6.4 Starting a stopped heat pump (#24)

```mermaid
stateDiagram-v2
    [*] --> Stopped
    Stopped --> Starting: decision low, high, boost low or boost
    Starting --> Running: power ≥ low_w (re-apply at once)
    Starting --> Starting: not started (repair after 2 h, as any mismatch)
    Running --> Stopped: decision off
    Running --> Starting: power < low_w at the next quarter
    note right of Starting
        setpoint = inlet + offset_start (+2)
    end note
    note right of Running
        setpoint = inlet + offset of the mode (low 0, high +1, boost low 0, boost +1)
    end note
```

### 6.5 Stable high power (#54)

Design: [`design/2026-11-29-stable-high-power.md`](design/2026-11-29-stable-high-power.md).

The setpoint is built on a filtered inlet temperature, so a sensor that flips between two whole degrees does
not change the setpoint, and a high block reaches a full offset.

```mermaid
sequenceDiagram
    participant HA as inlet sensor
    participant Co as PlannerCoordinator
    participant FB as FilteredBase
    participant Ctl as HeatPumpController
    participant HP as climate entity
    HA->>Co: state change (_on_state)
    Co->>FB: add(t, value)
    Co->>FB: base(now, climate step)
    FB-->>Co: base (kept unless the mean moved ≥ step/2 + 0.2)
    alt base unchanged
        Note over Co: nothing is sent
    else base changed and control is on
        Co->>Ctl: async_apply(decision, base, pond, control, now, running)
        opt setpoint differs
            Ctl->>HP: climate.set_temperature
        end
    end
```

```mermaid
stateDiagram-v2
    [*] --> NoShortfall
    NoShortfall --> Settling: high or boost applied
    Settling --> Watching: settle time passed (20 min)
    Watching --> Watching: measured low (count < 2)
    Watching --> Shortfall: measured low twice in a row
    Watching --> NoShortfall: measured off or high, or mode changed
    Shortfall --> Repair: shortfall for 2 h (repair issue)
    Shortfall --> NoShortfall: measured off or high, or mode changed
    Repair --> NoShortfall: measured off or high, or mode changed (issue cleared)
```

## 7. Home Assistant layer (#5)

Design: [`design/2026-11-17-entities-and-configuration.md`](design/2026-11-17-entities-and-configuration.md).

### 7.1 Components

```mermaid
classDiagram
    direction LR
    class PlannerCoordinator {
        +PlannerStore store
        +InputReader inputs
        +PresetStrategy presets
        +DynamicProgrammingPlanner planner
        +Learner learner
        +SafetyGuard guard
        +HeatPumpController controller
        +FilteredBase inlet_base
        +PowerIntegrator power
        +FlowAccumulator flow
        +PredictionTracker tracker
        +PlannerData data
        +PlannerTexts texts
        +async_start()
        +async_stop()
        +async_replan()
        +async_learn()
        +async_set_setting(key, value)
        +boost bool
        +ceiling float
        +capacity bool
        +preset() Optional~str~
    }
    class PlannerData {
        +Plan plan
        +Decision decision
        +ApplyResult applied
        +bool shortfall
        +float shortfall_since
        +CopResult cop
        +float heat_loss_w_per_k
        +float thermal_power_w
        +float prediction_error
    }
    class CopUpdate {
        <<frozen>>
        +CopResult cop
        +LossSelection loss_selection
        +LiftEfficiency efficiency
        +str model_check
        +Optional~LossFit~ fresh_loss_fit
    }
    class InputReader {
        +pond() float
        +outdoor() float
        +inlet() float
        +power_w() float
        +prices(start) PriceSeries
        +price_now(t) float
        +async_outdoor_forecast(now) OutdoorForecast
        +surplus(start, n, heat_pump_w) list
    }
    class PlannerEntity {
        <<CoordinatorEntity>>
        +unique_id
        +translation_key (via TranslationKeys)
        +name (only with a fixed language)
        +device_info
    }
    class TranslationKeys {
        +water_type: str
        +key(key) str
    }
    class PlannerTexts {
        +language: str | None
        +async_load(hass, option, water_type)$ PlannerTexts
        +entity_name(key) str | None
        +attribute_text(key, attribute, code) str | None
    }
    class PlannerSensor
    class PondThermostat {
        <<ClimateEntity>>
        +current_temperature
        +target_temperature
        +hvac_action
        +async_set_temperature(temperature)
    }
    class SettingNumber
    class SettingSwitch
    class CopMethodSelect
    class RelearnButton
    PlannerCoordinator o-- PlannerData
    PlannerCoordinator ..> CopUpdate : _calculate_cop returns, _apply_cop publishes
    PlannerCoordinator o-- InputReader
    PlannerCoordinator o-- PlannerStore
    PlannerCoordinator o-- HeatPumpController
    PlannerCoordinator o-- PlannerTexts
    PlannerEntity <|-- PlannerSensor
    PlannerEntity <|-- PondThermostat
    PlannerEntity <|-- SettingNumber
    PlannerEntity <|-- SettingSwitch
    PlannerEntity <|-- CopMethodSelect
    PlannerEntity <|-- RelearnButton
    PlannerEntity --> PlannerCoordinator : observes
    PlannerEntity ..> TranslationKeys : translation key per water type
    PlannerTexts o-- TranslationKeys
    PlannerEntity ..> PlannerTexts : name, *_text attributes
```

### 7.2 Setup

```mermaid
sequenceDiagram
    participant HA as Home Assistant
    participant Init as async_setup_entry
    participant Co as PlannerCoordinator
    participant Store as PlannerStore
    participant Texts as PlannerTexts
    participant Ent as platforms
    HA->>Init: config entry
    Init->>Co: PlannerCoordinator(hass, entry)
    Init->>Co: async_start()
    Co->>Store: async_load()
    Co->>Co: seed from the recorder if needed, fill missing presets once
    Co->>Co: state listeners and timers (quarter, hour, 03:30)
    Co->>Co: COP, first plan
    alt start fails
        Init->>Co: async_stop() (no lingering timers)
    end
    Init->>Texts: async_load(hass, language option, water type option)
    Texts->>HA: async_get_translations(fixed language or system language, "entity")
    Init->>Co: texts
    Init->>Ent: forward setup: sensor, number, switch, select, button
    Ent->>Co: observe
```

### 7.3 Quarter cycle

```mermaid
sequenceDiagram
    participant T as timer :00/:15/:30/:45 +5 s
    participant Co as PlannerCoordinator
    participant In as InputReader
    participant St as PlannerStore
    participant P as Planner (executor)
    participant G as SafetyGuard
    participant C as HeatPumpController
    participant E as entities
    T->>Co: _on_quarter
    Co->>St: add(sample of the past quarter, with price and preset)
    Co->>Co: tracker.observe(pond)
    Co->>In: prices, outdoor forecast, surplus
    Co->>P: make_plan(PlanRequest)
    P-->>Co: Plan
    Co->>G: decide
    G-->>Co: Decision
    Co->>C: async_apply (dry run when control is off)
    Co->>Co: check_following, check_power, predict +4 h
    Co->>E: async_set_updated_data
```

### 7.4 Settings changed by the user

```mermaid
sequenceDiagram
    participant U as user
    participant N as thermostat / number / switch / select
    participant Co as PlannerCoordinator
    participant St as PlannerStore
    U->>N: set value
    N->>Co: async_set_setting(key, value)
    Co->>St: set_setting (saved after 60 s)
    opt control turned off
        Co->>Co: controller.async_release() (efficient preset)
    end
    alt target (thermostat), band, cover or control
        Co->>Co: schedule_replan (2 s debounce)
    end
    alt volume, flow, COP method or cover
        Co->>Co: recalculate COP, heat loss, thermal power
    end
    Co->>N: async_set_updated_data
```

### 7.5 Config flow and options flow (#75)

```mermaid
sequenceDiagram
    participant U as user
    participant F as ConfigFlow
    participant O as OptionsFlow
    participant HA as Home Assistant
    U->>F: user: name and water type
    alt pond
        F->>U: water_pond (sensors with pond texts)
    else pool
        F->>U: water_pool (same schema, pool texts)
    end
    U->>F: heat pump, temperatures, power
    F->>F: unique id = heat pump
    F->>U: prices, solar, COP (shared steps)
    F->>HA: create entry (data: links, options: defaults + water_type)
    U->>O: init: water type
    alt pond
        O->>U: settings_pond
    else pool
        O->>U: settings_pool
    end
    O->>HA: save options, reload entry
    Note over HA: names and icons follow the water type, but keys, unique IDs and entity IDs stay
```

## 8. Lovelace card (#10)

Design: [`design/2026-11-17-lovelace-card.md`](design/2026-11-17-lovelace-card.md). User documentation:
[`card.md`](card.md).

### 8.1 Modules

```mermaid
classDiagram
    direction TB
    class PondHeatpumpPlannerCard {
        <<LitElement pond-heatpump-planner-card>>
        +setConfig(config)
        +hass
        +getCardSize() int
        +getConfigElement()$
        +getStubConfig(hass)$
        +getGridOptions()
        +resized(width)
    }
    class PondHeatpumpPlannerCardEditor {
        <<LitElement, ha-form>>
        +setConfig(config)
    }
    class PhpcGauge {
        <<LitElement phpc-gauge>>
        +model GaugeModel
        +language
        +set-target event
        +set-band event
    }
    class viewmodel {
        <<module>>
        +buildViewModel(hass, config, now) CardViewModel
        +heatPumpEntities(hass, config, planner)
        -onOrRunning(entity) entity state, else measured_mode low, high or boost
    }
    class entities {
        <<module>>
        +plannerDevices(hass) list
        +resolvePlanner(hass, deviceId) map
    }
    class chart {
        <<module>>
        +chartWindow(now, planEnd, hours) ChartWindow
        +scales(plan, w, h) ChartScales
        +measuredPath(scales) / predictedPath(plan, scales)
        +pastQuarters(plan, start) list~PastQuarter~
        +pricePath(plan, scales)
        +quarterAt(scales, x) / hoverInfo(plan, scales, t)
        +timeTicks(start, end)
        +runs(quarters)
        +summary(plan, t, language) string
    }
    class PhpcPlanChart {
        <<LitElement phpc-plan-chart, no shadow root>>
        +model PlanModel
        -hover quarter
        +pointer / keyboard → hairline + tooltip
    }
    class gaugeMath {
        <<module gauge-math>>
        +sparkline(history, target, band, box)
        +ring(target) Ring
        +angleOf(ring, temp) float
        +tempAt(ring, x, y, step, min, max) float
    }
    class templates {
        <<modules>>
        +illustration(model, t)
        +planChart(plan, t, language, width, hover)
        +tooltipLines(info, t, language)
        +planLegend(plan, t)
        +figures / switches / modelSection / nextLine
    }
    class localize {
        <<module>>
        +localizer(language) Localizer
        +cardLanguage(config, plannerLanguage, profile) string
    }
    class format {
        <<module>>
        +clockText(ms, language) string
        +numberText(value, digits, language) string
        +time(iso, language) string
        +num / fixed / power / temperature / withUnit
    }
    class layout {
        <<module>>
        +layoutFor(width) Layout
        +spanFor(layout, block) int
        +GRID_OPTIONS
    }
    PondHeatpumpPlannerCard ..> viewmodel : on hass change
    viewmodel ..> entities
    PondHeatpumpPlannerCard o-- PhpcGauge
    PondHeatpumpPlannerCard o-- PhpcPlanChart
    PondHeatpumpPlannerCard ..> templates
    PhpcPlanChart ..> templates
    PhpcPlanChart ..> chart
    templates ..> chart
    viewmodel ..> format
    templates ..> format : 24-hour clock, units
    chart ..> format
    PhpcGauge ..> gaugeMath
    PondHeatpumpPlannerCard ..> localize
    PondHeatpumpPlannerCard ..> layout : ResizeObserver width
    PondHeatpumpPlannerCardEditor ..> entities
    viewmodel ..> localize : cardLanguage
    PondHeatpumpPlannerCardEditor ..> localize : cardLanguage, labels
```

### 8.2 Loading and updating

```mermaid
sequenceDiagram
    participant Py as integration (async_setup)
    participant FE as Home Assistant frontend
    participant Card as card
    participant VM as buildViewModel
    participant G as phpc-gauge
    participant Svc as hass.callService
    Py->>Py: static path /pond_heatpump_price_planner/pond-heatpump-planner-card.js
    Py->>FE: add_extra_js_url(…?v=version)
    FE->>Card: define elements, window.customCards
    FE->>Card: setConfig, hass
    Card->>VM: build(hass, config)
    VM-->>Card: view model + signature (last_updated of its entities)
    Card->>Card: render only when the signature changed
    G->>G: drag / − + / slider (local value, 1 s debounce)
    G-->>Card: set-target / set-band
    Card->>Svc: climate.set_temperature / number.set_value
    Card->>Svc: switch.turn_on / turn_off (switches)
```

### 8.3 Plan chart window and hover (#22)

```mermaid
sequenceDiagram
    participant U as pointer / keyboard
    participant PC as phpc-plan-chart
    participant C as chart.ts
    PC->>C: scales(plan): chartWindow(now, plan end, hours)
    C-->>PC: window end − hours … end, measured points up to now
    PC->>PC: draw measured (solid) and predicted (dashed) lines
    C->>C: pastQuarters(): measured mode and price per quarter before the plan (#34)
    C-->>PC: past quarters, their expensive marking, price range incl. the past
    PC->>PC: draw past mode bars (lighter), expensive quarters, one price line through past and plan
    U->>PC: pointermove / ← →
    PC->>C: quarterAt(x) → hoverInfo(quarter)
    C-->>PC: time, temperature (measured or predicted), mode, price (also for past quarters)
    PC->>PC: hairline, dot and tooltip (only the chart re-renders)
    U->>PC: pointerleave (mouse), tap outside, Escape
    PC->>PC: hide
```

### 8.4 Animations

```mermaid
stateDiagram-v2
    [*] --> Still
    Still --> Moving: boolean entity on (fan, flow, compressor)
    Moving --> Still: entity off, unavailable or not configured
    Moving --> Still: prefers-reduced-motion
    note right of Moving
        fan: rotate · water: dashes along the pipes
        compressor: piston and refrigerant dashes
        pond waves: always, except reduced motion
    end note
```

### 8.5 Language (#28)

The card picks one language for its texts, dates and numbers; the integration fixes its entity names and the
`*_text` attributes only when its option is not automatic.

```mermaid
flowchart TD
    A{card option language} -->|en / nl| L[that language]
    A -->|auto or missing| B{mode sensor attribute language}
    B -->|en / nl| L2[the integration's language]
    B -->|auto or missing| C[profile language hass.locale.language]
    L --> T[localizer, dayText, numberText]
    L2 --> T
    C --> T
```

## 9. Documentation site (#56)

The Markdown in `docs/` is the single source: GitHub renders it as it is, and MkDocs (Material theme,
`mkdocs.yml`) builds the site on GitHub Pages from it. `docs/hooks.py` changes three things while building:
links to `design/…` point to GitHub (the designs are not on the site), GitHub's `#gh-light-mode-only` /
`#gh-dark-mode-only` image fragments become Material's `#only-light` / `#only-dark`, and `brand/icon.svg` is
added as logo and favicon. `docs/overrides/partials/header.html` is Material's header with a support button.

Screenshots come from two scripts that never touch a real installation: `scripts/screenshot_card.py`
renders the card bundle with example states, `scripts/demo_screenshots.py` starts a made-up Home Assistant
from `scripts/demo/` and takes the Home Assistant screens.

```mermaid
flowchart LR
    MD[docs/*.md] --> H[docs/hooks.py]
    I[brand/icon.svg] --> H
    H --> M[mkdocs build --strict]
    O[overrides/partials/header.html] --> M
    C[scripts/screenshot_card.py] --> P[docs/images/*.png]
    D[scripts/demo_screenshots.py + scripts/demo/] --> P
    P --> M
    M --> S[site/]
    S -->|.github/workflows/docs.yml on push to main| G[GitHub Pages]
```
