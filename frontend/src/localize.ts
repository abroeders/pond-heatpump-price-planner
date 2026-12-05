// English and Dutch texts; other languages fall back to English.

import type { CardConfig } from "./types";

const EN: Record<string, string> = {
  pond: "pond",
  heat_pump: "HEAT PUMP",
  air_in: "air in",
  air_out: "air out",
  water_in: "water in",
  water_out: "water out",
  evaporator: "evaporator",
  compressor: "compressor",
  heat_exchanger: "heat exchanger",
  thermal: "thermal",
  electrical: "electrical",
  gas: "gas",
  liquid: "liquid",
  hot_gas: "hot gas",
  suction_gas: "suction gas",
  pump: "pump",
  running: "running",
  fault: "fault",
  off: "off",
  low: "low",
  high: "high",
  boost_low: "Boost low",
  boost: "boost",
  target: "target",
  band: "band",
  heating: "heating",
  idle: "idle",
  in_band: "in band",
  above_band: "above band",
  below_band: "below band",
  next_start: "next start",
  next_stop: "next stop",
  controlling: "controlling",
  dry_run: "dry run",
  planned_cost: "planned cost 24 h",
  planned_energy: "planned electricity 24 h",
  expensive_share: "in expensive quarters",
  cop: "COP",
  heat_loss: "heat loss",
  thermal_power: "thermal power",
  insulation_cover: "insulation cover",
  control: "control the heat pump",
  model: "Model",
  cooling_open: "Cooling without cover",
  cooling_cover: "Cooling with cover",
  estimate: "estimate",
  cover_saves: "Cover saves",
  heating_low: "heating rate low",
  heating_high: "heating rate high",
  heating_boost_low: "heating rate boost low",
  heating_boost: "heating rate boost",
  prediction_error: "prediction error",
  learned: "learned",
  efficiency: "Efficiency",
  cop_by_lift: "COP by power state and ΔT",
  cooling_by_lift: "Cooling by ΔT (K/day)",
  cop_total: "total",
  hour_unit: "h",
  lift_explanation: "ΔT = water temperature − outdoor temperature: how far the heat pump has to lift the heat. The smaller ΔT, the higher the COP.",
  cop_cell_tip: "{hours} {unit} · mean ΔT {lift} K",
  cop_too_few: "too few hours for the fit",
  plan: "Plan",
  price: "price",
  now: "now",
  known_prices: "known prices",
  legend_pond: "pond temperature (predicted)",
  legend_measured: "pond temperature (measured)",
  tip_measured: "measured",
  tip_predicted: "predicted",
  tip_mode: "mode",
  tip_forecast: "forecast",
  tip_expensive: "expensive quarter",
  tip_solar: "solar surplus",
  legend_expensive: "expensive quarters",
  legend_solar: "solar surplus",
  legend_forecast: "forecast prices from",
  no_plan_yet: "No plan yet",
  plan_title: "Plan:",
  history_24h: "pond temperature, last 24 hours",
  reason_no_pond_temperature: "waiting for the pond temperature",
  reason_no_plan: "the planner could not make a plan",
  reason_unavailable: "the planner is not available",
  reason_other: "waiting for the next planning cycle",
  no_device: "Choose a planner device in the card editor.",
  plan_summary: "Plan: {parts}.",
  device: "Planner device",
  hours: "Width of the plan chart (hours, ending at the last known price)",
  sections: "Sections",
  language: "Language",
  language_auto: "Follow the integration",
  language_en: "English",
  language_nl: "Nederlands",
};

