# Configuration reference

Every link (chosen when adding the integration, changed with *Reconfigure*) and every option (*Configure*),
with its default and what happens when you leave it out or change it. Settings that you change daily are
entities; see [Entities](entities.md).

## Links

| Key | Name in the UI | Required | Effect when left out |
|---|---|---|---|
| `water_type` | Water type (*Pond* or *Swimming pool*) | yes | – (chosen in the first setup step, see [Water type](#water-type)) |
| `pond_temperature` | Pond temperature / Pool temperature | yes | – (the key is the same for both water types) |
| `heat_pump` | Heat pump | yes | – (one planner per heat pump) |
| `power` | Heat pump power | yes | – |
| `inlet_temperature` | Water inlet temperature | no | setpoints are based on the rounded water temperature |
| `outdoor_temperature` | Outdoor temperature | yes | – |
| `price` | Price sensor | no | no prices: the plan minimises energy (`price_status`: `no_prices`) |
| `price_forecast` | Price forecast sensor | no | the horizon ends at the last known price |
| `weather` | Weather | no | the current outdoor temperature is used for the whole horizon |
| `surplus` | Solar surplus sensor | no | no solar: every quarter at the purchase price |
| `surplus_type` | Type of this sensor | with `surplus` | see below |
| `solar_forecast` | Solar forecast sensor | no | the surplus only counts for the current quarter |
| `outlet_temperature` | Water outlet temperature | no | no flow COP |
| `energy` | Heat pump energy | no | electricity for the COP from the power sensor |
| `air_inlet_temperature` | Air inlet temperature | no | the outdoor sensor is used for the COP per temperature lift ΔT (water minus outdoor temperature) |
| `circulation` | Circulation through the heat pump (binary sensor) | no | water is assumed to always flow when the outlet sensor is calibrated |

The first setup step asks for the name and the water type; the second step is called *Pond and heat pump* or
*Swimming pool and heat pump*, after the water type, and has the same fields.

### Price sensor formats

A price sensor is accepted when its attributes contain one of these lists:

| Attribute | Entry keys | Typical source |
|---|---|---|
| `raw_today`, `raw_tomorrow` | `start`, `end`, `value` | EPEX Spot, Nord Pool |
| `today`, `tomorrow` | `time` or `startsAt`, `total` / `price` / `energy` | Tibber-style sensors |
| `today_raw`, `tomorrow_raw` | `time`, `price` | Tibber Grid Reward style |
| `prices`, `data`, `forecast` | `start` / `time` / `startsAt`, `value` / `price` / `total` | other sensors, price forecasts |
| `today`, `tomorrow` as plain lists | 24 hourly or 96 quarter-hour numbers from local midnight | simple sensors |

Hourly prices are used for all four quarters of the hour.

With a fixed day/night tariff instead of a dynamic one, a template sensor can publish this list: see
[Price sensor for a day/night tariff](fixed-tariff.md).

### Solar surplus sensor types

| `surplus_type` | The sensor shows | Surplus used by the planner |
|---|---|---|
| `pv_power` | PV production (W) | PV − `base_load` |
| `grid_export` | power exported to the grid (W) | export + heat pump power now |
| `grid_net` | net grid power (W), export negative | −net + heat pump power now |

A solar forecast sensor is read from a `forecast` list with `w` (W) per entry, or from `raw_today` /
`raw_tomorrow` in kWh per hour.

## Options

*Settings → Devices & services → Pond/Pool Heat Pump Price Planner → Configure.* The dialog starts with the
water type (see [Water type](#water-type)), then follows the planner settings:

![The first options of the planner](images/ha-options.png)

| Key | Default | Range | Meaning | Effect of changing it |
|---|---|---|---|---|
| [`price_multiplier`](#price-and-feed-in) | 1 | 0–10 | effective price = price × multiplier + addition | must give your real price per kWh; wrong values make high power look cheaper or dearer than it is |
| [`price_addition`](#price-and-feed-in) | 0 | −2–2 €/kWh | see above | as above |
| [`forecast_multiplier`](#price-and-feed-in) | 1 | 0–10 | the same for the price forecast sensor | – |
| [`forecast_addition`](#price-and-feed-in) | 0 | −2–2 €/kWh | the same for the price forecast sensor | – |
| [`feed_in_multiplier`](#price-and-feed-in) | 1 | 0–10 | value of own solar power = price × multiplier + addition | applied to the raw price, not to the effective price; should give what you receive per exported kWh |
| [`feed_in_addition`](#price-and-feed-in) | 0 | −2–2 €/kWh | see above | – |
| [`base_load`](#solar-surplus) | 300 W | 0–5000 W | household use that solar covers first | higher: less surplus for the heat pump |
| [`start_penalty`](#planner-tuning) | 0.05 € | 0–1 € | cost the planner adds per start | higher: longer runs, fewer starts, slightly higher cost |
| [`margin`](#planner-tuning) | 0.07 K | 0–0.2 K | the plan stays this far inside the band | higher: fewer safety interventions, a little less room to shift |
| [`overshoot`](#planner-tuning) | 1 | 1–2 (× band) | the plan may store heat above the band, up to the ceiling target + overshoot × band | higher: more heat bought in cheap quarters before expensive ones, slightly warmer water and a little more heat loss; 1 = never above the band |
| [`allow_high`](#planner-tuning) | on | on/off | the planner may use high power | off: never high, except as low when the water is far below the band |
| [`surcharge_auto`](#planner-tuning) | on | on/off | choose the expensive-quarter surcharge every night | off: use `surcharge` |
| [`surcharge`](#planner-tuning) | 0 €/kWh | 0–2 €/kWh | planning-only surcharge on the most expensive 25 % of quarters | higher: avoids expensive quarters more, at a possibly higher real cost |
| [`horizon`](#planner-tuning) | 36 h | 6–48 h | how far ahead the planner looks | limited by the available prices |
| `offset_off` | −2 K | −5–5 K | setpoint offset from the inlet temperature for off | must switch the compressor off |
| `offset_low` | 0 K | −5–5 K | offset for low | must give the lowest stable power |
| `offset_high` | +1 K | −5–5 K | offset for high | must give full power |
| `offset_boost` | +1 K | −5–5 K | offset for boost (on the capacity preset) | only used with both presets set; see [Boost](#boost-capacity-preset) |
| `offset_boost_low` | 0 K | −5–5 K | offset for boost low (low power on the capacity preset) | only used with both presets set; see [Boost](#boost-capacity-preset) |
| `offset_start` | +2 K | −5–5 K | offset for the heating modes while the heat pump is not running (power below `low_w`) | must start a stopped heat pump; once it runs, the mode's offset is sent at once |
| `low_w` | 150 W | 0–5000 W | below this power the heat pump counts as off | used for learning and COP |
| `high_w` | 650 W | 0–10000 W | from this power the heat pump counts as high | used for learning and COP; set between your low and high power |
| `cop_window` | 14 d | 7–42 d | window of the COP sensors | shorter: follows changes faster, more noise |
| `run_threshold` | 100 W | 0–2000 W | flow COP: running above this power | – |
| `settle_minutes` | 20 min | 0–120 min | flow COP: ignore this long after each start | lower: includes unstable start-up readings |
| `cop_inlet` | heat pump inlet | heat pump inlet, pond or pool temperature sensor | inlet temperature of the flow COP | the pond or pool sensor is more precise when the heat pump reports whole degrees, see [COP](cop.md#calibrating-whole-degree-sensors) |
| `cop_outlet_correction` | empty | −2–2 K | added to the outlet temperature of the flow COP | empty: learned while the heat pump is off and water flows |
| `language` | automatic | automatic, English, Nederlands | language of the entity names, the explanatory attributes (`reason_text` and friends) and the card | see below |
| `preset_efficient` | empty | the heat pump's presets | preset for off, low and high | empty (both): the planner never changes the preset; see [Boost](#boost-capacity-preset) |
| `preset_capacity` | empty | the heat pump's presets | preset for boost and boost low: more power, lower COP | set both presets, and two different ones, to enable boost and boost low |

Saving the options restarts the planner. The learned model and the stored data are kept.

### Water type

| Key | Default | Choices | Meaning | Effect of changing it |
|---|---|---|---|---|
| `water_type` | the choice made in the setup | *Pond*, *Swimming pool* | what the heat pump heats | names and icons only |

*Configure* opens with this choice, before the planner settings. Changing it only changes the names, the icons
and the texts of the planner: *Pool temperature* instead of *Pond temperature*, *Pool volume* instead of *Pond
volume*, *COP pool method* instead of *COP pond method*, and *Predicted pool temperature in 4 h* instead of
*Predicted pond temperature in 4 h* (see [Entities](entities.md#pond-and-pool-names)). The entity IDs, the
learned model, the stored data and the planning stay the same, so dashboards, automations and history keep
working. The planner restarts when you save.

### Price and feed-in

The planner works with an effective price per kWh. All six options have the form
*value × multiplier + addition*, with the price in €/kWh as the sensor reports it.

- **`price_multiplier`, `price_addition`:** turn the price of the price sensor into what you pay per kWh.
  Typical: a bare exchange price with a multiplier for VAT and an addition for supplier margin and energy
  tax. The result is the purchase price in the cost per quarter
  ([how it works](how-it-works.md#cost-per-quarter)). The multiplier also changes how much a start penalty or a
  surcharge weighs against the energy cost. Without a price sensor there is no price and these options have no effect. Choose them so
  that the cost the planner reports matches your bill per kWh.
- **`forecast_multiplier`, `forecast_addition`:** the same transformation for quarters that come from the
  price forecast sensor, which can report a different kind of price than the price sensor. They apply only
  after the last known price, so they have no effect without a price forecast sensor. Choose them so that
  forecast prices are comparable to the transformed prices of the price sensor.
- **`feed_in_multiplier`, `feed_in_addition`:** the value of a kWh of own solar power that the heat pump
  uses instead of buying it. The value is the *raw* price of the sensor × `feed_in_multiplier` +
  `feed_in_addition`, so the price options above are not applied to it, and for forecast quarters the raw
  forecast price is used. The planner uses it for the part of the heat pump power that the solar surplus
  covers ([how it works](how-it-works.md#cost-per-quarter)).
  - **No effect** without a surplus sensor (see [Solar surplus](#solar-surplus)), and also when there is
    no surplus in a quarter, for example at night.
  - **Default (1 and 0)** values own solar power at the raw price: the bare exchange price with a
    dynamic contract that pays the exchange price for feed-in.
  - **Choose** what you receive for an exported kWh, because that is what using it yourself gives up.
    Examples: 1 and −0.02 for "exchange price minus 2 cents"; 0 and 0.07 for a fixed feed-in tariff of
    0.07 €/kWh; 0 and 0 when you receive nothing, so that solar surplus costs nothing. A negative result
    (negative exchange prices, feed-in costs) is allowed: using the surplus then earns money.
  - The larger the gap between the purchase price and the feed-in value, the more the plan moves heating
    into quarters with a solar surplus.

### Solar surplus

The surplus is the solar power that the heat pump can use instead of grid power, in kW per quarter. It
enters the plan only through the cost, as the part of the heat pump power that is valued at the feed-in
value instead of the purchase price. It does not change the thermal model.

- **Surplus sensor and type:** without a surplus sensor the planner assumes no solar: every quarter is
  valued at the purchase price, and the solar forecast and `base_load` are not used. The type tells how to
  read the sensor, see [Solar surplus sensor types](#solar-surplus-sensor-types). The sensor only gives the
  current quarter. If it is unavailable, the current quarter is taken from the solar forecast, when there is one.
- **Solar forecast sensor:** gives the expected PV production per quarter, so that later quarters can have
  a surplus too. The forecast for the current quarter and the measured surplus give a ratio (limited to
  0.2–3) that scales the forecast; this fades out over 2 h
  ([how it works](how-it-works.md#inputs-per-quarter)). Without a forecast sensor, later quarters have no
  surplus. A forecast without a surplus sensor is not used. The forecast must show PV production (W or kWh), not a
  surplus: the planner subtracts the base load.
- **`base_load`:** the household use that solar covers first, in W. The planner subtracts it from the
  measured PV power (type `pv_power` only) and from every forecast quarter, so only what remains counts as
  surplus. With the forecast sensor it also takes part in the ratio: it is added back to the measured
  surplus before comparing it with the forecast.
  - **No effect** with the types `grid_export` and `grid_net` when there is no solar forecast sensor: the
    sensor already shows what is left after the household. With a forecast sensor it is still subtracted
    from the forecast.
  - **No effect** without a surplus sensor.
  - **Choose** the typical use of your household while the sun shines (fridge, standby, circulation, other
    pumps), not the peak. Too high: the surplus is underestimated; too low: it is overestimated, and the planner
    counts on solar that the household uses (default 300 W).

### Planner tuning

These options tune how the plan trades cost against starts and staying inside the band. They do not change
the learned model.

- **`start_penalty`:** a cost in € that the planner adds to every start from off. It keeps the plan
  from many short runs
  ([how it works](how-it-works.md#optimisation)). It is not part of the reported cost. It is also the
  penalty for a change between a capacity mode and low or high ([Boost](#boost-capacity-preset)), and it is
  used in the nightly replay that chooses the surcharge. With a flat price there is no reason to start and
  stop, so it has little effect. Raise it when your heat pump starts too often, for example to 0.10–0.20 €;
  0 allows a start for any saving.
- **`margin`:** the plan keeps the predicted temperature this far inside the band, at the bottom and at the
  top of the room above the band. The band itself is not changed. It absorbs prediction errors, so that
  the safety rules ([how it works](how-it-works.md#5-safety-and-control)), which act at the real band edges,
  rarely have to step in. Raise it if the safety rules often step in; lower it to give the plan more room. With a very narrow band a high margin leaves little room.
- **`overshoot`:** how far above the band the plan may store heat, as a multiple of the band: the ceiling is
  target + `overshoot` × band. 1 means never above the band. The ceiling is also where the safety rules
  switch the heat pump off. It only has an effect when warmer water saves money, that is when prices
  differ enough between quarters, and it does so at the cost of a little extra heat loss
  ([how it works](how-it-works.md#optimisation)). Start with 1; try 1.5 when the price differences are
  large and warmer water is acceptable. Together with the band setting it decides the maximum temperature
  of your pond or pool.
- **`allow_high`:** when off, the planner and the safety rules do not choose high (and not boost). Low is
  used instead, also when the water is far below the band. Boost low stays available with both presets set.
  Use it when high power is not wanted, for example because it runs the heat pump inefficiently or loudly.
- **`surcharge_auto`, `surcharge`:** a planning-only surcharge in €/kWh on the purchase price of the most
  expensive 25 % of the quarters of each 24 h block. It makes the planner avoid them more than the real
  price asks. Reported costs use the real prices. It is added to the purchase price only, not to the
  feed-in value.
  - With `surcharge_auto` on, a replay of the last 14 days chooses the surcharge every night out of 0, 0.15,
    0.30, 0.50 and 1.00 €/kWh by the lowest real cost; see
    [how it works](how-it-works.md#expensive-quarter-surcharge). `surcharge` is then not used. The replay
    uses `start_penalty` and `horizon`, no solar, and needs about a day of samples with prices; without it
    the surcharge is 0.
  - With `surcharge_auto` off, `surcharge` is used as it is. It has no effect when it is 0, and with a flat
    price.
  - Leave `surcharge_auto` on unless you want a fixed bias towards cheap quarters.
- **`horizon`:** how many hours ahead the planner looks, at most. The real length is the shorter of this and
  the hours with a known or forecast price: without a price forecast sensor, the horizon ends at
  the last known price. With fewer than 4 h of prices, the missing quarters are filled with the mean price. A longer horizon than your prices therefore has no effect. It also sets the lookahead of the
  surcharge replay. The default 36 h covers a day-ahead market; use more only with a price forecast
  sensor. A shorter horizon follows the nearest prices only.

### Language

Home Assistant has two languages: the **profile language** of each user (menus, settings, dialogs) and the
**system language** (*Settings → System → General*), which names the entities of integrations. With
`language` on *automatic* the planner follows them: entity names in the system language, the card in your
profile language.

With *English* or *Nederlands* the planner uses that language whatever Home Assistant uses, for example a
Dutch planner in an English Home Assistant:
- entity names, e.g. *Stand* instead of *Mode*; entity ids do not change;
- the text attributes `reason_text`, `apply_result_text` and `price_status_text` (see [entities](entities.md));
- the card: texts, dates and numbers (`vr 21 nov`, `€ 0,33`), unless the card has its own language option.

Screens that Home Assistant draws itself stay in your profile language: this options form, the setup and
repair dialogs, and the translated states and attributes in the entity dialog.

### Boost (capacity preset)

Some heat pumps have an efficient and a capacity preset, such as `quiet_heat` and `quick_heat` on a W'eau.
On the efficient preset, high may not be enough to keep the water in its band in cold weather.

With `preset_efficient` and `preset_capacity` set, the planner gets two more modes on the capacity preset:
**boost** (high power, setpoint offset `offset_boost`) and **boost low** (low power, setpoint offset
`offset_boost_low`). Together with off, low and high that makes five modes.
- **When:** the planner picks boost per quarter when it is cheaper than falling below the band. That is
  mostly when high cannot keep up. Boost low is chosen on cost only; it is available when both presets are
  set, also with `allow_high` off. A penalty per change between a capacity mode and low or high (the same
  amount as `start_penalty`) keeps it from switching back and forth. Between boost low and boost the preset
  stays the same, so there is no penalty.
- **Preset:** the integration sets the capacity preset for boost and boost low and the efficient preset for
  every other mode, only when it changes. With *control the heat pump* off, nothing is sent; turning control off sets
  the efficient preset once.
- **Learning:** each quarter stores the preset, so boost gets its own power and heating rate, and high stays
  pure. Until boost has been learned, its heating gain is 0.9 × that of high; for boost low it is 0.9 × that
  of low, with the power of low. The COP is split the same way into four states. On the first start after an
  update, the preset of older quarters is read from the recorder (10 days by default).
- **Without presets:** the planner never changes the preset. If you switch it by hand, the learning counts
  the quarters on either preset as high.
- **`allow_high` off:** disables boost too, but not boost low.

Measured on a W'eau: a setpoint further above the inlet (+2, +3) gives no more power than +1 on either preset;
only the preset changes the capacity.

### Finding the setpoint offsets for another heat pump

The defaults come from the heat pump the planner is in use with: a W'eau pond heat pump, which holds its
water inlet at its setpoint with a whole-degree thermostat. To check yours:
1. Set the heat pump's setpoint to the inlet temperature, then 1 K above it, then 2 K below it, with 30
   minutes between each step.
2. Note the power at each step.
3. Use the offset with the lowest stable power for low, the one with full power for high, and one where
   the compressor stops for off.
4. Stop the heat pump (offset off), then try +1, +2 and +3, each for 10 minutes. The lowest one at which the
   compressor starts is `offset_start`. Many heat pumps keep running on a setpoint at which they do not
   start: the reference heat pump starts at +2 (not at 0 or +1) and then runs at low power on 0.
