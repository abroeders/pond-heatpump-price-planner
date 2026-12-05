# Outdoor-temperature-dependent heating rate

- Issue: #73
- Status: **approved**
- Date: 2026-12-02
- Follows: `2026-11-17-thermal-model.md`, `2026-11-17-planner.md`, `2026-11-17-cop-calculation.md`

> **Note:** the temperature lift ΔT (water − outdoor temperature) replaces the outdoor temperature in the
> COP cells, the fit and the planner; see `2026-12-05-cop-table.md` (#77). This document describes the
> first version.

## 1. Purpose

An air-source heat pump delivers less heat per kWh when the outside air is cold. Today the thermal model
uses a constant heating rate per mode (`gain_m · power_m`), so the planner sees no difference between a kWh
in a frosty night and a kWh on a mild afternoon. The outdoor temperature is only used for the heat loss.

The COP is already measured per outdoor bin (`<5`, `5-10`, `10-15`, `>=15`). This design turns that
measurement into a smooth correction factor `f(T_out)` on the heating rate, so that with similar prices the
planner prefers the warmer quarters.

## 2. Model

Per quarter with outdoor temperature `T_out[t]`:

    T[t+1] = T[t] + DT * (gain_m * f(T_out[t]) * s * power_m - k * (T[t] - T_out[t]) + offset)

    f(T) = clamp(1 + β · (clamp(T, T_lo, T_hi) − T_ref), F_MIN, F_MAX)

- `T_ref = 10 °C` (fixed): the learned `gain_m` is the gain at 10 °C outside.
- `β` is one relative slope for all modes (K⁻¹); the differences between modes stay in `gain_m`.
- `[T_lo, T_hi]`: the range of the measured bin means, widened by `EXTRAPOLATE_K = 2 K` on both sides; outside
  it `f` stays flat (no extrapolation of a straight line into unmeasured territory).
- `β` is clamped to `[0, BETA_MAX]` with `BETA_MAX = 0.04 K⁻¹` (a COP that rises with the cold, or by more
  than 4 %/K, is not physical for this machine); `f` is clamped to `[0.6, 1.4]`.
- Without a fit, `f ≡ 1`: the model, learning and plan are exactly as today.

## 3. Deriving β from the COP (cross table)

Cold hours are more often run in high or boost, whose COP is lower because of the mode, not the cold. A COP
per outdoor bin over all modes would mix both effects. So the COP is kept per **cell** (outdoor bin × power
level), and one common slope is fitted with a level of its own per mode (fixed effects):

    ln COP[m, b] = a_m + β · (T̄_b − T_ref)          weighted by the hours of the cell

- `T̄_b`: the hour-weighted mean outdoor temperature of the cell (not the nominal bin centre), from
  `outdoor_ks / outdoor_s` of the flow buckets or `Hour.outdoor` of the pond method.
- A cell counts with at least `MIN_CELL_HOURS = 12` h. The fit needs at least one mode with cells in two
  different bins, at least 48 h in those cells, and bin means at least 3 K apart. Otherwise: no fit.
- The log form makes the slope relative (the same %/K for every mode); for small `β` it equals the linear
  slope of `f`.
- Window: `EFFICIENCY_DAYS = 42` (the full retention of samples and buckets), longer than the COP window,
  because the slope needs a spread in outdoor temperature.
- Source: the configured COP method. `flow` and `pond` each give a fit; `average` takes the hour-weighted
  mean of the `β` of the methods that have one (and the union of their ranges).

`CopResult` gets the cells (`by_cell`, `hours_by_cell`, `outdoor_by_cell`); `_summarize` already sees the
bin and level per row, the rows only need the outdoor temperature added.

## 4. Code structure

New module `core/efficiency.py` (no Home Assistant imports):

```python
class OutdoorEfficiency(Protocol):
    def factor(self, t_out: float) -> float: ...

class ConstantEfficiency:          # f ≡ 1, the default and the fallback
class LinearEfficiency:            # slope, t_ref, t_lo, t_hi, hours, source
def fit_efficiency(result: CopResult | None, ...) -> LinearEfficiency | None
def combine_efficiency(method, flow, pond) -> OutdoorEfficiency
```

- **Strategy**: `ModelParams.efficiency: OutdoorEfficiency` (default `ConstantEfficiency()`, not stored in
  `to_dict`; it is derived from the COP after every COP update). `ModelParams.rate(mode, t_out=None)`
  applies `factor(t_out)` when `t_out` is given; `rate(mode)` stays the rate at `T_ref`. `step()` passes its
  `t_out`, so the planner read-out and the tuning simulation follow automatically.
- **Planner**: the heating rates become a matrix `rates[t, m] = rate(m) · f(outdoor[t])`, computed once
  before the backward induction. The heat value at the horizon uses the low rate at the mean factor of the
  horizon.
- **Learning** (consistency): `LearningContext` gets the efficiency. `SlowFit` and `CoolingFit` use the
  regressor `w[mode] · f(outdoor of the window)` instead of `w[mode]`, so the fitted `gain_m` is normalised
  to `T_ref` and the correction is not counted twice. `Hour` gets `w_outdoor` (outdoor averaged over the
  slope window, like `w_delta`). `cop_pond` keeps using the unweighted `w` for electricity.
- **Coordinator**: `_update_cop` computes the efficiency from the COP results and sets
  `params.efficiency`; the replan that follows uses it. `thermal_power_w` uses the current outdoor
  temperature.
- `model_check` is unchanged: a common factor does not change the ratio low/high.

## 5. Visibility

- COP sensor, new attributes: `outdoor_slope` (%/K, `None` without a fit), `outdoor_factor` (f at the
  current outdoor temperature), `outdoor_reference` (10 °C), `outdoor_range` (`[T_lo, T_hi]`),
  `outdoor_fit_hours`, `outdoor_cells` (COP per bin × level, with hours).
- Heating-rate sensors (low/high/boost/boost low): the state stays the rate at 10 °C; new attribute
  `rate_now` (K/h at the current outdoor temperature).
- Diagnostics: the efficiency fit (slope, range, cells, source).

## 6. Introduction

Existing gains were learned at the outdoor temperatures of the last weeks (about 5–8 °C). With `T_ref = 10 °C`
they are briefly a little low; the `SlowFit` blend (0.3 per fit) moves them to the 10 °C value over a few
fits. No storage migration: buckets and samples already hold outdoor temperature and power level.

## 7. Tests

- `efficiency`: fit with a known slope and mode levels (recovers β); mode-mix case (cold hours in high only
  in one mode → slope not overestimated); too little data → `None`; clamping of β, T and f; flat outside the
  range; `average` combination.
- `model`: `rate(mode, t_out)` with `ConstantEfficiency` equals `rate(mode)`; `step` uses the factor.
- `planner`: equal prices, colder quarter vs warmer quarter → heating in the warmer one; with
  `ConstantEfficiency` the plan equals the current plan (same modes and temperatures).
- `learning`: synthetic data generated with β > 0 → `SlowFit` recovers the gains at `T_ref`.
- HA tests: attributes present on the COP and rate sensors.

## 8. Documentation

- `docs/architecture.md`: class diagram (`OutdoorEfficiency`, `ConstantEfficiency`, `LinearEfficiency`,
  `ModelParams.efficiency`), sequence diagram of the COP update → efficiency → replan, the learning sequence
  with the efficiency in `LearningContext`; Strategy in the design-principles table.
- User docs: thermal model / COP pages (what the factor means, where to see it, when it becomes active).

## 9. Out of scope

Defrost cycles as a separate effect; dependence on the water temperature (condenser side); changes to the
weather forecast or the outdoor bias correction; an option to switch the correction off (the data
thresholds are the fallback).
