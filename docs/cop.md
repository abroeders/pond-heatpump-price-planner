# COP, heat loss and thermal power

The integration shows how efficiently the heat pump heats the pond or pool. Two independent methods calculate the
COP (coefficient of performance: heat delivered ÷ electricity used). You choose which one the COP sensor
shows: method 1, method 2, or the average of both. Both methods are always available as attributes.

## Why only over long windows

The heat pump reports its water temperatures in steps of 0.5 °C, and Home Assistant often records them as
whole degrees. The difference between water in and water out is only about 1–2 K. A single step therefore
changes the heat by tens of percent, and a COP per moment or per day jumps between roughly 1.5 and 9.

Over a week or more the steps average out. The COP is therefore always calculated over a rolling window of
at least 7 days (default 14), never per moment or per day.

## Symbols

| Symbol | Meaning | Unit |
|---|---|---|
| $\dot V$ | water flow through the heat pump (setting) | m³/h |
| $V$ | pond or pool volume (setting) | m³ |
| $c_w$ | volumetric heat capacity of water: 1.163 | kWh/(m³·K) |
| $C = V \cdot c_w$ | thermal capacity of the water | kWh/K |
| $T_{in}, T_{out}$ | water temperature into / out of the heat pump | °C |
| $T_p, T_o$ | water temperature / outdoor temperature | °C |
| $P$ | electrical power of the heat pump | kW |
| $E$ | electrical energy (energy counter) | kWh |
| $Q$ | heat delivered to the water | kWh |

## Method 1: flow (live)

The heat in the water that flows through the heat pump:

$$
\dot Q(t) = \dot V \cdot c_w \cdot \big(T_{out}(t) - T_{in}(t)\big) \qquad [\text{kW}]
$$

Heat and electricity are only counted while the heat pump is running and has settled:

$$
\text{counted}(t) \iff P(t) > P_{run} \;\wedge\; t - t_{start} \ge t_{settle}
$$

The defaults are $P_{run}$ = 100 W and $t_{settle}$ = 20 min. Right after a start the water temperatures
are not stable yet.

$$
Q_1 = \int_{\text{counted}} \dot Q(t)\,dt \qquad
E_1 = \int_{\text{counted}} dE \qquad
\mathrm{COP}_1 = \frac{Q_1}{E_1}
$$

The temperatures and the power are step functions: each value holds until the next update. The energy
counter only changes now and then. An increase $\Delta E$ between two counter updates is split over that
time in proportion to the counted share:

$$
E_1 \mathrel{+}= \Delta E \cdot \frac{t_{\text{counted}}}{t_{\text{total}}}
$$

A counter reset is skipped. Without an energy sensor, $E = \int P\,dt$ is used.

The integration stores the heat per unit of flow, $Q_1 / \dot V$, per hour. A changed flow setting
therefore applies to the whole window at once.

### Calibrating whole-degree sensors

Whole-degree water sensors can be biased in a way that never averages out. On the W'eau heat pump the
inlet stayed at 14 °C for days while the pond was 14.6 °C, and with the heat pump off the outlet read 0.28 K
below the pond. With a difference of about 0.85 K this turned a COP of about 4.5 into 6.0. Two options help:

- **`cop_inlet` = pond or pool temperature sensor**: the water sensor (resolution about 0.06 K) replaces the
  inlet. The water reaches the heat pump at the temperature of the pond or pool.
- **Outlet correction** $c$: while the heat pump has been off for at least 30 minutes and water flows, the
  outlet should read the water temperature. The integration averages the difference over the last 21 days:

$$
c = \frac{\int_{\text{off, flowing}} \big(T_{pond} - T_{out}\big)\,dt}{\int_{\text{off, flowing}} dt}
\qquad
\dot Q(t) = \dot V \cdot c_w \cdot \big(T_{out}(t) + c - T_{in}(t)\big)
$$

  A value in `cop_outlet_correction` replaces the learned one. With the optional `circulation` link,
  moments without flow are left out.

The integration stores the sums of $T_{out}$, $T_{in}$ and $T_{pond}$ per hour, so a changed inlet or
correction applies to the whole window at once. Hours stored by versions before 2026.11.3 only work with the
heat pump inlet. The attributes of `cop_flow` show the inlet, the correction and its source, and the
calibration hours; `calibrating` is true while a learned correction rests on fewer than 6 hours. A planner
that keeps the heat pump on low most of the time leaves few off hours, so the first hours can take days.