const NL: Record<string, string> = {
  pond: "vijver",
  heat_pump: "WARMTEPOMP",
  air_in: "lucht in",
  air_out: "lucht uit",
  water_in: "water in",
  water_out: "water uit",
  evaporator: "verdamper",
  compressor: "compressor",
  heat_exchanger: "warmtewisselaar",
  thermal: "thermisch",
  electrical: "elektrisch",
  gas: "gas",
  liquid: "vloeistof",
  hot_gas: "heet gas",
  suction_gas: "zuiggas",
  pump: "pomp",
  running: "in bedrijf",
  fault: "storing",
  off: "uit",
  low: "laag",
  high: "hoog",
  boost_low: "Boost laag",
  boost: "boost",
  target: "streefwaarde",
  band: "band",
  heating: "verwarmt",
  idle: "rust",
  in_band: "binnen band",
  above_band: "boven band",
  below_band: "onder band",
  next_start: "volgende start",
  next_stop: "volgende stop",
  controlling: "stuurt aan",
  dry_run: "alleen plannen",
  planned_cost: "geplande kosten 24 u",
  planned_energy: "gepland stroomverbruik 24 u",
  expensive_share: "in dure kwartieren",
  cop: "COP",
  heat_loss: "warmteverlies",
  thermal_power: "thermisch vermogen",
  insulation_cover: "isolatiekap",
  control: "warmtepomp aansturen",
  model: "Model",
  cooling_open: "Afkoeling zonder kap",
  cooling_cover: "Afkoeling met kap",
  estimate: "schatting",
  cover_saves: "Kap bespaart",
  heating_low: "opwarmsnelheid laag",
  heating_high: "opwarmsnelheid hoog",
  heating_boost_low: "opwarmsnelheid boost laag",
  heating_boost: "opwarmsnelheid boost",
  prediction_error: "voorspelfout",
  learned: "geleerd",
  efficiency: "Rendement",
  cop_by_lift: "COP per vermogen en ΔT",
  cooling_by_lift: "Afkoeling per ΔT (K/dag)",
  cop_total: "totaal",
  hour_unit: "u",
  lift_explanation: "ΔT = watertemperatuur − buitentemperatuur: hoe ver de warmtepomp de warmte omhoog moet pompen. Hoe kleiner ΔT, hoe hoger de COP.",
  cop_cell_tip: "{hours} {unit} · gemiddelde ΔT {lift} K",
  cop_too_few: "te weinig uren voor de fit",
  plan: "Plan",
  price: "prijs",
  now: "nu",
  known_prices: "bekende prijzen",
  legend_pond: "vijvertemperatuur (voorspeld)",
  legend_measured: "vijvertemperatuur (gemeten)",
  tip_measured: "gemeten",
  tip_predicted: "voorspeld",
  tip_mode: "stand",
  tip_forecast: "verwacht",
  tip_expensive: "duur kwartier",
  tip_solar: "zonne-overschot",
  legend_expensive: "dure kwartieren",
  legend_solar: "zonne-overschot",
  legend_forecast: "verwachte prijzen vanaf",
  no_plan_yet: "Nog geen plan",
  plan_title: "Plan:",
  history_24h: "vijvertemperatuur, afgelopen 24 uur",
  reason_no_pond_temperature: "wacht op de vijvertemperatuur",
  reason_no_plan: "de planner kon geen plan maken",
  reason_unavailable: "de planner is niet beschikbaar",
  reason_other: "wacht op de volgende planningsronde",
  no_device: "Kies een planner-apparaat in de kaarteditor.",
  plan_summary: "Plan: {parts}.",
  device: "Planner-apparaat",
  hours: "Breedte van de plangrafiek (uren, tot de laatste bekende prijs)",
  sections: "Blokken",
  language: "Taal",
  language_auto: "Volg de integratie",
  language_en: "English",
  language_nl: "Nederlands",
};

// Texts of a pool; every other text is the same for both water types.
const EN_POOL: Record<string, string> = {
  pond: "pool",
  legend_pond: "pool temperature (predicted)",
  legend_measured: "pool temperature (measured)",
  history_24h: "pool temperature, last 24 hours",
  reason_no_pond_temperature: "waiting for the pool temperature",
};

const NL_POOL: Record<string, string> = {
  pond: "zwembad",
  legend_pond: "zwembadtemperatuur (voorspeld)",
  legend_measured: "zwembadtemperatuur (gemeten)",
  history_24h: "zwembadtemperatuur, afgelopen 24 uur",
  reason_no_pond_temperature: "wacht op de zwembadtemperatuur",
};

export type WaterType = "pond" | "pool";

/** Anything but "pool" (including a missing attribute of an older integration) is a pond. */
export function waterTypeOf(value: unknown): WaterType {
  return value === "pool" ? "pool" : "pond";
}

export type Localizer = (key: string, args?: Record<string, string | number>) => string;

export function localizer(language: string | undefined, waterType: WaterType = "pond"): Localizer {
  const nl = (language ?? "en").toLowerCase().startsWith("nl");
  const table = nl ? NL : EN;
  const pool = waterType === "pool" ? (nl ? NL_POOL : EN_POOL) : {};
  return (key, args) => {
    let text = pool[key] ?? table[key] ?? EN[key] ?? key;
    for (const [k, v] of Object.entries(args ?? {})) text = text.replace(`{${k}}`, String(v));
    return text;
  };
}

export const LANGUAGES = { en: EN, nl: NL };
export const POOL_TEXTS = { en: EN_POOL, nl: NL_POOL };

const FIXED = ["en", "nl"];

/** The card's language: its own option, else the integration's language option, else the profile language. */
export function cardLanguage(config: CardConfig, plannerLanguage: unknown, profile: string | undefined): string {
  if (config.language && FIXED.includes(config.language)) return config.language;
  if (typeof plannerLanguage === "string" && FIXED.includes(plannerLanguage)) return plannerLanguage;
  return profile ?? "en";
}
