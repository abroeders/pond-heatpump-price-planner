<p align="center"><img src="brand/icon.svg" width="128" alt=""></p>

# Pond/Pool Heat Pump Price Planner

[![Documentation](https://img.shields.io/badge/docs-GitHub%20Pages-009688.svg)](https://abroeders.github.io/pond-heatpump-price-planner/)
[![Release](https://img.shields.io/github/v/release/abroeders/pond-heatpump-price-planner)](https://github.com/abroeders/pond-heatpump-price-planner/releases)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-ffdd00?logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/abroeders)

A Home Assistant integration that heats a pond or swimming pool with a heat pump at the lowest cost while keeping
the water temperature stable (for the fish, or for a comfortable swim).

It learns how fast your water warms up and cools down, and plans every quarter hour of the next 24–36 hours:
off, low power or high power. The plan uses quarter-hour electricity prices, the weather forecast and,
optionally, your own solar power. It prefers long runs at low power, where a heat pump is most efficient,
and it preheats before expensive periods when that pays off. Safety rules keep the water in its band whatever
happens.

<p align="center">
  <img src="https://raw.githubusercontent.com/abroeders/pond-heatpump-price-planner/main/docs/images/card-wide.png" alt="The built-in card: heat pump drawing, thermostat with band, key figures and the plan" width="100%">
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/abroeders/pond-heatpump-price-planner/main/docs/images/card-light.png" alt="The card in one dashboard column, light theme" width="45%">
  <img src="https://raw.githubusercontent.com/abroeders/pond-heatpump-price-planner/main/docs/images/card-dark.png" alt="The card in one dashboard column, dark theme" width="45%">
</p>

## Features

- **Cost-optimal plan** over 24–36 h with dynamic programming, replanned every quarter hour.
- **Self-learning thermal model.** It updates every night and follows an insulation cover within a week.
- **Prices from common sensors.** Known prices plus an optional price forecast, and a conversion from a bare
  exchange price to all-in.
- **Solar surplus**, valued at the feed-in price.
- **Safety rules** with hysteresis, a dry-run mode, and a repair issue when the heat pump does not follow.
- **COP** by two independent methods (water flow and the water itself), plus heat loss and thermal power. The COP
  and the heating rate follow the temperature lift ΔT (water minus outdoor temperature), shown as a table by power
  state on the card.
- **Pond or pool**, chosen at setup; texts, icons and the card follow the choice.
- **Cooling with and without the cover**: a ΔT table with the modelled cooling and the saving of an insulation cover.
- **Built-in Lovelace card** with an animated heat pump drawing, a thermostat with the band, the plan and
  the key figures; no separate download.
- **Everything in the UI**, in English and Dutch; the planner and its card can use another language than Home
  Assistant itself.

On the reference pond (21 m³, November 2026) the planner costs about 25–30 % less than the previous control
at high power, with 1–2 starts a day and the pond within ±0.25 K.

## Requirements

- Home Assistant 2026.3 or later: the Marketplace from 2026.11 on, HACS before that.
- A heat pump with a `climate` entity whose setpoint Home Assistant can change.
- Sensors for the water temperature, the outdoor temperature and the heat pump's power.
- Recommended: a price sensor with today's and tomorrow's prices, and a weather entity.

**In use with** a W'eau pond heat pump (inverter, whole-degree setpoint, controlled through its `climate`
entity in Home Assistant). The default setpoint offsets come from this heat pump; for another heat pump, check
them as described in [Configuration](https://abroeders.github.io/pond-heatpump-price-planner/configuration/#finding-the-setpoint-offsets-for-another-heat-pump).

## Quick start

1. **Install.** Home Assistant 2026.11 and later: *Settings → Marketplace*, search for *Pond/Pool Heat Pump
   Price Planner* and select **Install**. Until it is published in the catalog, add it first with **Add from
   link** → `abroeders/pond-heatpump-price-planner`, type *Integration*. Home Assistant 2026.3 to 2026.10:
   HACS → ⋮ → *Custom repositories*, same repository, type *Integration*, then *Download*.

   [![Open your Home Assistant instance and add a repository to the Marketplace.](https://my.home-assistant.io/badges/marketplace_repositories.svg)](https://my.home-assistant.io/redirect/marketplace_repositories/)
2. **Restart** Home Assistant.
3. **Add the integration.** *Settings → Devices & services → Add integration → Pond/Pool Heat Pump
   Price Planner*, choose pond or swimming pool, then link your sensors.
4. **First settings.** Set the target on the thermostat, and the band, pond or pool volume and flow on the device page.
   Set the price options if your price sensor shows a bare exchange price.
5. **Dry run first.** Watch the plan for a week, then turn on *Control the heat pump*.

The [installation guide](https://abroeders.github.io/pond-heatpump-price-planner/installation/) explains every step.

## Documentation

The full documentation is on the [documentation site](https://abroeders.github.io/pond-heatpump-price-planner/).

| Page | |
|---|---|
| [Installation guide](https://abroeders.github.io/pond-heatpump-price-planner/installation/) | step by step, including the switch-over from existing automations |
| [Configuration](https://abroeders.github.io/pond-heatpump-price-planner/configuration/) | every link and option, and what leaving it out does |
| [Price sensor for a day/night tariff](https://abroeders.github.io/pond-heatpump-price-planner/fixed-tariff/) | a template sensor for a normal and off-peak tariff, without a dynamic contract |
| [Entities](https://abroeders.github.io/pond-heatpump-price-planner/entities/) | what every sensor, number, switch and attribute shows |
| [How it works](https://abroeders.github.io/pond-heatpump-price-planner/how-it-works/) | model, learning, planning, safety, with formulas |
| [COP, heat loss and thermal power](https://abroeders.github.io/pond-heatpump-price-planner/cop/) | both COP methods with formulas |
| [Lovelace card](https://abroeders.github.io/pond-heatpump-price-planner/card/) | the built-in card: animated heat pump, thermostat with band, plan, figures |
| [Dashboard examples](https://abroeders.github.io/pond-heatpump-price-planner/dashboard/) | standard cards: thermostat, entities, plan chart, history |
| [Troubleshooting](https://abroeders.github.io/pond-heatpump-price-planner/troubleshooting/) | symptoms, causes, fixes |
| [FAQ](https://abroeders.github.io/pond-heatpump-price-planner/faq/) | short answers |
| [Architecture](https://abroeders.github.io/pond-heatpump-price-planner/architecture/) and [designs](https://github.com/abroeders/pond-heatpump-price-planner/tree/main/docs/design) | for contributors |

## Support

Pond/Pool Heat Pump Price Planner is free and built in spare time. If it keeps your pond or pool warm for less, please
consider buying me a coffee: your support lets me keep developing the integration, add new features and keep
up with every Home Assistant release. Thank you!

<a href="https://www.buymeacoffee.com/abroeders"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="50"></a>

## License

[Apache-2.0](LICENSE)