**Sensitivity.** $\mathrm{COP}_1$ is proportional to $\dot V$. At 3 m³/h a change of 0.25 m³/h moves
the COP by about 8 %. The flow is rarely measured, so method 2 serves as a check.

## Method 2: the water itself (check, no flow needed)

The water is a large heat store. For a pool the sensor and the key are called the pool method. The heat delivered follows from how fast it warms up, plus the heat it
loses at the same time.

### Heat loss

The loss is fitted on hours with the heat pump off for the whole slope window (the circulation pumps keep
running), over the last 21 days:

$$
-C \cdot \frac{dT_p}{dt} = a + b \cdot (T_p - T_o)
$$

- $a$ (kW) is the constant part: evaporation, ground, pumps;
- $b$ (kW/K) is the part that grows with the difference to the outdoor air.

The fit needs at least 48 such off-hours. In a long frost period the heat pump hardly stops and the fit fails.
The last accepted fit is therefore stored and used until a new one succeeds; after a change of the volume it
is rescaled to the new capacity. The attributes of the pond-method COP sensor show where the fit comes from:
`loss_source` is `fresh` (fitted now), `stored` (an earlier fit, from `loss_fitted_at`) or `none` (never fitted;
the COP stays unknown). `loss_hours` and `loss_hours_needed` show how many usable off-hours the window holds
and how many a new fit needs.

### Heat per hour

For an hour with the heat pump on:

$$
Q_h = C \cdot \frac{dT_p}{dt} + a + b \cdot (T_p - T_o) \qquad [\text{kWh in one hour}]
$$

$$
\mathrm{COP}_2 = \frac{\sum_h Q_h}{\sum_h E_h}
$$

### Slope and averaging window

The water temperature changes slowly and is measured with limited resolution. The slope of hour $h$ is
therefore taken over four hours, from the middle of hour $h-2$ to the middle of hour $h+2$:

$$
\frac{dT_p}{dt}\Big|_h = \frac{\bar T_p(h+2) - \bar T_p(h-2)}{4\ \text{h}}
$$

Here $\bar T_p$ is the hourly mean. Electricity and temperature difference are averaged over exactly the
same interval, with weights ⅛, ¼, ¼, ¼, ⅛ for hours $h-2 \dots h+2$:

$$
E_h = \sum_{d=-2}^{2} w_d \, \bar P(h+d) \cdot 1\,\text{h}, \qquad
(T_p - T_o)_h = \sum_{d=-2}^{2} w_d \, \big(\bar T_p - \bar T_o\big)(h+d)
$$

Using only the middle hour would make the result about 30 % too low. Start-up losses are included,
because hours that are partly on count with their full electricity.

## Average of both

$$
\mathrm{COP}_{avg} = \tfrac12 \left(\mathrm{COP}_1 + \mathrm{COP}_2\right)
$$

- The same holds for each breakdown (temperature lift ΔT, power level).
- Where one method has no value, the other one is used.

## Breakdowns

