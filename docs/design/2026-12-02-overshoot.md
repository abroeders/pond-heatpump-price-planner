# Overshoot: storing heat above the band

- Issue: #69
- Status: **approved**
- Date: 2026-12-02
- Follows: `2026-11-17-planner.md`

## 1. Purpose

A pond that is a little too warm does no harm; a pond that is too cold does. Today the band is symmetric:
the planner treats 0.1 K above the band as just as bad as 0.1 K below it, and the safety rule switches the
heat pump off at the upper edge. That leaves cheap quarters unused.

Example, 2 Dec 2026 (target 14.8 °C, band 0.25 K, margin 0.07 K):

| Time | Price | Plan | Pond |
|---|---|---|---|
| 08:30–13:30 | € 0.39–0.40 | low | 14.78 → 14.98 °C (upper limit of the plan) |
| 13:30–19:45 | € 0.40–0.52 | off | 14.98 → 14.64 °C (lower limit) |
| 19:45–23:45 | € 0.41–0.52 | low | 14.64 → 14.81 °C |

With room above the band, heating would have continued after 13:30 at about € 0.40 and the evening run at
€ 0.49–0.52 would have been shorter. A 21 m³ pond holds about 24 kWh of heat per kelvin, so 0.1 K of extra
room moves about 0.7 kWh of electricity (COP 3.4) from the evening peak to the afternoon: about € 0.08 a
day at a price gap of € 0.11.

## 2. Behaviour

The new option `overshoot` sets how far above the target the plan may go, as a multiple of the band:

```
ceiling = target + overshoot × band        (overshoot 1.0–2.0, default 1.0 = today's behaviour)
```

| Pond | Planner penalty per quarter | Safety rule |
|---|---|---|
| below `target − band + margin` | strict (as today) | below band / far below band (as today) |
| inside the band | none | – |
| between `target + band` and `ceiling − margin` | small: `PENALTY_OVERSHOOT` × K | – |
| above `ceiling − margin` | strict (as today) | – |
| above `ceiling` | strict | `above_band`: off (hysteresis as today) |

- **Small penalty** `PENALTY_OVERSHOOT` = € 0.01 per K per quarter: 0.1 K above the band for 6 h costs
  € 0.024. The planner only goes above the band when the price difference pays for that, the extra heat
  loss of a warmer pond (already in the model) and the extra start, if any. With flat prices it may still
  go a little above the band when one longer run saves a start (start penalty). It is a constant, not an
  option.
- **Margin** applies at the lower edge and below the ceiling; between band and ceiling it does not apply.
- **Heat value at the horizon:** the planner values the heat left at the end of the horizon at the mean
  price. Heat above `target + band` gets no value there, so the plan does not fill the pond up to the
  ceiling just before the horizon ends without a reason inside the horizon.
- **Safety:** `above_band` triggers at the ceiling instead of `target + band`. With `overshoot` = 1.0 it is
  unchanged.

## 3. Changes

| Where | Change |
|---|---|
| `const.py`, `config_flow.py` | option `overshoot` (1.0–2.0, step 0.1, default 1.0), en + nl translations |
| `core/planner.py` | `PlanRequest.overshoot`; `_penalty(temp, lo, hi, ceiling)` with the overshoot zone; terminal heat value capped at `target + band` |
| `core/safety.py` | `decide(…, ceiling)`: `above_band` at the ceiling |
| `coordinator.py` | passes `overshoot` to the request and the ceiling to the safety rules |
| `climate.py` | attribute `ceiling` on the thermostat |
| `docs/configuration.md`, `docs/how-it-works.md`, `docs/entities.md`, `docs/architecture.md` | option, behaviour, class and state diagrams |

The nightly surcharge tuning keeps replaying without overshoot: it only compares surcharges.

The penalty stays inside the planner (no new strategy class): it is one cost term of the dynamic
programme, like the band penalty it extends.

## 4. Tests

- Planner: with cheap quarters before expensive ones and `overshoot` 2.0, the plan goes above the band and
  stays at or below the ceiling; with `overshoot` 1.0 the plan is unchanged.
- Planner: with flat prices, no start penalty and `overshoot` 2.0, the plan does not go above the band.
- Planner: no filling above the band in the last quarters of the horizon.
- Safety: `above_band` at the ceiling, not at the band edge; hysteresis below the ceiling.
- Config flow: the option is offered and stored.

## 5. Out of scope

- The lower side of the band.
- Drawing the ceiling in the card (the band stays as it is).
