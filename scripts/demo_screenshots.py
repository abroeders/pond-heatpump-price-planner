"""Screenshots of Home Assistant for the docs (#56): setup, options, device page, dashboard.

Starts a made-up demo Home Assistant (scripts/demo/) in a temporary directory, sets up the integration through
its config flow in the UI, saves a dashboard with the card and takes each screenshot in headless Chromium.
Nothing comes from a real installation.

Usage: <venv>/bin/python scripts/demo_screenshots.py [name ...]   (only the named shots)
Needs: a venv with scripts/demo/requirements.txt, and `playwright install chromium` in it.
PHPP_DEMO_HOLD=1 keeps the demo running after the shots, for a look in the browser at the URL below.
Writes docs/images/ha-*.png and docs/images/dashboard-*.png.
"""

from __future__ import annotations

import json
import os
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "images"
DEMO = ROOT / "scripts" / "demo"
PORT = 18123
URL = f"http://127.0.0.1:{PORT}"
CLIENT = f"{URL}/"
PASSWORD = secrets.token_urlsafe(16)  # a new one for every throw-away demo on 127.0.0.1
DOMAIN = "pond_heatpump_price_planner"
TITLE = "Pond heat pump"
NAME = "Pond/Pool Heat Pump Price Planner"

# the config flow steps: the fields (label in the dialog, what to type to find the entity); the shot's name
STEPS = (
    ("ha-install-water.png", ()),  # step 1: name and water type, both left at their defaults
    (
        "ha-install-user.png",
        (
            ("Pond temperature", "Pond temperature"),
            ("Heat pump", "climate.heat_pump"),
            ("Heat pump power", "Heat pump power"),
            ("Water inlet temperature of the heat pump", "Heat pump inlet temperature"),
            ("Outdoor temperature", "Outdoor temperature"),
        ),
    ),
    (
        "ha-install-prices.png",
        (("Price sensor", "Electricity price"), ("Weather", "Home weather")),
    ),
    ("ha-install-solar.png", (("Solar surplus sensor", "Solar power"),)),
    (
        "ha-install-cop.png",
        (
            ("Water outlet temperature of the heat pump", "Heat pump outlet temperature"),
            ("Circulation through the heat pump", "Heat pump circulation"),
        ),
    ),
)


# --- the demo Home Assistant ---------------------------------------------------------------------------


def prepare(config: Path) -> None:
    shutil.copy(DEMO / "configuration.yaml", config / "configuration.yaml")
    text = (config / "configuration.yaml").read_text()
    text += f"\nhttp:\n  server_port: {PORT}\n"
    # 'Home Assistant initialized' tells that it has started
    text += "\nlogger:\n  default: warning\n  logs:\n    homeassistant.bootstrap: info\n"
    (config / "configuration.yaml").write_text(text)
    (config / "custom_components").mkdir()
    (config / "custom_components" / DOMAIN).symlink_to(ROOT / "custom_components" / DOMAIN)


def request(path: str, data: dict | None = None, token: str | None = None, form: bool = False) -> dict:
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    body = None
    if data is not None:
        if form:
            body = "&".join(f"{k}={urllib.parse.quote(str(v))}" for k, v in data.items()).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            body = json.dumps(data).encode()
            headers["Content-Type"] = "application/json"
    req = urllib.request.Request(URL + path, data=body, headers=headers, method="POST" if body else "GET")
    with urllib.request.urlopen(req, timeout=120) as response:
        raw = response.read()
    return json.loads(raw) if raw else {}


def wait_for_start(process: subprocess.Popen, log: Path) -> None:
    """Until Home Assistant has started (the first start installs the frontend's requirements)."""
    for _ in range(600):
        if process.poll() is not None:
            sys.exit(f"Home Assistant stopped while starting; see {log}")
        if "Home Assistant initialized" in log.read_text():
            return
        time.sleep(1)
    sys.exit("Home Assistant did not start")


def onboard() -> dict:
    """Onboarding through the REST API; the tokens for the API and for the browser."""
    user = {
        "client_id": CLIENT,
        "name": "Demo",
        "username": "demo",
        "password": PASSWORD,
        "language": "en",
    }
    code = request("/api/onboarding/users", user)["auth_code"]
    tokens = request(
        "/auth/token", {"grant_type": "authorization_code", "code": code, "client_id": CLIENT}, form=True
    )
    token = tokens["access_token"]
    request("/api/onboarding/core_config", {}, token)
    request("/api/onboarding/analytics", {}, token)
    request(
        "/api/onboarding/integration", {"client_id": CLIENT, "redirect_uri": f"{URL}/?auth_callback=1"}, token
    )
    return tokens


