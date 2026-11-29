# Stable high power: a filtered setpoint base and shortfall detection

- Issue: #54
- Status: **approved** (2026-11-29)
- Date: 2026-11-29

## 1. Purpose

High (and boost) set the heat pump to *inlet + offset*. The inlet sensor of many heat pumps reports whole
degrees. When the real inlet temperature lies near the middle of a degree, two things go wrong:

1. **The offset is too small in reality.** With a real inlet of 14.5 °C, the sensor reads 14 most of the
   time, the setpoint becomes 15, and the heat pump sees only +0.5 K. Its inverter then stays at the
   minimum.
2. **The setpoint jumps.** The sensor flips between 14 and 15 every few minutes. Every change triggers a
   new setpoint (14 ↔ 15 on low, 15 ↔ 16 on high). The higher value lasts seconds, too short for the
   compressor to ramp up.

Nothing notices this: the mismatch tracker only compares *off* with *running* (low and high may mix while
modulating), so a whole high block on low power goes unseen.

### Measurements (W'eau, 29-11-2026, pond 14.8 °C, air 2 °C, preset `quick_heat`)

| Time | Plan | Setpoint / inlet sensor | Outlet | Power |
|---|---|---|---|---|
| 03:30–05:00 | high | 15 / 14 (steady) | 16 | 1060–1090 W |
| 05:00–06:00 | low | 14 / 14 | 15 | 1030 → 390 W (slow ramp down) |
| 06:00–08:30 | low | 14 / 14 ↔ 15 | 15 | 390–425 W |
| 08:30–09:00 | high | 15 ↔ 16 / 14 ↔ 15 | 15 | 370–425 W |

Over three days (5-minute means): setpoint − inlet sensor = +1 gave high power in 715 of 770 cases,
+2 in 16 of 17. Earlier tests (design 2026-11-24) showed +2 draws no more than +1 once the heat pump is at
full power, so a larger offset costs nothing.

As a first step the high offset was raised to 2 in the options. This design removes the cause.

## 2. Decisions

| Question | Decision |
|---|---|
| Base of the setpoint | The time-weighted mean of the inlet sensor over the last 15 minutes, not the last reading. A sensor that flips between 14 and 15 then gives e.g. 14.4. |
| When the base changes | Only when the filtered inlet differs from the current base by at least 0.5 + 0.2 K (hysteresis). The setpoint stays the same while the reading flips. |
| Rounding | The base is rounded to the setpoint step as now; the hysteresis works on the filtered value. |
| Start setpoint | Unchanged: a stopped heat pump still gets the start offset. |
| Shortfall | New: high or boost applied, compressor running, but measured *low* for two replans in a row after the settle time. |
| Shortfall result | An attribute `shortfall` (plus `shortfall_since`) on the mode sensor and the thermostat, and a repair issue after 2 h, like the mismatch. The `reason` of the decision stays as it is. No automatic offset change. |
| Learning | No change: samples already carry the measured power, and the mode of a sample comes from that power, not from the plan. |

## 3. Setpoint base

A new class `FilteredBase` in `core/setpoint.py` (pure Python):

- `add(t, value)`: a reading of the inlet sensor (state change).
- `mean(now)`: time-weighted mean over the window (15 min). With fewer than 5 minutes of data, the last
  reading.
- `base(now, step)`: the current base. It keeps the base it gave before, unless
  `|mean − base| ≥ step / 2 + hysteresis`; then it takes `round_to_step(mean)`.

`OffsetSetpoint.setpoint` keeps its signature; the coordinator passes the filtered base instead of the raw
reading (the `inlet` argument). The strategy stays unaware of filtering (SRP).

The inlet listener in the coordinator feeds `FilteredBase` and calls `_async_reapply` only when the base
changes, not on every reading. A start (power above the threshold) still reapplies at once.

## 4. Shortfall detection

A new class `ShortfallTracker` in `core/safety.py`, next to `MismatchTracker` (same pattern):

- `applied(mode, now)`: as in `MismatchTracker`.
- `observe(measured, now) -> (shortfall, raise_repair)`: a shortfall when the applied mode is high or boost,
  the measured mode is low, and at least `settle_minutes` have passed since the mode was applied. It counts
  after two replans in a row (≥ 15 min). A repair issue follows after 2 h.
- Defrosting gives *off*, not *low*, so it does not count. Off while high is applied stays the business of
  `MismatchTracker`.

The controller owns the tracker like the mismatch tracker and raises/clears the repair issue
(`ISSUE_UNDERPOWERED`, translation key in `strings.json`, en and nl).

## 5. Entities

- Mode sensor and thermostat: attributes `shortfall` (bool) and `shortfall_since` (ISO time or null).
- The `reason` attribute keeps the reason of the decision (plan, below band, …); the plan does not change.
- Repair issue `heat_pump_underpowered` (en, nl) after 2 h of shortfall, cleared when it ends.

## 6. Structure

| Module | Change |
|---|---|
| `core/setpoint.py` | `FilteredBase` (new) |
| `core/safety.py` | `ShortfallTracker` (new) |
| `control.py` | owns `ShortfallTracker`, repair issue |
| `coordinator.py` | feeds `FilteredBase`, reapplies on base change only, passes the base, exposes the shortfall |
| `sensor.py`, `climate.py` | attributes |
| `strings.json`, `translations/en.json`, `translations/nl.json` | repair issue |
| `docs/architecture.md` | class diagram (`FilteredBase`, `ShortfallTracker`), sequence diagram of the inlet listener, state diagram of the shortfall |

## 7. Tests

- `FilteredBase`: a reading flipping 14/15 with 40 % at 15 keeps base 14; a steady rise to 15.3 moves the
  base to 15 once; fewer than 5 min of data uses the last reading; step 0.5.
- `ShortfallTracker`: no shortfall before the settle time; shortfall after two low observations on high;
  boost counts too; off does not count; changing the mode resets; repair after 2 h.
- Coordinator (HA tests): inlet flips do not send a new setpoint; a base change does; the shortfall
  attribute appears and the repair issue is raised and cleared.

## 8. Out of scope

- Raising the offset automatically on a shortfall.
- Modelling the slow ramp down from high to low (about an hour on the W'eau).
- Using the pond sensor as the base of the setpoint.
