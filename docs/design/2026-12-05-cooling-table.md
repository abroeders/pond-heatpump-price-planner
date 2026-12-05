# Cooling by ΔT table on the card

- Issue: #79
- Status: **approved**
- Date: 2026-12-05
- Follows: `2026-11-30-capacity-low.md` (cooling with and without cover), `2026-12-05-cop-table.md` (ΔT bins)

## 1. Purpose

Cooling of the pond follows Newton's law: `24 × (k × ΔT − offset)` K/day, with `ΔT = water − outdoor`. The card
shows one figure at the current ΔT, so a reader cannot tell what the cover saves at another ΔT. This design
shows the modelled cooling per ΔT class, with and without the cover, next to the COP table.

No new learning: the table is the learned line `k`, `k_cover` and `offset` evaluated per class.

## 2. Data

`cooling_coefficient` gets one attribute `cooling_by_lift`, keyed by the bin names of `core/cop.py` (`LIFT_BINS`):

```json
{"<5": {"lift": 2.5, "open": 0.1, "cover": -0.2, "saving": null}, "5-10": {...}, "10-15": {...}, ">=15": {...}}
```

- `lift` is the representative ΔT of the class (mid point; 17.5 K for `>=15`). `open` and `cover` are K/day at
  that ΔT; a negative value means the pond gains heat (offset: sun, ground).
- `saving` is `1 − cover / open`, `None` when `open <= 0`.
- The cover value uses `k_cover_used` (learned, or the estimate); `k_cover_learned` already says which.
- Pure function `cooling_by_lift(params)` next to `cooling_summary` in `core/model.py`; the sensor rounds it.
  The attribute is always present, independent of the current temperatures.

## 3. Card

Collapsible model section, below the cooling rows, same look as the COP table:

```
Cooling by ΔT        <5 K   5-10 K   10-15 K   >=15 K
Without cover        0.1    1.2      2.4       3.6    K/day
With cover [est.]   -0.2    0.7      1.4       2.1
Saved                –      42 %     42 %      42 %
```

- Column of the current ΔT in bold (`lift_now` of the COP sensor); a short ΔT explanation reuses the COP text.
- The row "With cover" gets the "estimate" marker while the cover value has not been learned.
- Hidden when the attribute is missing (older backend). The existing one-line figures stay.
- Translations en + nl.

## 4. Design

Pure function in `core/` (no HA imports); sensor adapter rounds; view model + `sections.ts` render. No new
classes, so no change to the pattern table. Update `docs/architecture.md` (class diagram of the model summary),
`docs/entities.md`, `docs/card.md`.

## 5. Tests

- `tests/test_model.py`: values per class, negative at low ΔT, `saving` None when `open <= 0`, learned vs estimate cover.
- `tests/test_sensor` (existing attribute test): rounding.
- Card: view model with and without the attribute, current column, estimate marker.

## 6. Out of scope

Measured cooling per class; changes to the planner or learning.
