import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import { DEBOUNCE_MS } from "../src/gauge";
import { DEVICE, fakeHass, plan, pondHistory } from "./fixtures";

async function mount(hass = fakeHass(), extra: Record<string, unknown> = {}) {
  const card = document.createElement("pond-heatpump-planner-card") as any;
  card.setConfig({ type: "custom:pond-heatpump-planner-card", device_id: DEVICE, heat_pump: { fan: "binary_sensor.fan", flow: "binary_sensor.flow", air_in: "sensor.air_in" }, ...extra });
  card.hass = hass;
  document.body.appendChild(card);
  await card.updateComplete;
  return card;
}

/** jsdom has no PointerEvent: a MouseEvent with the pointer type is enough for the card. */
function pointer(type: string, clientX: number): Event {
  return Object.assign(new MouseEvent(type, { clientX, bubbles: true }), { pointerType: "mouse" });
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("card", () => {
  it("registers itself in the card picker", () => {
    const cards = (window as any).customCards;
    expect(cards.some((c: any) => c.type === "pond-heatpump-planner-card" && c.preview)).toBe(true);
  });

  it("renders the sections in the default order", async () => {
    const card = await mount();
    const root = card.shadowRoot;
    expect(root.querySelector(".illustration")).not.toBeNull();
    expect(root.querySelector("phpc-gauge")).not.toBeNull();
    expect(root.querySelector(".chart")).not.toBeNull();
    expect(root.querySelector(".figures")).not.toBeNull();
    const order = [...root.querySelectorAll(".section")].map((s: Element) => s.classList[1]);
    expect(order).toEqual(["heat_pump", "thermostat", "plan", "side", "model"]);
    const side = root.querySelector(".section.side");
    expect(side.querySelector(".figures")).not.toBeNull();
    expect(side.querySelector(".switches")).not.toBeNull();
  });

  it("draws a pool with a ladder and pool texts, and a pond without the attribute", async () => {
    const pond = await mount();
    expect(pond.shadowRoot.querySelector(".ladder")).toBeNull();
    expect(pond.shadowRoot.querySelector(".illustration").textContent).toContain("pond");
    document.body.innerHTML = "";
    const hass = fakeHass();
    hass.states["sensor.pond_mode"].attributes.water_type = "pool";
    const pool = await mount(hass);
    const svg = pool.shadowRoot.querySelector(".illustration");
    expect(svg.querySelector(".ladder")).not.toBeNull();
    expect(svg.querySelector(".tiles")).not.toBeNull();
    expect(svg.textContent).toContain("pool");
    expect(svg.textContent).not.toContain("pond");
    expect(svg.textContent).toContain("HEAT PUMP");
  });

  it("marks the current cover state and draws boost_low bars in the plan", async () => {
    const attrs = { k_open: 0.012, k_cover: null, k_cover_used: 0.0072, k_cover_learned: false, cooling_open_k_day: 1.9, cooling_cover_k_day: 1.1, cover_saving: 0.41 };
    const hass = fakeHass({ "sensor.pond_cooling_coefficient": { state: "0.012", attributes: attrs, last_updated: "x" } });
    hass.states["switch.pond_insulation_cover"].state = "on";
    hass.states["sensor.pond_mode"].attributes.plan = plan(8).map((q: any, i: number) => ({ ...q, mode: i < 2 ? "boost_low" : q.mode }));
    const card = await mount(hass);
    const rows = [...card.shadowRoot.querySelectorAll(".model tr")].map((r: Element) => [[...r.querySelectorAll("td")].map((c) => c.textContent).join(" "), r.classList.contains("current")]);
    expect(rows).toContainEqual(["Cooling without cover 1.9 K/day (0.0120 /h)", false]);
    expect(rows).toContainEqual(["Cooling with cover 1.1 K/day (0.0072 /h) estimate", true]);
    expect(rows).toContainEqual(["Cover saves 41 %", false]);
    expect(card.shadowRoot.querySelector(".bar.boost_low")).not.toBeNull();
    expect(card.shadowRoot.querySelector(".sw.boost_low")).not.toBeNull();
  });

  it("renders the COP cross table with tooltips, dimmed cells and the ΔT line", async () => {
    const card = await mount();
    const root = card.shadowRoot;
    expect(root.querySelector(".cop-scroll table")).not.toBeNull();
    const heads = [...root.querySelectorAll(".cop thead th")].map((c: Element) => c.textContent);
    expect(heads).toEqual(["", "<5 K", "5-10 K", "10-15 K", ">=15 K", "total"]);
    const cells = [...root.querySelectorAll(".cop tbody tr")].map((r: Element) => [...r.querySelectorAll("td")].map((c) => c.textContent));
    expect(cells[0]).toEqual(["6.1", "5.2", "–", "–", "5.6"]);
    expect(root.querySelector(".cop td.dimmed")!.getAttribute("title")).toBe("5.5 h · mean ΔT 6.8 K · too few hours for the fit");
    expect(root.querySelector(".cop td.full")!.getAttribute("title")).toBe("20.0 h · mean ΔT 3.2 K");
    const text = root.querySelector(".cop")!.textContent!;
    expect(text).toContain("COP by power state and ΔT");
    expect(text).toContain("now 6.3 K");
    expect(root.querySelector(".model")!.textContent).toContain("Efficiency−2.1 %/K ΔT");
  });

  it("shows the ΔT text in Dutch", async () => {
    const hass = fakeHass();
    hass.states["sensor.pond_mode"].attributes.language = "nl";
    const card = await mount(hass);
    const text = card.shadowRoot.querySelector(".cop")!.textContent!;
    expect(text).toContain("COP per vermogen en ΔT");
    expect(text).toContain("Hoe kleiner ΔT, hoe hoger de COP.");
    expect(text).toContain("nu 6,3 K");
  });

  it("offers grid options and switches layout with its width", async () => {
    const card = await mount();
    const styles = (customElements.get("pond-heatpump-planner-card") as any).styles.map((s: any) => s.cssText).join("");
    expect(styles).toMatch(/:host\s*\{\s*display:\s*block/); // otherwise the observer measures 0 px
    expect(card.getGridOptions()).toEqual({ columns: "full", min_columns: 6, rows: "auto" });
    const haCard = () => card.shadowRoot.querySelector("ha-card");
    expect(haCard().classList.contains("narrow")).toBe(true);
    card.resized(700);
    await card.updateComplete;
    expect(haCard().classList.contains("medium")).toBe(true);
    expect(card.shadowRoot.querySelector(".section.plan").getAttribute("style")).toContain("span 2");
    card.resized(1200);
    await card.updateComplete;
    expect(haCard().classList.contains("wide")).toBe(true);
    expect(card.shadowRoot.querySelector(".section.plan").getAttribute("style")).toContain("span 3");
    expect(card.shadowRoot.querySelector(".section.side").getAttribute("style")).toContain("span 1");
    expect(card.shadowRoot.querySelector(".chart").getAttribute("viewBox")).toBe("0 0 1200 220");
  });

  it("animations follow the boolean entities", async () => {
    const card = await mount();
    expect(card.shadowRoot.querySelector(".fan.on")).not.toBeNull();
    expect(card.shadowRoot.querySelector(".water.on")).not.toBeNull();
    const still = await mount(fakeHass({ "binary_sensor.fan": { state: "off", attributes: {}, last_updated: "x" }, "binary_sensor.flow": { state: "off", attributes: {}, last_updated: "x" } }));
    expect(still.shadowRoot.querySelector(".fan.on")).toBeNull();
    expect(still.shadowRoot.querySelector(".water.on")).toBeNull();
    expect(still.shadowRoot.querySelector(".pump.off")).not.toBeNull();
  });

  it("hides sections that are not configured and asks for a device", async () => {
    const card = await mount(fakeHass(), { sections: ["figures"] });
    expect(card.shadowRoot.querySelector(".illustration")).toBeNull();
    const none = document.createElement("pond-heatpump-planner-card") as any;
    none.setConfig({ type: "x" });
    none.hass = fakeHass();
    document.body.appendChild(none);
    await none.updateComplete;
    expect(none.shadowRoot.textContent).toContain("Choose a planner device");
  });

  it("sends the target once, 1 s after the last press", async () => {
    vi.useFakeTimers();
    const hass = fakeHass();
    const card = await mount(hass);
    const gauge = card.shadowRoot.querySelector("phpc-gauge");
    await gauge.updateComplete;
    const plus = [...gauge.shadowRoot.querySelectorAll("button")].find((b: HTMLButtonElement) => b.textContent === "+") as HTMLButtonElement;
    plus.click();
    await gauge.updateComplete;
    plus.click();
    await gauge.updateComplete;
    expect(hass.calls).toHaveLength(0);
    vi.advanceTimersByTime(DEBOUNCE_MS + 10);
    expect(hass.calls).toEqual([{ domain: "climate", service: "set_temperature", data: { entity_id: "climate.pond_thermostat", temperature: 14.7 } }]);
  });

  it("shows the band in °C and a legend under the chart", async () => {
    const card = await mount();
    const gauge = card.shadowRoot.querySelector("phpc-gauge");
    await gauge.updateComplete;
    expect(gauge.shadowRoot.textContent).toContain("± 0.25 °C");
    expect(card.shadowRoot.querySelectorAll(".chart-legend li").length).toBeGreaterThanOrEqual(7);
  });

  it("shows the 24-hour history in the gauge, the plan title and the dates", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-11-17T10:05:00Z") });
    const card = await mount(fakeHass({ "sensor.pond_mode": { state: "low", attributes: { reason: "plan", plan: plan(136), pond_history: pondHistory() }, last_updated: "z" } }));
    const gauge = card.shadowRoot.querySelector("phpc-gauge");
    await gauge.updateComplete;
    expect(gauge.shadowRoot.querySelector(".spark-line").getAttribute("d")).toMatch(/^M/);
    expect(card.shadowRoot.querySelector(".plan .title").textContent).toBe("Plan:");
    expect(card.shadowRoot.querySelectorAll(".chart .day-label").length).toBeGreaterThan(0);
    expect(card.shadowRoot.querySelectorAll(".chart line.grid").length).toBeGreaterThan(0);
    const chart = card.shadowRoot.querySelector("phpc-plan-chart");
    expect(chart.querySelectorAll(".chart rect.bar.past.high").length).toBeGreaterThan(0); // measured modes before now
  });

  it("shows a hairline and a tooltip under the pointer and with the keyboard", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse("2026-11-17T10:05:00Z") });
    const card = await mount();
    const chart = card.shadowRoot.querySelector("phpc-plan-chart");
    const plot = chart.querySelector(".plot");
    plot.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 220, right: 600, bottom: 220 });
    expect(chart.querySelector(".chart path.measured")).not.toBeNull();
    expect(chart.querySelector(".chart path.temp")).not.toBeNull();
    plot.dispatchEvent(pointer("pointermove", 571));
    await chart.updateComplete;
    expect(chart.querySelector(".hair")).not.toBeNull();
    expect(chart.querySelector(".tooltip").textContent).toContain("predicted");
    expect(chart.querySelector(".tooltip").textContent).toContain("mode: off");
    plot.dispatchEvent(pointer("pointerleave", 0));
    await chart.updateComplete;
    expect(chart.querySelector(".tooltip")).toBeNull();
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    await chart.updateComplete;
    expect(chart.querySelector(".hair")).not.toBeNull();
    plot.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await chart.updateComplete;
    expect(chart.querySelector(".hair")).toBeNull();
  });

  it("leaves the history out without data", async () => {
    const card = await mount(fakeHass({ "sensor.pond_mode": { state: "low", attributes: { reason: "plan" }, last_updated: "y" } }));
    const gauge = card.shadowRoot.querySelector("phpc-gauge");
    await gauge.updateComplete;
    expect(gauge.shadowRoot.querySelector(".spark")).toBeNull();
  });

  it("explains why there is no plan", async () => {
    const card = await mount(fakeHass({ "sensor.pond_mode": { state: "low", attributes: { reason: "no_pond_temperature" }, last_updated: "x" } }));
    expect(card.shadowRoot.querySelector(".chart")).toBeNull();
    expect(card.shadowRoot.querySelector(".no-plan").textContent).toContain("waiting for the pond temperature");
    const other = await mount(fakeHass({ "sensor.pond_mode": { state: "low", attributes: { reason: "something_new" }, last_updated: "x" } }));
    expect(other.shadowRoot.querySelector(".no-plan").textContent).toContain("waiting for the next planning cycle");
  });

  it("sends the band from the slider", async () => {
    vi.useFakeTimers();
    const hass = fakeHass();
    const card = await mount(hass);
    const gauge = card.shadowRoot.querySelector("phpc-gauge");
    await gauge.updateComplete;
    const slider = gauge.shadowRoot.querySelector("input[type=range]") as HTMLInputElement;
    slider.value = "0.4";
    slider.dispatchEvent(new Event("input"));
    vi.advanceTimersByTime(DEBOUNCE_MS + 10);
    expect(hass.calls).toEqual([{ domain: "number", service: "set_value", data: { entity_id: "number.pond_band", value: 0.4 } }]);
  });

  it("toggles a switch", async () => {
    const hass = fakeHass();
    const card = await mount(hass);
    const boxes = card.shadowRoot.querySelectorAll(".switch input");
    (boxes[0] as HTMLInputElement).checked = true;
    boxes[0].dispatchEvent(new Event("change"));
    expect(hass.calls).toEqual([{ domain: "switch", service: "turn_on", data: { entity_id: "switch.pond_insulation_cover" } }]);
  });
});