def template(text: str, token: str) -> str:
    req = urllib.request.Request(
        URL + "/api/template",
        data=json.dumps({"template": text}).encode(),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as response:
        return response.read().decode().strip()


def device(token: str) -> str:
    """The device id of the planner."""
    return template(
        f"{{{{ integration_entities('{DOMAIN}') | map('device_id') | unique | first }}}}",
        token,
    )


def thermostat(token: str) -> str:
    """The planner's own climate entity."""
    return template(
        f"{{{{ integration_entities('{DOMAIN}') | select('match', 'climate[.]') | first }}}}", token
    )


DIALOG = "ha-dialog, ha-md-dialog, ha-adaptive-dialog"
SURFACE = ", ".join(
    f"{d} :is(.mdc-dialog__surface, [part=dialog], dialog):visible" for d in DIALOG.split(", ")
)

# only the dialog: the page behind it and the dimmed backdrop hidden, so the rounded corners are transparent
ALONE = """() => {
  const root = document.querySelector("home-assistant").shadowRoot;
  root.querySelector("home-assistant-main").style.visibility = "hidden";
  const style = document.createElement("style");
  style.textContent = `html, body { background: transparent !important; }
    * { --mdc-dialog-scrim-color: transparent; --dialog-backdrop-filter: none; }`;
  document.head.append(style);
}"""
# the opposite, for the next shot
BACK = """() => {
  const root = document.querySelector("home-assistant").shadowRoot;
  root.querySelector("home-assistant-main").style.visibility = "";
}"""


class Browser:
    """A logged-in page in headless Chromium, and the helpers to take the screenshots."""

    def __init__(self, playwright, tokens: dict, theme: str = "light") -> None:
        self.browser = playwright.chromium.launch()
        context = self.browser.new_context(
            viewport={"width": 1280, "height": 900}, device_scale_factor=2, color_scheme=theme
        )
        stored = {**tokens, "hassUrl": URL, "clientId": CLIENT, "expires": int(time.time() * 1000) + 1800_000}
        context.add_init_script(f"localStorage.setItem('hassTokens', {json.dumps(json.dumps(stored))});")
        self.page = context.new_page()

    def open(self, path: str) -> None:
        self.page.goto(URL + path)
        self.page.wait_for_load_state("networkidle")
        confirm = self.page.get_by_role("button", name="Confirm")  # the new HTTP port, once
        if confirm.count():
            confirm.first.click()
        self.page.wait_for_timeout(1500)

    def wait(self) -> None:
        self.page.wait_for_timeout(1200)

    def dialog(self, name: str, tall: bool = False, top: int | None = None) -> None:
        """The open dialog's surface; `tall`: a long form, in a taller window so it fits without scrolling;
        `top`: only its upper part, that many pixels high (a list with much empty space below)."""
        self.page.set_viewport_size({"width": 1280, "height": 3200 if tall else 900})
        self.wait()
        surface = self.page.locator(SURFACE).last  # the visible one: a closing dialog may still be there
        self.page.evaluate(ALONE)
        try:
            if top:
                box = surface.bounding_box()
                clip = {**box, "height": min(top, box["height"])}
                self.page.screenshot(path=OUT / name, clip=clip, omit_background=True)
            else:
                surface.screenshot(path=OUT / name, omit_background=True)
        except Exception:
            self.page.screenshot(path=OUT / f"failed-{name}")
            raise
        self.page.evaluate(BACK)
        self.page.set_viewport_size({"width": 1280, "height": 900})

    def pick(self, label: str, query: str) -> None:
        """Fill an entity field of the open dialog: search for the entity and choose the first match."""
        dialog = self.page.locator(DIALOG).last
        dialog.locator("ha-selector, ha-form-select, ha-form-entity").filter(has_text=label).first.locator(
            "ha-entity-picker"
        ).click()
        self.wait()
        self.page.keyboard.type(query)
        self.wait()
        self.page.keyboard.press("ArrowDown")
        self.page.keyboard.press("Enter")
        self.wait()

    def whole(self, name: str, height: int = 900) -> None:
        """The whole window, `height` pixels high so a long page or card fits without scrolling."""
        self.page.set_viewport_size({"width": 1280, "height": height})
        self.page.wait_for_timeout(1500)
        self.page.screenshot(path=OUT / name)

    def close(self) -> None:
        self.browser.close()


async def _save_dashboard(token: str, planner: str, climate: str) -> None:
    import aiohttp  # comes with Home Assistant

    config = {
        "title": "Pond",
        "views": [
            {
                "title": "Pond",
                "path": "pond",
                "type": "sections",
                "max_columns": 2,
                "sections": [
                    {
                        "type": "grid",
                        "cards": [{"type": "custom:pond-heatpump-planner-card", "device_id": planner}],
                    },
                    {
                        "type": "grid",
                        "cards": [{"type": "thermostat", "entity": climate}],
                    },
                ],
            }
        ],
    }
    async with aiohttp.ClientSession() as session, session.ws_connect(f"{URL}/api/websocket") as ws:
        await ws.receive_json()
        await ws.send_json({"type": "auth", "access_token": token})
        await ws.receive_json()
        dashboard = {"url_path": "dashboard-pond", "title": "Pond", "icon": "mdi:heat-pump"}
        messages = (
            {"id": 1, "type": "lovelace/dashboards/create", "mode": "storage", **dashboard},
            {"id": 2, "type": "lovelace/config/save", "url_path": dashboard["url_path"], "config": config},
        )
        for message in messages:
            await ws.send_json(message)
            result = await ws.receive_json()
            if not result.get("success"):
                sys.exit(f"Saving the dashboard failed: {result}")


def install(browser: Browser) -> None:
    """The config flow in the UI: the search, then each step filled with the demo's entities."""
    page = browser.page
    browser.open("/config/integrations/dashboard")
    page.get_by_role("button", name="Add integration").click()
    page.wait_for_timeout(1500)
    page.keyboard.type("Pond Heat Pump")
    browser.dialog("ha-install-search.png", top=170)
    page.get_by_text(NAME).last.click()
    page.wait_for_timeout(2500)  # the search dialog closes first
    for name, fields in STEPS:
        for label, query in fields:
            browser.pick(label, query)
        browser.dialog(name, tall=True)
        page.locator(DIALOG).last.get_by_role("button", name="Submit").click()
        browser.wait()
    page.wait_for_timeout(2000)


def options(browser: Browser) -> None:
    browser.open(f"/config/integrations/integration/{DOMAIN}")
    browser.page.get_by_role("button", name="Configure").first.click()
    browser.dialog("ha-options.png", tall=True, top=1100)


def screenshots(tokens: dict, wanted: set[str]) -> None:
    import asyncio
    from concurrent.futures import ThreadPoolExecutor

    from playwright.sync_api import sync_playwright  # only in the demo's venv

    token = tokens["access_token"]
    with sync_playwright() as playwright:
        browser = Browser(playwright, tokens)
        if not wanted or "install" in wanted:
            print("shot install")
            install(browser)
        elif template(f"{{{{ integration_entities('{DOMAIN}') | count }}}}", token) == "0":
            sys.exit("Take 'install' first: the integration is not set up")
        time.sleep(5)  # the planner's first plan
        planner = device(token)
        # sync_playwright runs its own event loop in this thread: the websocket call gets a thread of its own
        with ThreadPoolExecutor(1) as pool:
            pool.submit(asyncio.run, _save_dashboard(token, planner, thermostat(token))).result()
        if not wanted or "options" in wanted:
            print("shot options")
            options(browser)
        if not wanted or "device" in wanted:
            print("shot device")
            browser.open(f"/config/devices/device/{planner}")
            browser.whole("ha-device.png", 1500)
        browser.close()
        if not wanted or "dashboard" in wanted:
            for theme in ("light", "dark"):
                print("shot dashboard", theme)
                browser = Browser(playwright, tokens, theme)
                browser.open("/dashboard-pond/pond")
                card = browser.page.locator("pond-heatpump-planner-card")
                card.wait_for(timeout=60_000)
                card.locator("phpc-plan-chart").wait_for(timeout=60_000)  # the plan has been calculated
                browser.page.wait_for_timeout(3000)  # the drawings
                browser.whole(f"dashboard-{theme}.png", 1250)
                browser.close()


def main() -> None:
    hass = Path(sys.executable).with_name("hass")
    if not hass.exists():
        sys.exit("Run this with the Python of a venv with scripts/demo/requirements.txt")
    wanted = set(sys.argv[1:])
    with tempfile.TemporaryDirectory(prefix="phpp-demo-") as tmp:
        config = Path(tmp)
        prepare(config)
        log = (config / "hass.log").open("w")
        process = subprocess.Popen([hass, "-c", str(config)], stdout=log, stderr=log)
        try:
            wait_for_start(process, config / "hass.log")
            tokens = onboard()
            time.sleep(5)
            screenshots(tokens, wanted)
            if os.environ.get("PHPP_DEMO_HOLD"):
                input(f"Demo at {URL} (demo / {PASSWORD}); Enter stops it ")
        finally:
            process.terminate()
            process.wait(timeout=60)
            if os.environ.get("PHPP_DEMO_KEEP_LOG"):
                shutil.copy(config / "hass.log", ROOT / "demo-hass.log")


if __name__ == "__main__":
    main()
