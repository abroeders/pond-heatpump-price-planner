# How it works

The planner predicts the temperature of the pond or pool with a model it learns itself. It chooses for every
quarter hour of the next 24–36 hours whether the heat pump is off, runs at low power or at high power, so that
the water stays in its band at the lowest cost. Every quarter it plans again with fresh measurements and executes only
the first quarter. Safety rules check every decision before it reaches the heat pump.

## 1. In short

- **Low power is cheaper per unit of heat.** On the reference pond low power (≈ 400 W) delivers about
  1.45× as much heat per kWh as high power (≈ 900 W). The planner therefore prefers long runs at low power.
- **The water is a heat store.** The reference pond of 21 m³ needs 24 kWh of heat per degree and cools by only
  about 0.07–0.1 K per hour in November. Skipping a few expensive hours costs a few tenths of a degree, which the
  planner makes up in cheaper quarters.
- **Expensive quarters are avoided when that pays off.** Sometimes running through an expensive quarter is
  the cheapest option, for example when the alternative is preheating at high power, which is less
  efficient. The planner optimises on real cost.
- **It learns your pond or pool.** Every night it updates how fast the water warms and cools. An insulation cover in
  winter shows up within a week, even without telling it.
- **Boost for cold weather.** With an efficient and a capacity preset configured, two more modes run the
  heat pump on its capacity preset: boost (high power) and boost low (low power). The planner uses boost
  when high cannot keep the water in its band and boost low when learning shows it is the cheapest per
  kelvin; the integration switches the preset itself
  ([configuration](configuration.md#boost-capacity-preset)).

## 2. The thermal model

Per quarter hour ($\Delta t$ = 0.25 h), with mode $m \in \{\text{off}, \text{low}, \text{high}, \text{boost}, \text{boost\_low}\}$:

$$
T_{t+1} = T_t + \Delta t \cdot \Big( g_m \cdot f(T_t - T_{out,t}) \cdot s \cdot P_m \;-\; k \cdot (T_t - T_{out,t}) \;+\; c \Big)
$$

| Symbol | Meaning | Reference pond |
|---|---|---|
| $P_m$ | mean electrical power in mode $m$ (kW) | low 0.38, high 0.92 |
| $g_m$ | heating gain (K/h per kW) at the reference lift $\Delta T_{ref}$ = 5 K | low 0.30, high 0.21 |
| $f$ | lift factor on the heating rate, 1 at $\Delta T_{ref}$ (see below) | 1 |
| $s$ | start factor: 0.75 in the first quarter after off, else 1 | 0.75 |
| $k$ | cooling coefficient (1/h); one value with and one without the insulation cover | 0.012 |
| $c$ | constant offset (K/h): pumps, evaporation, ground | −0.0115 |
| $T_{out}$ | outdoor temperature (weather forecast over the horizon) | |

Until the integration has its own data, these reference values are the defaults. They are the same for a pond
and a pool: the water type only changes names and icons.

**Lift factor.** The heating rate depends on ΔT, the water temperature minus the outdoor temperature: a heat
pump delivers less heat per kWh the further it has to lift the heat. The factor
$f(\Delta T) = 1 - \beta \cdot (\Delta T - \Delta T_{ref})$ is linear, flat outside the measured ΔT range, and
limited to 0.6–1.4, with $\Delta T = T - T_{out}$ at the water temperature $T$ of that moment. The slope
$\beta$ comes from the COP per ΔT (see [COP](cop.md#temperature-lift-and-cop)). Because the water warms during
a run, the planner uses a rate per quarter and per water temperature. Without enough COP data, $f = 1$ and
the model is the same as without the factor.

## 3. Learning

The integration stores one sample per quarter hour for 42 days: water temperature, outdoor temperature,
mean heat pump power, cover state and price. On first start it fills this from the recorder.

The fits use hourly aggregates. The water temperature changes slowly and is measured with limited
resolution, so the slope of hour $h$ is taken over four hours:

$$
\frac{dT}{dt}\Big|_h = \frac{\bar T(h+2) - \bar T(h-2)}{4\ \text{h}}
$$

Power and temperature difference are averaged over the same interval (weights ⅛, ¼, ¼, ¼, ⅛). Using only
the middle hour would underestimate the gains by about 30 %.

**Every night at 03:30:**

| Fit | Window | What | How |
|---|---|---|---|
| Slow fit | 28 days | $g_{low}$, $g_{high}$, $g_{boost}$, $g_{boost\_low}$, $c$, mode powers | least squares; results outside sanity bounds are rejected; new values move 30 % towards the fit; a mode with fewer than 20 hours keeps its value ($g_{boost}$: 0.9 × $g_{high}$ and $g_{boost\_low}$: 0.9 × $g_{low}$ until learned) |
| Cooling fit | 7 days, night hours 19–07 | $k$ for the current cover state | weighted least squares, half-life 3 days, gains fixed |

On the reference data the cooling estimate varies by about 15 % from day to day. A cover that lowers the
cooling by 30–50 % is therefore clear within 3–5 days. The *Insulation cover* switch makes the switch-over
immediate.

**Cooling by ΔT.** The pond cools by $24 \cdot (k \cdot \Delta T - \text{offset})$ K/day, so what an insulation
cover saves depends on ΔT. The card shows the modelled cooling per ΔT class (`<5`, `5-10`, `10-15`, `>=15` K, the
same classes as the COP table) with and without the cover, and the saving. Nothing extra is learned: the table
evaluates the learned $k$ values per class. The sensor attribute is `cooling_by_lift`.

The slow fit divides out the lift factor: its regressor is the power times $f(\Delta T)$, so the learned
gains are the gains at $\Delta T_{ref}$ = 5 K and the correction is not counted twice. Gains learned before
the factor existed move to the 5 K value over a few nights.

## 4. Planning

### Inputs per quarter

- **Prices:** known prices, then the price forecast, converted to the effective price per kWh.
- **Outdoor temperature:** the hourly forecast, corrected towards the outdoor sensor. The correction fades
  out over 6 h.
- **Solar surplus (optional):** the current quarter from the surplus sensor, later quarters from the solar
  forecast. The household base load (option `base_load`) is subtracted from the measured PV power (sensor
  type `pv_power` only) and from every forecast quarter. The forecast is scaled to the measurement: the
  ratio compares the forecast for the current quarter with the measured surplus plus the base load, so the
  base load is added back to the measured surplus. The scaling fades out over 2 h.

### Cost per quarter

For mode $m$ with power $P_m$, solar surplus $S$, purchase price $p$ and feed-in value $f$:

$$
\text{cost}_m = \Delta t \cdot \big( \min(P_m, S) \cdot f + (P_m - \min(P_m, S)) \cdot p \big)
$$

### Optimisation

The planner minimises, over all mode sequences $m_0 \dots m_{N-1}$:

$$
\sum_t \Big( \text{cost}_{m_t,t} + \text{start penalty} \cdot [\text{start at } t] + w_1 d_t + w_2 d_t^2 + w_3 o_t \Big)
\;-\; (\min(T_N, T_{target} + \text{band}) - T_{target}) \cdot v
$$

- **Band penalty:** $d_t$ is how far the predicted temperature is outside the inner band
  $[T_{target} - \text{band} + \text{margin},\; T_{ceiling} - \text{margin}]$, with steep
  weights ($w_1$ = 5 €/K, $w_2$ = 500 €/K²). The band is a soft limit, so there is always a plan.
- **Room above the band:** the ceiling is $T_{ceiling} = T_{target} + \text{overshoot} \cdot \text{band}$
  (option `overshoot`, 1–2; 1 = the top of the band). Between the top of the band and the ceiling minus
  the margin only a small penalty applies: $o_t$ is how far the temperature is above the band, with
  $w_3$ = 0.01 €/K. The plan goes there only when it pays off: heat bought in cheap quarters before
  expensive ones, or a start saved by one longer run. Warmer water also loses more heat, which the model
  already includes.
- **Heat value:** $v$ is the value of heat left in the water at the end (mean price × low power ÷ low heating
  rate), counted only up to the top of the band. It stops the plan from emptying the heat store just before the
  horizon, without filling it up to the ceiling there.

The minimum is found with dynamic programming over a temperature grid (0.02 K) and the previous mode,
backwards from the horizon. The plan is then read forwards from the measured water temperature. A 36-hour
plan takes 25–45 ms.

### Expensive-quarter surcharge

A planning-only surcharge on the most expensive 25 % of the quarters of each day. It makes the planner avoid
them more strongly. Every night the integration replays the last 14 days for 0, 0.15, 0.30, 0.50 and 1.00
€/kWh:
- planning every hour with only the prices known at that time;
- choosing the surcharge with the lowest real cost;
- with near-equal cost the smallest one wins;
- candidates that let the water leave the band are rejected.

On the reference pond this was 0 every time.

## 5. Safety and control

Before the plan reaches the heat pump, these rules apply in order:

| Situation | Mode |
|---|---|
| no water temperature for 30 min | low |
| more than 0.3 K below the band | boost when configured, otherwise high (low if high is not allowed) |
| below the band | at least low; boost low from the plan is kept (the rules never choose it themselves) |
| above the ceiling (target + overshoot × band; the top of the band by default) | off |
| no plan | simple thermostat |
| otherwise | the plan |

The limits release with 0.05 K hysteresis.

**Setpoint.** The mode becomes a setpoint relative to the heat pump's own water inlet temperature:

$$
\text{setpoint} = \text{round}(T_{inlet}) + \text{offset}_m
$$

The defaults are off −2 K, low 0 K, high +1 K, boost +1 K, boost low 0 K. The setpoint is only sent when it changes, and
again when the inlet temperature changes. With presets configured, the preset of the mode is sent first, also
only when it changes.

**Checks.**
- If the heat pump does not follow within 30 minutes, the mode sensor shows `mismatch`. After two hours a
  repair issue appears.
- If the heat pump's own HVAC mode is off, the planner leaves it off.
- **Without a water temperature** (the sensor is unavailable, or has not reported for 6 hours) the planner
  keeps the heat pump on low power, but never lets the setpoint follow a reading above the target. The heat
  pump then heats up to the target and stops, with the inlet temperature as its thermostat, instead of heating
  on to its own maximum. A stopped heat pump gets no start offset while the inlet is at or above the target, so it
  stays off until the water has cooled below the target. There is no planning on price in this state, and there is no time limit: a pond
  cools quickly in winter, so switching off would be the bigger risk. A repair issue (a notification) tells
  you which sensor is missing; it disappears when the temperature is back, and the normal rules apply again at
  once. If the water circulation stops, the inlet temperature no longer follows the water: fix the sensor soon.

## 6. What it does not do

- It does not turn your other automations off.
- It does not change the heat pump's HVAC mode: if it is off, it stays off; the planner switches modes through the setpoint. The presets are the exception: with
  an efficient and a capacity preset configured, it switches between them, and it leaves the heat pump on the efficient
  preset when control is turned off.
- It does not coordinate with a home battery: the effective price is taken as given.
