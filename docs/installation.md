# Installation guide

This guide takes you from nothing to a planner that controls your pond or pool heat pump. Plan for about 15
minutes to set it up and one week of dry run before you let it control the heat pump.

## 1. Before you start

**Requirements**

- Home Assistant 2026.3 or later. From 2026.11 on, the integration is installed from Home Assistant's own
  Marketplace; on older versions with HACS.
- An air-to-water heat pump that heats a pond or a swimming pool and that Home Assistant can control through
  a `climate` entity whose setpoint you can change. The planner is in use with a W'eau pond heat pump; the
  default setpoint offsets are measured on it.

**Checklist of sensors.** Find these entities in *Developer tools → States* before you start:

| Entity | Needed | Used for |
|---|---|---|
| Pond or pool temperature (`sensor`, °C) | **required** | everything |
| Heat pump (`climate`) | **required** | control |
| Heat pump electrical power (`sensor`, W) | **required** | learning, COP, detecting the actual mode |
| Outdoor temperature (`sensor`, °C) | **required** | cooling of the water |
| Water inlet temperature of the heat pump (`sensor`) | recommended | exact setpoints (see §3) |
| Price sensor with today's and tomorrow's prices in its attributes | recommended | price planning |
| Weather entity with an hourly forecast | recommended | outdoor temperature over the next day |
| Price forecast sensor (prices beyond tomorrow) | optional | a longer horizon |
| Solar surplus sensor and solar forecast | optional | using your own solar power |
| Water outlet temperature, energy counter, air inlet temperature | optional | COP |

A water temperature from a sensor in the water (or in the filter) works best. A sensor that reads the air
temperature near the pond or pool does not work.

## 2. Install

Which way to install depends on your Home Assistant version and on whether the integration is already in the
Marketplace catalog. Publication in the catalog has been requested; until it is approved, add the repository
from its link.

