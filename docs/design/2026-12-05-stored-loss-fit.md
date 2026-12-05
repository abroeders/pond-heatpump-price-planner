# Stored loss fit for the pond-method COP

- Issue: #63
- Status: **approved**
- Date: 2026-12-05
- Follows: `2026-11-17-cop-calculation.md`

## 1. Purpose

The pond-method COP needs a heat-loss fit (`fit_loss`) from at least 48 usable off-hours in the last 21 days.
During long frost periods the heat pump hardly stops, the fit fails and `cop_pond` becomes `unknown` without
an explanation. This design keeps the last accepted fit and uses it when no fresh fit is possible, and adds
attributes that explain where the fit comes from or why there is none.

## 2. Core (`core/cop.py`, no Home Assistant imports)

- `LossFit` gets two fields: `fitted_at` (epoch seconds) and `capacity` (kWh/K used for the fit), plus
  `to_dict()` / `from_dict()` for storage. `from_dict` returns `None` for missing or malformed data.
- `loss_hours(hours, now, days=21) -> int` counts the usable off-hours in the window. `fit_loss` uses the same
  row selection (shared private helper), so the count shown always matches what the fit sees.
- `fit_loss(...)` keeps its signature and criteria; it fills `fitted_at = now` and `capacity`.
- New `LossSelection` (dataclass): `fit: LossFit | None`, `source: "fresh" | "stored" | "none"`,
  `hours: int`, `hours_needed: int`.
- New `select_loss(fresh, stored, capacity, hours, hours_needed) -> LossSelection`:
  1. `fresh` is not `None` → `fresh`, source `fresh`.
  2. else `stored` is not `None` → the stored fit, source `stored`. When the pond volume was changed since,
     `a` and `b` are rescaled by `capacity / stored.capacity` (the fit is linear in the capacity, see
     `y = −capacity · slope`).
  3. else → no fit, source `none`.

## 3. Persistence (`storage.py`)

- `PlannerStore` keeps the last accepted fit in `extra["loss_fit"]` (dict from `LossFit.to_dict()`), via
  `set_loss_fit(fit)` and `loss_fit` property (parsed with `LossFit.from_dict`). No storage-version change:
  older stores simply have no entry.

## 4. Coordinator (`_update_cop`)

```
fresh = fit_loss(hours, capacity, now) if capacity else None
if fresh: store.set_loss_fit(fresh)
sel = select_loss(fresh, store.loss_fit, capacity, loss_hours(hours, now), LOSS_MIN_HOURS)
cop_pond(hours, sel.fit, ...)            # both the COP window and the efficiency window
data.loss, data.loss_selection = sel.fit, sel
```

`data.loss` is the effective fit, so `loss_a_w` / `loss_b_w_per_k` on `cop_pond` and `heat_loss` show the
stored values as well when the source is `stored`.

## 5. Attributes on `cop_pond` / `cop_pool`

| Attribute           | Value                                                                  |
|---------------------|------------------------------------------------------------------------|
| `loss_source`       | `fresh`, `stored` or `none`                                            |
| `loss_fitted_at`    | ISO time of the fit in use; `null` with source `none`                  |
| `loss_hours`        | usable off-hours in the 21-day window now                              |
| `loss_hours_needed` | 48                                                                     |

Existing attributes stay. With source `none` the state stays `unknown` and `loss_hours` vs
`loss_hours_needed` explains why.

## 6. Tests

- `tests/test_cop.py`: `select_loss` (fresh wins, stored fallback, none, rescale on capacity change),
  `loss_hours` matches the rows of `fit_loss`, `LossFit` round trip and malformed input.
- `tests_ha/`: an accepted fit lands in the store and is used after a reload; sensor attributes for the
  three sources.

## 7. Documentation

`docs/entities.md` (new attributes), `docs/cop.md` (fallback), `2026-11-17-cop-calculation.md` (reference
to this design),
`docs/architecture.md`: class diagram (`LossFit`, `LossSelection`, `PlannerStore`) and the COP sequence
diagram (fit → store → select).

## 8. Out of scope

See issue #63: no fallback on `k_open`, no change to the off-hour criterion or the 48-hour minimum, no change
to the cooling fit of the thermal model.
