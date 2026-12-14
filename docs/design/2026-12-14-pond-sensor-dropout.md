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

The heat pump keeps heating while the sensor is missing: a pond cools quickly in winter, so switching it off
is the bigger risk. Instead it is held at the target, with the inlet temperature as the thermostat:

1. **Cap on the setpoint.** While the water temperature is missing, the setpoint is based on at most the
   target temperature. The inlet temperature of a circulating pond follows the water, so the heat pump heats
   up to the target and then stops, and starts again when the water cools. The setpoint no longer follows a
   rising inlet temperature up to the heat pump's maximum. There is no price optimisation in this state.
2. **Repair issue** `pond_sensor_missing` (warning) as soon as the fallback starts, deleted when a valid
   temperature is back. The text names the sensor and says what the heat pump does now. The issue is fixable:
   its repair flow is a confirmation, *Turn control off*, which switches the *Control* switch off (the same
   path as the switch, so the heat pump goes back to its own thermostat) and clears the issue. The other
   two repair issues stay notifications.

The decision stays `low` (reason `no_pond_temperature`) however long the sensor is missing: there is no time
limit and no switch to `off`. When the sensor returns, the normal rules apply at once (hysteresis state is
kept).

Without a linked inlet sensor the setpoint is already based on the target in this state, so nothing changes.
If the water circulation stops, the inlet temperature no longer follows the water; the repair issue is then
the only protection. Out of scope: a second source for the water temperature (e.g. the outlet temperature);
changing the rules while the sensor works.

## 3. Design

- `Decision` gets `cap: float | None = None`: the highest water temperature the setpoint may be based on. The
  guard fills it with the target in the fallback, else `None`.
- `Controller.async_apply` clamps the base temperature, `min(inlet or pond, decision.cap)`, before it asks the
  strategy. `OffsetSetpoint` and the `SetpointStrategy` protocol are unchanged (the clamp lives in the
  controller, which already adapts decision to setpoint). `_async_reapply` (inlet changed) goes through the
  same path.
- `Controller.check_pond_sensor(missing: bool)` raises and clears the repair issue like `check_following` and
  `check_power`; the coordinator calls it every quarter.
- `repairs.py` (new platform file): `async_create_fix_flow` returns a `ConfirmRepairFlow` for this issue that
  turns control off through the coordinator; the issue is created with `is_fixable=True`.
- Strings and translations (en, nl) for the issue and the flow (`issues.pond_sensor_missing.fix_flow`).

## 4. Tests

- Pure: the guard goes `low` with the target as cap while blind (also with an `unavailable` sensor and with a
  sensor silent longer than `stale_after`), and back to the plan, without cap, when the temperature returns.
- Controller: the setpoint base is clamped to the cap; unchanged without a cap.
- HA: the repair flow turns the Control switch off and clears the issue.
- HA: sensor `unavailable` → repair issue appears; the setpoint does not follow a rising inlet above the band;
  sensor back → issue gone.

## 5. Documentation

- `docs/how-it-works.md`: the safety rule for a missing water temperature (target as cap, no time limit).
- `docs/troubleshooting.md`: the repair issue, what the heat pump does meanwhile, the *Turn control off* action.
- `docs/entities.md`: the repair issue next to the existing ones, if they are listed there.
- `docs/architecture.md`: class diagram (`Decision.cap`, `repairs.py`), sequence of the control step and of the
  repair flow; the design-principles table if a pattern is added.
- README safety line if it needs the caveat, CHANGELOG, and this design set to approved.
