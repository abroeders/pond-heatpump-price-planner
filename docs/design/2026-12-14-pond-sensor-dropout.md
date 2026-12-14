# Safety when the water temperature sensor drops out

- Issue: #85
- Status: **draft**
- Date: 2026-12-14
- Follows: `2026-11-17-control-and-safety.md`

## 1. Problem

Without a fresh water temperature (sensor unavailable, or no report for `stale_after` = 6 h) the guard decides
`low` for as long as the problem lasts (`NO_POND_TEMPERATURE`, `core/safety.py`). The setpoint is the rounded
inlet temperature plus the offset of the mode. While the heat pump heats, the inlet temperature rises, and so
does the setpoint: a dead sensor battery can keep the pond heating up to the heat pump's own maximum. The
README promises that the safety rules keep the water in its band whatever happens.

## 2. Behaviour

Three layers, from soft to hard:

1. **Cap on the setpoint.** While the water temperature is missing, the setpoint is never above the upper
   edge of the band (`max(ceiling, target + band)`). The inlet temperature of a circulating pond follows the
   water, so the heat pump stops once the water reaches the top of the band, as the sensor-based rule would.
2. **Time limit.** After `blind_limit` (6 h) without a water temperature the decision becomes `off`
   (reason `no_pond_temperature_limit`). The 6 h come on top of the 6 h `stale_after` of a silent sensor; an
   `unavailable` sensor counts from the moment it became unavailable. Within the limit `low` is kept, so a short
   outage (a restart, a battery swap) does not cost a night of heating.
3. **Repair issue** `pond_sensor_missing` (warning, not fixable) when the fallback starts, deleted when a valid
   temperature is back. The text names the sensor and says what the heat pump does now.

When the sensor returns, the normal rules apply at once (hysteresis state is kept).

Out of scope: a second source for the water temperature (e.g. the outlet temperature); changing the rules while
the sensor works.

## 3. Design

- `SafetySettings.blind_limit = 6 * 3600.0`.
- `SafetyGuard.decide` gets `now`. The guard remembers since when the temperature is missing (`_blind_since`,
  set on the first call without a valid temperature, cleared on a valid one); the sensor's own age counts as a
  head start (`now - pond_age` if finite, else the first call). Past `blind_limit`: `Decision("off", NO_POND_TEMPERATURE_LIMIT)`.
- `Decision` gets `cap: float | None = None`: the highest water temperature the setpoint may be based on. The
  guard fills it with the upper edge in the fallback (layer 1), else `None`.
- `OffsetSetpoint` and the `SetpointStrategy` protocol are unchanged: `Controller.async_apply` clamps the base
  temperature, `min(inlet or pond, decision.cap)`, before it asks the strategy (Strategy stays, no edit of the
  strategy classes; the clamp lives in the controller, which already adapts decision to setpoint).
- `Controller.check_pond_sensor(missing: bool)` raises and clears the repair issue like `check_following` and
  `check_power`; the coordinator calls it every quarter and on every sensor change.
- Strings and translations (en, nl) for the issue and the new reason; `strings.json` `issues`.

## 4. Tests

- Pure: the guard goes `low` with a cap while blind, `off` after `blind_limit`, back to the plan when the
  temperature returns; `now - pond_age` head start; `unavailable` (infinite age) counts from the first call.
- Controller: the setpoint base is clamped to the cap; unchanged without a cap.
- HA: sensor `unavailable` → repair issue appears; the setpoint does not follow a rising inlet above the band;
  sensor back → issue gone.

## 5. Documentation

`docs/how-it-works.md` (safety rules), `docs/troubleshooting.md` (the repair issue), `docs/entities.md` (new
reason value), `docs/architecture.md` (class and state diagram of the guard), CHANGELOG.

## 6. Open points

- `blind_limit` fixed at 6 h, or an option? Proposal: fixed; no new option for a rare failure.