| Home Assistant | Integration in the catalog | Install with |
|---|---|---|
| 2026.11 and later | yes | [the Marketplace catalog](#from-the-marketplace-catalog-after-publication) |
| 2026.11 and later | not yet | [the Marketplace, add from link](#from-the-marketplace-by-link-until-publication) |
| 2026.3 to 2026.10 | either | [HACS, custom repository](#with-hacs-home-assistant-20263-to-202610) |

### From the Marketplace catalog (after publication)

1. *Settings → Marketplace* and search for **Pond/Pool Heat Pump Price Planner**.
2. Open it and select **Install**, check the version, **Install**.
3. Restart Home Assistant (*Settings → System → Restart*).

If the search finds nothing, the integration is not in the catalog yet: use the next section.

### From the Marketplace by link (until publication)

[![Open your Home Assistant instance and add a repository to the Marketplace.](https://my.home-assistant.io/badges/marketplace_repositories.svg)](https://my.home-assistant.io/redirect/marketplace_repositories/)

1. *Settings → Marketplace*, upper right **Add from link** (the button above opens it).
2. Under *GitHub link* enter `abroeders/pond-heatpump-price-planner` and select **Add**; if asked for the
   type, choose *Integration* and select **Add** again.
3. Open **Pond/Pool Heat Pump Price Planner** and select **Install**, check the version, **Install**.
4. Restart Home Assistant (*Settings → System → Restart*).

The Marketplace needs a GitHub account connected to it (it asks for one the first time). An installation
added by link keeps receiving updates after publication; there is no need to remove and install it again.

### With HACS (Home Assistant 2026.3 to 2026.10)

HACS installs the integration from its repository as a custom repository, before and after publication:

1. **HACS → ⋮ (top right) → Custom repositories.**
   - Repository: `https://github.com/abroeders/pond-heatpump-price-planner`
   - Type: **Integration**
   - Choose *Add*.
2. Search for **Pond/Pool Heat Pump Price Planner** in HACS and choose *Download*.
3. Restart Home Assistant (*Settings → System → Restart*).

When you later upgrade Home Assistant to 2026.11 or later, the installation keeps working; updates then come
through the Marketplace.

### Updates

The Marketplace (or HACS) shows a new version under *Settings → Updates*; install it and restart Home
Assistant.

## 3. Add the integration

*Settings → Devices & services → Add integration → Pond/Pool Heat Pump Price Planner.* The setup has five
steps. The first two are required; you can add the others later with *Reconfigure*.

![Searching for the integration in the Add integration dialog](images/ha-install-search.png)

### Step 1: name and water (required)

| Field | Pick | Without it |
|---|---|---|
| Name | anything, e.g. "Pond" or "Pool" | – |
| Water type | *Pond* or *Swimming pool*, whatever the heat pump heats | required |

The water type only decides the names and icons you see (for instance *Pool temperature* instead of
*Pond temperature*); the planning is the same. You can change it later in the options, see
[Configuration](configuration.md#water-type).

### Step 2: pond or pool and heat pump (required)

The step is called *Pond and heat pump* or *Swimming pool and heat pump*, after your choice.

![Step 2 of the setup: pond and heat pump](images/ha-install-user.png)

| Field | Pick | Without it |
|---|---|---|
| Pond temperature / Pool temperature | your water sensor | required |
| Heat pump | the `climate` entity of the heat pump | required |
| Heat pump power | the power sensor of the heat pump (often a smart plug) | required |
| Water inlet temperature | the heat pump's water inlet sensor | the setpoint is based on the rounded water temperature instead; works, but the heat pump may switch to a different mode than intended when the inlet differs from the pond or pool |
| Outdoor temperature | an outdoor sensor near the pond or pool | required |

### Step 3: prices and weather (optional)

![Step 3 of the setup: prices and weather](images/ha-install-prices.png)

| Field | Pick | Without it |
|---|---|---|
| Price sensor | a sensor with a price list in its attributes (EPEX Spot, Nord Pool, Tibber, EnergyZero and similar) | no price planning: the planner only minimises energy |
| Price forecast sensor | a sensor with a `forecast` list of expected prices | the plan ends where the known prices end (often at midnight before 13:00, the next midnight after) |
| Weather | a weather entity with an hourly forecast | the current outdoor temperature is used for the whole horizon; the plan is less accurate on days with a large temperature swing |

If a price sensor is refused ("no price list in a recognised format"), see
[Troubleshooting](troubleshooting.md#price-sensor-not-recognised).

**No dynamic tariff?** With a normal and an off-peak (day/night) tariff, make a price sensor yourself:
see [Price sensor for a day/night tariff](fixed-tariff.md).

### Step 4: solar power (optional)

![Step 4 of the setup: solar power](images/ha-install-solar.png)

| Field | Pick | Without it |
|---|---|---|
| Solar surplus sensor | PV power, grid export, or net grid power | every quarter is charged at the purchase price |
| Type of this sensor | what the sensor measures (see [configuration](configuration.md#solar-surplus-sensor-types)) | – |
| Solar forecast sensor | hourly PV forecast (Forecast.Solar, Solcast or similar) | the surplus only counts for the current quarter |

Without solar panels, leave this step empty.

### Step 5: COP (optional)

![Step 5 of the setup: COP](images/ha-install-cop.png)

| Field | Pick | Without it |
|---|---|---|
| Water outlet temperature | the heat pump's water outlet sensor | no COP from the flow method; the pond or pool method still works |
| Heat pump energy | an energy counter (kWh) of the heat pump | the power sensor is integrated instead (slightly less exact) |
| Air inlet temperature | the heat pump's air inlet sensor | the outdoor sensor is used for the COP per temperature lift ΔT (water minus outdoor temperature) |

## 4. First settings

Open the new device (*Settings → Devices & services → Pond/Pool Heat Pump Price Planner → the device*):

| Entity | Set to |
|---|---|
| Thermostat | set the target temperature you want for the water (5–28 °C) |
| Band | how far the water may move around the target; 0.25 °C is a good start |
| Pond volume / Pool volume | the water volume in m³ (needed for the pond or pool COP, heat loss and thermal power) |
| Flow through the heat pump | the water flow through the heat pump in m³/h (needed for the flow COP) |
| COP method | *Average of both* unless one method is known to be better for your pond or pool |

Leave **Control the heat pump** off for now.

## 5. Price setup

The planner compares prices between quarters, so the price it uses must be the price you actually pay per
kWh. Open the options (*Configure* on the integration).

| Your price sensor shows | Price multiplier | Price addition |
|---|---|---|
| The all-in price (supplier price with taxes) | 1 | 0 |
| The bare exchange price (EPEX) in €/kWh, Netherlands 2026 | 1.21 | ≈ 0.136 (energy tax, supplier fee, VAT) |
| The bare exchange price in €/MWh | 0.00121 | ≈ 0.136 |

Use the same values for the price forecast sensor if it shows the same kind of price.

**Feed-in** (only with solar). Set the feed-in multiplier and addition so that they give what you
receive per exported kWh. They apply to the raw price of the price sensor. The defaults (1 and 0) give the
bare price; use e.g. 1 and −0.02 for "exchange price minus 2 cents" on a bare exchange price
sensor.

## 6. Dry run (one week)

Keep your existing automations running. The planner now plans and shows what it would do, without touching
the heat pump.

Check daily:

| Look at | What you want to see |
|---|---|
| *Mode* and its attribute `plan` | low in cheaper quarters, off in expensive ones, the water temperature predicted inside the band |
| `would_set` on *Mode* | sensible setpoints (around the inlet temperature) |
| *Prediction error* | after a day: below about 0.2 K |
| *Model learned* | a time after the first night (needs a few days of data, more is better) |
| *Planned cost next 24 h* | lower than what the heat pump costs now |

The [dashboard examples](dashboard.md) show the plan as a chart.

## 7. Switch over

1. **Disable the automations** that change the heat pump: anything that sets its temperature, turns it on
   or off, or changes its mode. Disable them (do not delete them), so you can go back.
2. **Turn on** *Control the heat pump*.
3. **Check during the first hours:**
   - the heat pump's setpoint follows *Mode*;
   - the measured power matches the mode (about 400 W for low on the reference pond);
   - no *Heat pump does not follow the planner* repair appears.

## 8. Minimal and full setup

| | Minimal | Full |
|---|---|---|
| Links | water temperature, heat pump, power, outdoor | all of step 2–5 |
| What you get | safe control at low power with a learned model; no price planning | price planning over 24–36 h, weather and solar, COP, heat loss, thermal power |
| Typical saving vs. a thermostat at high power | most of it: low power alone saves ~20–25 % | ~25–30 % on the reference pond |

## 9. Undo

- **Stop controlling:** turn off *Control the heat pump* and re-enable your automations. The heat pump keeps
  its last setpoint until your automations change it.
- **Remove:** *Settings → Devices & services → Pond/Pool Heat Pump Price Planner → ⋮ → Delete*. The stored samples
  and the learned model are deleted with it.
