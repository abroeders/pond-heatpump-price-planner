// Small presentational sections: next start/stop, key figures, switches, model.

import { css, html, nothing, type TemplateResult } from "lit";
import { time } from "./format";
import type { Localizer } from "./localize";
import type { CoolingTableModel, CopCell, CopTableModel, FiguresModel, GaugeModel, ModelSectionModel, SwitchModel } from "./viewmodel";

function item(label: string, value: string | null): TemplateResult | typeof nothing {
  return value === null ? nothing : html`<div class="fig"><span class="v">${value}</span><span class="l">${label}</span></div>`;
}

export function nextLine(g: GaugeModel, t: Localizer, language: string): TemplateResult {
  const parts = [
    g.nextStop ? `${t("next_stop")} ${time(g.nextStop, language)}` : null,
    g.nextStart ? `${t("next_start")} ${time(g.nextStart, language)}` : null,
    g.control === null ? null : t(g.control ? "controlling" : "dry_run"),
  ].filter(Boolean);
  return html`<div class="next">${parts.join(" · ")}</div>`;
}

export function figures(f: FiguresModel, t: Localizer): TemplateResult {
  return html`<div class="figures">
    ${item(t("planned_cost"), f.cost)} ${item(t("planned_energy"), f.energy)}
    ${item(t("expensive_share"), f.expensive)}
    ${item(f.copMethod ? `${t("cop")} (${f.copMethod})` : t("cop"), f.cop)}
    ${item(t("heat_loss"), f.heatLoss)} ${item(t("thermal_power"), f.thermal)}
  </div>`;
}

export function switches(
  s: { cover: SwitchModel | null; control: SwitchModel | null },
  t: Localizer,
  toggle: (entity: string, on: boolean) => void,
): TemplateResult {
  const row = (sw: SwitchModel | null, key: string) =>
    sw === null
      ? nothing
      : html`<label class="switch"><input type="checkbox" .checked=${sw.on} @change=${(e: Event) => toggle(sw.entity, (e.target as HTMLInputElement).checked)}/>${t(key)}</label>`;
  return html`<div class="switches">${row(s.cover, "insulation_cover")} ${row(s.control, "control")}</div>`;
}

function copCell(c: CopCell, t: Localizer): TemplateResult {
  if (c.state === "empty") return html`<td class="empty">–</td>`;
  const tip = [t("cop_cell_tip", { hours: c.hours ?? "–", lift: c.lift ?? "–", unit: t("hour_unit") })];
  if (c.state === "dimmed") tip.push(t("cop_too_few"));
  return html`<td class=${c.state} title=${tip.join(" · ")}>${c.cop}</td>`;
}

export function copTable(m: CopTableModel, t: Localizer): TemplateResult {
  const total = (cop: string | null, hours: string | null) =>
    cop === null && hours === null
      ? html`<td class="total empty">–</td>`
      : html`<td class="total" title=${hours === null ? "" : `${hours} ${t("hour_unit")}`}>${cop ?? "–"}</td>`;
  return html`<div class="cop">
    <div class="l">${t("cop_by_lift")}</div>
    <div class="cop-scroll"><table>
      <thead><tr><th></th>${m.bins.map((b) => html`<th>${b} K</th>`)}<th>${t("cop_total")}</th></tr></thead>
      <tbody>
        ${m.rows.map((r) => html`<tr><th>${t(r.mode)}</th>${r.cells.map((c) => copCell(c, t))}${total(r.cop, r.hours)}</tr>`)}
        <tr class="totals"><th>${t("cop_total")}</th>${m.totals.map((c) => total(c.cop, c.hours))}<td></td></tr>
      </tbody>
    </table></div>
    <div class="l">${t("lift_explanation")}${m.liftNow === null ? nothing : html` <b>${t("now")} ${m.liftNow} K</b>`}</div>
  </div>`;
}

export function coolingTable(m: CoolingTableModel, t: Localizer): TemplateResult {
  const row = (label: string, values: (string | null)[], cls = "") =>
    html`<tr class=${cls}><th>${label}</th>${values.map((v, i) => html`<td class=${i === m.current ? "now" : ""}>${v ?? "–"}</td>`)}</tr>`;
  const cover = m.coverEstimate ? `${t("cooling_cover")} (${t("estimate")})` : t("cooling_cover");
  return html`<div class="cop cooling">
    <div class="l">${t("cooling_by_lift")}</div>
    <div class="cop-scroll"><table>
      <thead><tr><th></th>${m.bins.map((b, i) => html`<th class=${i === m.current ? "now" : ""}>${b} K</th>`)}</tr></thead>
      <tbody>
        ${row(t("cooling_open"), m.open)}
        ${row(cover, m.cover)}
        ${row(t("cover_saves"), m.saving, "totals")}
      </tbody>
    </table></div>
  </div>`;
}

export function modelSection(m: ModelSectionModel, t: Localizer): TemplateResult {
  const cover = m.coolingCover === null ? null : m.coverEstimate ? `${m.coolingCover} ${t("estimate")}` : m.coolingCover;
  const rows: [string, string | null, boolean?][] = [
    [t("cooling_open"), m.coolingOpen, !m.coverOn],
    [t("cooling_cover"), cover, m.coverOn],
    [t("cover_saves"), m.coverSaving],
    [t("heating_low"), m.heatingLow],
    [t("heating_high"), m.heatingHigh],
    [t("heating_boost_low"), m.heatingBoostLow],
    [t("heating_boost"), m.heatingBoost],
    [t("efficiency"), m.efficiency],
    [t("prediction_error"), m.predictionError],
    [t("learned"), m.learned],
  ];
  return html`<details class="model"><summary>${t("model")}</summary>
    <table>${rows.filter(([, v]) => v !== null).map(([l, v, on]) => html`<tr class=${on ? "current" : ""}><td>${l}</td><td>${v}</td></tr>`)}</table>
    ${m.coolingTable ? coolingTable(m.coolingTable, t) : nothing}
    ${m.copTable ? copTable(m.copTable, t) : nothing}
  </details>`;
}

export const sectionStyles = css`
  .next { text-align: center; font-size: 13px; color: var(--secondary-text-color); margin: 4px 0 8px; }
  .figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
  .fig { display: flex; flex-direction: column; }
  .fig .v { font-size: 16px; font-weight: 600; color: var(--primary-text-color); }
  .fig .l, .l { font-size: 11px; color: var(--secondary-text-color); }
  .switches { display: flex; flex-wrap: wrap; gap: 16px; }
  .switch { display: flex; align-items: center; gap: 6px; color: var(--primary-text-color); }
  .model summary { cursor: pointer; color: var(--primary-text-color); }
  .model table { border-collapse: collapse; font-size: 13px; color: var(--primary-text-color); margin: 4px 0; }
  .model tr.current { font-weight: 600; }
  .model td { padding: 2px 12px 2px 0; }
  .cop { margin-top: 8px; }
  .cop-scroll { overflow-x: auto; max-width: 100%; }
  .cop table { min-width: max-content; }
  .cop th { font-weight: 500; text-align: left; padding: 2px 12px 2px 0; white-space: nowrap; }
  .cop thead th { font-size: 11px; color: var(--secondary-text-color); }
  .cop td.dimmed { opacity: 0.45; }
  .cop .now { font-weight: 700; color: var(--primary-text-color); }
  .cop td.empty { color: var(--secondary-text-color); }
  .cop td.total, .cop tr.totals th { font-weight: 600; }
  .cop tr.totals { border-top: 1px solid var(--divider-color, #e0e0e0); }
`;