| Breakdown | Groups |
|---|---|
| Temperature lift ΔT | < 5 K, 5–10 K, 10–15 K, ≥ 15 K; ΔT is the water temperature minus the outdoor temperature (pond sensor, else the heat pump inlet; outdoor from the heat pump's air inlet sensor if configured, else the outdoor sensor) |
| Power level | low (< 650 W), high (≥ 650 W), the thresholds of the thermal model |

A group with fewer than 24 hours shows no value. Each group shows its number of hours.

## Temperature lift and COP

A heat pump moves heat from the outdoor air into the water. The larger the temperature difference it has to
bridge, the lower its COP: the ideal (Carnot) COP is $T_{water} / (T_{water} - T_{out})$ in kelvin.

**ΔT** is the water temperature minus the outdoor temperature: how far the heat pump has to lift the heat.
The smaller ΔT, the higher the COP. It is negative when the air is warmer than the water. It is not the
outdoor temperature alone that decides the COP: a pond at 22 °C in summer and one at 12 °C in winter have a
different ΔT at the same outdoor temperature, and so a different COP. That is why the COP is broken down by ΔT,
and why the planner corrects the heating rate with $f(\Delta T)$: with similar prices it prefers the quarters
in which the water is colder relative to the air.

Hours with a large ΔT are more often run in high or boost, whose COP is lower because of the mode and not the
lift. A COP per ΔT bin over all modes would mix both effects. So the COP is kept per **cell**: ΔT bin
(< 5, 5–10, 10–15, ≥ 15 K) × power level, with its hours and the hour-weighted mean $\overline{\Delta T}_b$
of the cell. One common slope is then fitted with a level of its own per power level, weighted by the hours
of the cell:

$$
\ln \text{COP}_{m,b} = a_m - \beta \cdot (\overline{\Delta T}_b - \Delta T_{ref})
$$

| Item | Value |
|---|---|
| Reference lift $\Delta T_{ref}$ | 5 K; the learned gains are the gains at this lift |
| Window | 42 days (the full retention), longer than the COP window because the slope needs a spread in ΔT |
| Cell | counts from 12 hours |
| Fit | needs one power level with cells in two bins whose means are at least 3 K apart, and at least 48 hours in those cells; otherwise there is no fit and $f = 1$ |
| Slope $\beta$ | limited to 0–4 %/K; a COP that rises with the lift is not used. $\beta \ge 0$ means "COP falls with the lift"; the card and `lift_slope` show it signed (e.g. −2.1 %/K) |
| Range | the measured cell means, widened by 2 K on both sides; outside it $f$ stays flat |
| Factor | $f(\Delta T) = 1 - \beta \cdot (\Delta T - \Delta T_{ref})$, limited to 0.6–1.4 |

The data comes from the configured COP method. With *flow* or *pond* the fit of that method is used. With
*average* the slopes of both fits are averaged, weighted by their hours, over the union of their ranges.
The fit is repeated after every COP update and is not stored. For hours stored before ΔT was recorded, ΔT is
taken from the stored water and outdoor temperatures, so the history is used straight away.

### Reading the table on the card

The model section of the [card](card.md) shows the COP as a cross table: a row per power level that has
hours (boost rows only with presets), a column per ΔT bin (always the four), and totals per row and column.

| Cell | Meaning |
|---|---|
| COP in normal type | the cell has at least 12 hours: it counts for the fit |
| COP dimmed | 0–12 hours: the ratio is measured but too uncertain for the fit |
| – | no hours |

Hover over a cell (a tap on a touch screen) for its hours and mean ΔT. Below the table the card shows the
current ΔT ("now 6.3 K") and, in the model rows, the fitted efficiency, for example "Efficiency: −2.1 %/K ΔT":
per kelvin more lift the COP is 2.1 % lower. Expect the COP to fall from left to right in every row; the
columns fill up as the seasons change.

## Heat loss coefficient (W/K)

How much heat the water loses per kelvin of difference with the outdoor air. It comes from the thermal model
that the planner uses: $k$ is the cooling coefficient in 1/h, learned every night, with a separate value
when the insulation cover is on.

$$
U = k \cdot C \cdot 1000 \qquad [\text{W/K}]
$$

The attributes show the loss fit of method 2: $b \cdot 1000$ W/K and $a \cdot 1000$ W. The two describe the
same loss but split it differently into a constant and a temperature-dependent part. Over the usual
temperature range they give a similar total.

## Thermal power (W)

The heat the heat pump delivers to the water now, from the thermal model:

$$
\dot Q_m = g_m \cdot P_m \cdot C \cdot 1000 \qquad [\text{W}]
$$

- $g_m$ is the learned heating gain of the current mode (K/h per kW);
- $P_m$ is its mean power;
- off gives 0.

The flow-based value is only shown as the mean over the counted running time in the window (attribute):

$$
\overline{\dot Q}_1 = \frac{Q_1}{t_{\text{counted}}}
$$

A flow-based value per moment would jump in steps of $\dot V \cdot c_w \cdot 1\,\text{K}$, about 3.5 kW at
3 m³/h.

## Model check

The planner relies on the heating gains $g_{low}$ and $g_{high}$ of the thermal model. Their ratio is the
model's view of how much more efficient low power is. It is compared with what the COP methods measure:

$$
r_{model} = \frac{g_{low}}{g_{high}}, \qquad r_{method} = \frac{\mathrm{COP}_{low}}{\mathrm{COP}_{high}}
$$

If $r_{model}$ differs by more than 25 % from every method, the diagnostic attribute `model_check` says so.

## Reference values

Reference pond: 21 m³, 10-10 to 16-11-2026, flow set to 3.0 m³/h.

| | COP | low | high | < 5 °C | 5–10 °C | 10–15 °C |
|---|---|---|---|---|---|---|
| Method 1 (flow) | 5.3 | 7.0 | 4.6 | 4.9 | 5.4 | 5.7 |
| Method 2 (pond) | 5.5 | 6.9 | 5.0 | | | |

Heat loss: model ≈ 295 W/K; loss fit $a$ ≈ 630 W, $b$ ≈ 220 W/K. Thermal power: ≈ 2.8 kW in low mode,
≈ 4.7 kW in high mode.
