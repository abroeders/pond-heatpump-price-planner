# Demo Home Assistant

This is a made-up Home Assistant configuration for the screenshot demo. All names, sensor readings, prices,
and location details are fictional; it does not use a real Home Assistant installation.

It provides the entities the integration links to: a pond temperature, a heat pump (a generic thermostat
that switches a helper), its inlet and outlet temperature, power and circulation, an outdoor temperature,
solar power, quarter-hour prices for today and tomorrow, and a weather entity with an hourly forecast.

Create a virtual environment and install the requirements:

```sh
python3.14 -m venv .venv-demo
.venv-demo/bin/python -m pip install -r scripts/demo/requirements.txt
.venv-demo/bin/playwright install chromium
```

Chromium needs a few system libraries; `.venv-demo/bin/playwright install-deps chromium` installs them.

From the repository root, run the screenshot script with the Python of that environment:

```sh
.venv-demo/bin/python scripts/demo_screenshots.py            # all screenshots
.venv-demo/bin/python scripts/demo_screenshots.py install options  # only some: install, options, device, dashboard;
                                                            # each run starts a fresh demo, so the others need install
PHPP_DEMO_HOLD=1 .venv-demo/bin/python scripts/demo_screenshots.py none  # keep the demo running to look around
```

It writes `docs/images/ha-*.png` and `docs/images/dashboard-*.png`.
