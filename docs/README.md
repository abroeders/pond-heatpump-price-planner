# Documentation

Pond/Pool Heat Pump Price Planner is a Home Assistant integration that heats a pond or swimming pool with a
heat pump at the lowest cost while keeping the water temperature stable. It learns how fast your water warms
up and cools down, and plans every quarter hour of the next 24–36 hours: off, low power or high power.

![A dashboard with the card of the planner](images/dashboard-light.png#gh-light-mode-only)
![A dashboard with the card of the planner](images/dashboard-dark.png#gh-dark-mode-only)

| Page | What |
|---|---|
| [Installation](installation.md) | the Marketplace or HACS, adding the integration, choosing pond or pool, linking the sensors, the switch-over from existing automations |
| [Configuration](configuration.md) | every link and option (including the water type), with its default and what leaving it out does |
| [Day/night tariff](fixed-tariff.md) | a price sensor for a normal and off-peak tariff, without a dynamic contract |
| [Entities](entities.md) | what every sensor, number, switch and attribute shows, with the pond and pool names |
| [The card](card.md) | the built-in card for a pond or pool: animated heat pump, thermostat with band, plan, figures |
| [Dashboard examples](dashboard.md) | standard cards: thermostat, entities, plan chart, history |
| [How it works](how-it-works.md) | model, learning, planning, safety, with formulas |
| [COP and heat loss](cop.md) | both COP methods, heat loss and thermal power, with formulas |
| [FAQ](faq.md) | short answers |
| [Troubleshooting](troubleshooting.md) | symptoms, causes, fixes |
| [Architecture](architecture.md) | code structure with UML diagrams, for developers |
| [Designs](design/) | the design of each feature, as approved before it was built |

The source code, releases and the issue tracker are on
[GitHub](https://github.com/abroeders/pond-heatpump-price-planner).

## Support the development

Pond/Pool Heat Pump Price Planner is free and open source, and it is built in spare time. Every release takes many
hours: new features, fixes for problems you report, testing against each new Home Assistant version, and this
documentation with its examples and screenshots. Every change is first tried on a real pond with a real heat
pump before it reaches yours.

If the integration keeps your pond or pool warm for less, please consider buying me a coffee. Your support lets me
keep developing it actively. Thank you!

<a href="https://www.buymeacoffee.com/abroeders"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="50"></a>
