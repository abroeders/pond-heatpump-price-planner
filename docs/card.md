# Lovelace card

The integration ships its own dashboard card. It shows the heat pump as an animated drawing, a thermostat
with the band, the plan and the key figures, and lets you change the target, the band and the switches.

![The card, three columns wide](images/card-wide.png)

| One column, light theme | One column, dark theme |
|---|---|
| ![light](images/card-light.png) | ![dark](images/card-dark.png) |

The screenshots are made from the real card with example data (`python scripts/screenshot_card.py`).

**For a pond or a pool.** The card follows the [water type](configuration.md#water-type) of the planner. For a
pool it draws a tiled swimming pool with a ladder and a bobbing swim ring instead of the pond with its koi, and
says *pool* and *pool temperature* in the thermostat, the legend and the history (in Dutch *zwembad*).
Everything else is the same.

![The card for a swimming pool](images/card-pool.png)

## Adding the card

The card is loaded automatically with the integration; there is no separate download and no dashboard
resource to add.

1. Open a dashboard, choose *Edit dashboard → Add card*.
2. Search for **Pond Heat Pump Planner**.
3. Choose the planner device. The card is ready; the other settings are optional.

After an update of the integration, reload the browser page once if the card does not change.

## Size and layout

The card adapts its layout to its own width:

| Card width | Layout |
|---|---|
| narrow (one dashboard column) | everything stacked |
| about two columns (560 px and more) | heat pump and thermostat side by side; the plan over the full width; figures with switches next to the model |
| three columns or more (900 px and more) | heat pump, thermostat and figures with switches side by side; plan and model over the full width |

**Making it wider:**
- **Sections dashboard:** the card fills its section by default. To make it 2, 3 or more dashboard columns
  wide, make the section wider (*Edit section → column span*); the card follows. You can also make the card
  narrower within its section, down to half a section.
- **Masonry dashboard:** the card takes the width of its column.
- **Panel view:** the card takes the full width of the screen.

## What it shows

| Section | Contents |
|---|---|
| Heat pump | The drawing below, with live values and animations |
| Thermostat | Ring with the pond or pool temperature (triangle), the target (handle, drag it) and the band (green); target − / + and a vertical slider for the band (in °C); next start/stop and whether the planner controls the heat pump |
| Plan | 24, 36 or 48 hours, ending where the known prices end (see below): measured water temperature up to now (solid line), predicted water temperature from now (dashed line), with band (shaded) and target (dashed), mode per quarter (bars: blue low, orange high, purple boost low, red boost; lighter before now, where they show the measured mode), price (thin step line), expensive quarters (light background), solar quarters (yellow), now (red line) and where forecast prices begin (dotted); a legend below the chart explains each element |
| Figures | Planned cost and energy for 24 h, share in expensive quarters, COP (method), heat loss, thermal power |
| Switches | Insulation cover, control the heat pump |
| Model | Collapsible: cooling without and with the insulation cover in K/day at the current water and outdoor temperature (with the coefficient; the row of the current cover state in bold, "estimate" while the cover value has not been learned), how much the cover saves, a table of the cooling per ΔT class with and without the cover and the saving (the column of the current ΔT in bold), heating rates (boost low and boost only when configured), the efficiency per kelvin ΔT (e.g. −2.1 %/K), prediction error, last learned, and the COP table (see below) |

**COP table.** "COP by power state and ΔT" is a cross table: a row per power level that has hours (low, high; boost low and boost only with presets) and always the columns < 5 K, 5–10 K, 10–15 K and ≥ 15 K, with the COP of the row and the column in the last column and row. A cell with at least 12 hours shows its COP, a cell with fewer hours shows it dimmed and a cell without hours "–". Hover over a cell for its hours and mean ΔT (dimmed cells add "too few hours for the fit"); the totals show their hours. Below the table the card explains ΔT (water temperature − outdoor temperature) and shows the current ΔT ("now 6.3 K", from the pond temperature and the heat pump's air inlet). On a narrow card the table scrolls inside its own container. See [COP](cop.md#temperature-lift-and-cop).

Changes to the target and the band are sent one second after the last change, so quick presses become one
update.

### The plan chart

The right side of the chart is where the plan ends: the last known price (or the last forecast price, with a
price forecast sensor). The left side is that moment minus `hours`. Between the left side and now the chart
shows what happened: the measured water temperature, the measured mode per quarter (lighter bars, from the mean
power of the heat pump), the price and the expensive quarters. From now on the chart shows the plan.

| Time | Prices known until | Chart (`hours: 36`) | Measured | Plan |
|---|---|---|---|---|
| 09:00 | today 24:00 | yesterday 12:00 – today 24:00 | 21 h | 15 h |
| 14:00 (after the day-ahead prices) | tomorrow 24:00 | today 12:00 – tomorrow 24:00 | 2 h | 34 h |

When the plan is longer than `hours`, the chart shows now … now + `hours`.

Point at the chart (or touch it on a phone) for a hairline with the values of that quarter: day and time,
water temperature (measured or predicted), mode (measured or planned), price (with "forecast" for forecast prices), and whether it is
an expensive quarter or has solar surplus. With the keyboard: focus the chart (Tab), then ← and → move one
quarter, Home and End jump to the start and end, Escape hides the hairline.

![Hairline with tooltip](images/card-tooltip.png)

The thermostat shows a small chart of the measured pond or pool temperature of the last 24 hours.

### The drawing

![heat pump illustration](design/assets/2026-11-17-heatpump-illustration.svg)

| Element | Shows | Moves when |
|---|---|---|
| Pond or pool | water temperature | the water surface waves gently and a koi swims through the pond, or a swim ring bobs in the pool, always |
| Pump | speed and power; green running, red fault, grey off (running follows the water flow) | – |
| Water pipes | water in and out temperatures | dashes flow while the `flow` entity is on (see below without one) |
| Fan | – | turns while the `fan` entity is on |
| Compressor | – | the piston pumps while the `compressor` entity is on |
| Refrigerant lines | hot gas (red), liquid (orange), suction gas (purple); gas and liquid temperatures | dashes flow while the compressor runs |
| Heat exchanger | thermal power below it | – |
| Power cord and socket | electrical power | – |
| Air arrows | air in and out temperatures | dashes flow while the fan runs |

Without a `fan`, `compressor` or `flow` entity, the drawing follows the planner: these parts run while the
measured mode (from the mean power and the preset) is low, high, boost low or boost. For the water flow the card first uses the circulation
sensor linked in the integration, if there is one. A configured entity always wins.

With the browser or system setting *reduce motion*, nothing moves; states stay visible as colours and
labels. Values without an entity are left out.

## Options

All options can be set in the visual editor.

```yaml
type: custom:pond-heatpump-planner-card
device_id: 0123456789abcdef   # the planner device
hours: 36                     # width of the plan chart: 24, 36 or 48 hours, ending at the last known price
sections: [heat_pump, thermostat, plan, figures, switches, model]   # order and visibility
language: auto                # auto (follow the integration), en or nl
heat_pump:                    # entities of the drawing, all optional
  water_in: sensor.heat_pump_water_inlet_temperature
  water_out: sensor.heat_pump_water_outlet_temperature
  air_in: sensor.heat_pump_air_inlet_temperature
  air_out: sensor.heat_pump_air_outlet_temperature
  power: sensor.heat_pump_power
  liquid: sensor.heat_pump_condenser_temperature   # refrigerant after the heat exchanger
  gas: sensor.heat_pump_gas_out_temperature
  fan: binary_sensor.heat_pump_fan_active
  flow: switch.circulation_pump  # a binary sensor or a switch
  compressor: binary_sensor.heat_pump_compressor_active
  pump_speed: sensor.circulation_pump_speed
  pump_power: sensor.circulation_pump_power
  pump_fault: binary_sensor.circulation_pump_fault
```

| Option | Default |
|---|---|
| `device_id` | the first planner device |
| `hours` | 36 (for 48, also set the integration's *Planning horizon* to 48 h) |
| `sections` | all, in the order above |
| `language` | `auto`: the [language option](configuration.md#language) of the integration, or your profile language when that is automatic. The language sets the texts, dates (`vr 21 nov`) and numbers (`€ 0,33`); times are always 24-hour |
| `heat_pump.water_in`, `water_out`, `air_in`, `power` | the entities linked in the integration |
| `heat_pump.flow` | the circulation sensor linked in the integration; without it, the measured mode. A binary sensor or a switch (e.g. of the circulation pump) |
| `heat_pump.fan`, `compressor` | the measured mode of the planner (running at low, high, boost low or boost) |
| other `heat_pump` keys | none (left out of the drawing) |

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Choose a planner device" | pick the device in the editor |
| Card not in the picker | reload the browser page; check that the integration is loaded |
| A value is missing in the drawing | link the entity in the editor (*Heat pump*) |
| Nothing moves | check the boolean entities in the editor, and the *reduce motion* setting of the device |
