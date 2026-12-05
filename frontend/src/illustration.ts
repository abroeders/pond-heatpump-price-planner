// The heat pump illustration: pond or pool, circulation pump, heat pump with refrigerant circuit, power cord.

import { css, nothing, svg, type TemplateResult } from "lit";
import type { Localizer } from "./localize";
import type { IllustrationModel } from "./viewmodel";

const WAVE_TOP = `M-98 394 q20 -7 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`;
const WAVE_BACK = `M-98 400 q20 5 40 0 ${"t40 0 ".repeat(19)}V458 H-98 Z`;

function label(x: number, y: number, text: string | null, cls = "label", anchor = "start", extra = "") {
  return text === null ? nothing : svg`<text x=${x} y=${y} class=${cls} text-anchor=${anchor} style=${extra}>${text}</text>`;
}

function pond() {
  return svg`
    <path d="M60 380 H580 V450 Q580 460 570 460 H70 Q60 460 60 450 Z" class="tub"/>
    <clipPath id="phpc-tub"><path d="M61 381 H579 V450 Q579 459 570 459 H70 Q61 459 61 450 Z"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${WAVE_TOP}/><path class="wave2" d=${WAVE_BACK}/>
      ${koi()}
    </g>`;
}

// A koi swimming through the pond: head at the origin, tail to the right; scaled and moved by CSS.
function koi() {
  return svg`
    <g class="koi" transform="translate(150 436) scale(0.2)">
      <path class="koi-body" d="M0 0 C 14 -52 110 -66 200 -26 L 262 -52 L 246 0 L 262 52 L 200 26 C 110 66 14 52 0 0 Z"/>
      <path class="koi-patch" d="M70 -46 C 100 -52 140 -44 160 -30 C 140 -10 100 -10 76 -22 Z"/>
      <path class="koi-patch" d="M150 24 C 170 20 190 22 200 26 C 186 40 164 42 150 24 Z"/>
      <path class="koi-fin" d="M96 -54 C 120 -78 160 -74 180 -36 C 150 -46 124 -52 96 -54 Z"/>
      <circle cx="38" cy="-14" r="7" fill="#111"/>
    </g>`;
}

function pool() {
  return svg`
    <rect x="60" y="380" width="520" height="80" class="tub"/>
    <clipPath id="phpc-tub"><rect x="61" y="381" width="518" height="78"/></clipPath>
    <g clip-path="url(#phpc-tub)">
      <path class="wave" d=${WAVE_TOP}/><path class="wave2" d=${WAVE_BACK}/>
    </g>
    <g class="ring" transform="translate(190 394)">
      <ellipse rx="20" ry="8" class="ring-band"/><ellipse rx="20" ry="8" class="ring-stripes"/>
    </g>
    <path d="M52 376 H588" class="tiles"/>
    <g class="ladder">
      <path d="M490 440 V372 Q490 362 500 362"/><path d="M504 440 V372 Q504 362 514 362"/>
      <path d="M490 392 H504 M490 408 H504 M490 424 H504"/>
    </g>`;
}

export function illustration(m: IllustrationModel, t: Localizer): TemplateResult {
  const on = (flag: boolean) => (flag ? "on" : "");
  return svg`
  <svg viewBox="0 0 640 480" role="img" aria-label=${t("heat_pump")} class="illustration">
    <g class="air ${on(m.fan)}">
      <path d="M40 122 H160"/><path d="M40 142 H160"/><path d="M472 122 H600"/><path d="M472 142 H600"/>
    </g>
    <polygon points="160,116 172,132 160,148" class="arrow"/>
    <polygon points="600,116 612,132 600,148" class="arrow"/>
    ${label(40, 104, m.airIn === null ? null : t("air_in"))}
    ${label(40, 170, m.airIn, "value")}
    ${label(520, 104, m.airOut === null ? null : t("air_out"))}
    ${label(520, 170, m.airOut, "value")}

    <g class="legend" transform="translate(40 210)">
      <line x1="0" y1="0" x2="18" y2="0" class="hotgas-line"/><text x="24" y="4">${t("hot_gas")}</text>
      <line x1="0" y1="16" x2="18" y2="16" class="liquid-line"/><text x="24" y="20">${t("liquid")}</text>
      <line x1="0" y1="32" x2="18" y2="32" class="suction-line"/><text x="24" y="36">${t("suction_gas")}</text>
    </g>

    <rect class="housing" x="176" y="40" width="288" height="240" rx="14"/>
    <text x="192" y="58" class="label">${t("heat_pump")}</text>
    ${m.mode === null ? nothing : svg`
      <rect class="badge ${m.mode}" x=${m.mode === "boost_low" ? 386 : 398} y="48" width=${m.mode === "boost_low" ? 78 : 54} height="22" rx="11"/>
      <text x="425" y="64" class="badge-text" text-anchor="middle">${t(m.mode).toUpperCase()}</text>`}

    <rect class="hx" x="252" y="196" width="136" height="48" rx="8"/>
    <polyline class="coil" points="366,206 350,230 334,206 318,230 302,206 286,230 274,206"/>
    <text x="320" y="190" class="label" text-anchor="middle">${t("heat_exchanger")}</text>
    ${label(320, 258, m.thermal === null ? null : t("thermal"), "label", "middle")}
    ${label(320, 274, m.thermal, "small", "middle")}

    <g class="refrigerant ${on(m.compressor)}">
      <path class="rpipe" d="M196 86 V74 H378 V86"/><path class="rflow suction" d="M196 86 V74 H378 V86"/>
      <path class="rpipe" d="M404 122 H420 V206 H366"/><path class="rflow hotgas" d="M404 122 H420 V206 H366"/>
      <path class="rpipe" d="M274 206 H262 V188 H196 V178"/><path class="rflow liquid" d="M274 206 H262 V188 H196 V178"/>
    </g>
    <g transform="translate(228 188)" class="valve">
      <polygon points="-9,-7 -9,7 0,0"/><polygon points="9,-7 9,7 0,0"/>
    </g>
    ${label(424, 150, m.gas === null ? null : t("gas"), "label hot")}
    ${label(424, 166, m.gas, "tiny hot")}
    ${label(246, 208, m.liquid === null ? null : t("liquid"), "label warmtext", "end")}
    ${label(246, 223, m.liquid, "small warmtext", "end")}

    <rect class="evaporator" x="188" y="86" width="16" height="92" rx="3"/>
    <path class="fins" d="M188 98 H204 M188 110 H204 M188 122 H204 M188 134 H204 M188 146 H204 M188 158 H204 M188 170 H204"/>
    <text transform="translate(214 132) rotate(-90)" class="tiny-label" text-anchor="middle">${t("evaporator")}</text>

    <circle class="fan-ring" cx="274" cy="132" r="48"/>
    <g class="fan ${on(m.fan)}">
      <path d="M274 132 C274 104 291 89 304 95 C298 112 285 123 274 132 Z"/>
      <path d="M274 132 C302 132 317 149 311 162 C294 156 283 143 274 132 Z"/>
      <path d="M274 132 C274 160 257 175 244 169 C250 152 263 141 274 132 Z"/>
      <path d="M274 132 C246 132 231 115 237 102 C254 108 265 121 274 132 Z"/>
      <circle cx="274" cy="132" r="7" class="hub"/>
    </g>

    <rect class="comp-body" x="352" y="86" width="52" height="72" rx="10"/>
    <rect class="cylinder" x="363" y="98" width="30" height="48" rx="3"/>
    <g class="piston ${on(m.compressor)}">
      <rect x="365" y="126" width="26" height="10" rx="2" class="piston-head"/>
      <rect x="375" y="136" width="6" height="12" class="piston-rod"/>
    </g>
    <text x="378" y="172" class="label" text-anchor="middle">${t("compressor")}</text>

    ${m.electrical === null ? nothing : svg`
      <path class="cord" d="M464 250 C496 250 512 272 548 270"/>
      <rect x="546" y="262" width="16" height="16" rx="3" class="plug"/>
      <rect x="562" y="266" width="6" height="2.5" class="pin"/><rect x="562" y="271.5" width="6" height="2.5" class="pin"/>
      <rect x="570" y="248" width="44" height="44" rx="8" class="socket"/>
      <circle cx="592" cy="270" r="13" class="socket-face"/>
      <circle cx="586" cy="270" r="2.5" class="hole"/><circle cx="598" cy="270" r="2.5" class="hole"/>
      <text x="592" y="308" class="label" text-anchor="middle">${t("electrical")}</text>
      <text x="592" y="324" class="value" text-anchor="middle">${m.electrical}</text>`}

    <g class="water ${on(m.flow)}">
      <path class="pipe" d="M100 380 V312 H230 V236 H252"/><path class="flow cold" d="M100 380 V312 H230 V236 H252"/>
      <path class="pipe" d="M388 236 H410 V312 H540 V380"/><path class="flow warm" d="M388 236 H410 V312 H540 V380"/>
    </g>
    <polygon points="533,366 547,366 540,380" class="warm-arrow"/>
    ${label(242, 300, m.waterIn === null ? null : t("water_in"))}
    ${label(242, 318, m.waterIn, "value")}
    ${label(398, 300, m.waterOut === null ? null : t("water_out"), "label", "end")}
    ${label(398, 318, m.waterOut, "value", "end")}

    <g class="pump ${m.pump}" transform="translate(160 312)">
      <circle class="pump-body" r="20"/><polygon class="pump-tri" points="-11,-15 -11,15 17,0"/>
    </g>
    <text x="160" y="348" class="label" text-anchor="middle">${t("pump")} · ${t(m.pump)}</text>
    ${label(160, 364, m.pumpText, "small", "middle")}

    ${m.waterType === "pool" ? pool() : pond()}
    <text x="320" y="438" class="label" text-anchor="middle">${t("pond")}</text>
    ${label(320, 422, m.pond, "pond-temp", "middle")}
  </svg>`;
}

export const illustrationStyles = css`
  .illustration { width: 100%; height: auto; display: block; font-family: var(--ha-font-family-body, Roboto, sans-serif); }
  .label { font-size: 11px; fill: var(--secondary-text-color); }
  .tiny-label { font-size: 10px; fill: var(--secondary-text-color); }
  .value { font-size: 15px; font-weight: 600; fill: var(--primary-text-color); }
  .small { font-size: 13px; font-weight: 600; fill: var(--primary-text-color); }
  .tiny { font-size: 12px; font-weight: 600; }
  .hot { fill: #c62828; }
  .warmtext { fill: #e65100; }
  .pond-temp { font-size: 22px; font-weight: 700; fill: #0d47a1; }
  .housing { fill: var(--secondary-background-color, #eceff1); stroke: #90a4ae; stroke-width: 2; }
  .badge { fill: #9e9e9e; } .badge.low { fill: #1e88e5; } .badge.high { fill: #ef6c00; } .badge.boost_low { fill: #8e24aa; } .badge.boost { fill: #c62828; }
  .badge-text { font-size: 12px; font-weight: 700; fill: #fff; }
  .arrow { fill: #b0bec5; } .warm-arrow { fill: #ff8a65; }
  .air path { fill: none; stroke: #b0bec5; stroke-width: 2; stroke-dasharray: 6 6; }
  .pipe { fill: none; stroke: #90a4ae; stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
  .flow { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 10 14; }
  .cold { stroke: #42a5f5; } .warm { stroke: #ff8a65; }
  .rpipe { fill: none; stroke: #cfd8dc; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  .rflow { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 6 8; }
  .hotgas, .hotgas-line { stroke: #e53935; } .liquid, .liquid-line { stroke: #fb8c00; } .suction, .suction-line { stroke: #7e57c2; }
  .legend line { stroke-width: 3; } .legend text { font-size: 10px; fill: var(--secondary-text-color); }
  .valve polygon { fill: #fb8c00; }
  .hx { fill: #fff3e0; stroke: #fb8c00; stroke-width: 2; }
  .coil { fill: none; stroke: #e53935; stroke-width: 3; stroke-linejoin: round; }
  .evaporator { fill: #ede7f6; stroke: #7e57c2; stroke-width: 2; } .fins { stroke: #b39ddb; stroke-width: 1.5; }
  .fan-ring { fill: var(--card-background-color, #fff); stroke: #90a4ae; stroke-width: 2; }
  .fan path { fill: #78909c; } .hub { fill: #546e7a; }
  .fan { transform-origin: 274px 132px; transform-box: view-box; }
  .comp-body { fill: var(--card-background-color, #fff); stroke: #90a4ae; stroke-width: 2; }
  .cylinder { fill: #ffe0b2; stroke: #fb8c00; stroke-width: 1.5; }
  .piston-head { fill: #fb8c00; } .piston-rod { fill: #ef6c00; }
  .cord { fill: none; stroke: var(--primary-text-color); stroke-width: 3; stroke-linecap: round; }
  .plug { fill: #616161; } .pin { fill: #9e9e9e; } .socket { fill: #fafafa; stroke: #9e9e9e; stroke-width: 2; }
  .socket-face { fill: #eee; stroke: #bdbdbd; stroke-width: 1.5; } .hole { fill: #616161; }
  .pump .pump-body { stroke-width: 2.5; }
  .pump.running .pump-body { fill: #e8f5e9; stroke: #43a047; } .pump.running .pump-tri { fill: #43a047; }
  .pump.fault .pump-body { fill: #ffebee; stroke: #e53935; } .pump.fault .pump-tri { fill: #e53935; }
  .pump.off .pump-body { fill: #f5f5f5; stroke: #9e9e9e; } .pump.off .pump-tri { fill: #9e9e9e; }
  .tub { fill: #e3f2fd; stroke: #64b5f6; stroke-width: 2; }
  .tiles { fill: none; stroke: #4dd0e1; stroke-width: 8; stroke-dasharray: 11 2; }
  .ladder path { fill: none; stroke: #b0bec5; stroke-width: 3; stroke-linecap: round; }
  .wave { fill: #90caf9; opacity: 0.8; } .wave2 { fill: #64b5f6; opacity: 0.25; }

  .air.on path, .water.on .flow, .refrigerant.on .rflow { animation: flow 1.2s linear infinite; }
  .refrigerant.on .rflow { animation-duration: 0.9s; }
  .fan.on { animation: spin 0.9s linear infinite; }
  .piston.on { animation: pump 0.6s ease-in-out infinite; }
  .wave { animation: wave 8s linear infinite reverse; }
  .wave2 { animation: wave 12s linear infinite; }
  .koi { opacity: 0.85; animation: koi 26s ease-in-out infinite; }
  .ring { animation: ring 3.2s ease-in-out infinite; }
  .ring-band { fill: none; stroke: #fff; stroke-width: 9; }
  .ring-stripes { fill: none; stroke: #e53935; stroke-width: 9; stroke-dasharray: 12 12; }
  .koi-body { fill: #f57c00; } .koi-patch { fill: #fff; } .koi-fin { fill: #e65100; }
  @keyframes flow { to { stroke-dashoffset: -48; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pump { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
  @keyframes ring {
    0%, 100% { transform: translate(190px, 393px) rotate(-4deg); }
    50% { transform: translate(196px, 397px) rotate(4deg); }
  }
  @keyframes koi {
    0% { transform: translate(500px, 436px) scale(0.2); }
    23% { transform: translate(310px, 428px) scale(0.2); }
    46% { transform: translate(110px, 434px) scale(0.2); }
    50% { transform: translate(110px, 434px) scale(-0.2, 0.2); }
    73% { transform: translate(300px, 442px) scale(-0.2, 0.2); }
    96% { transform: translate(500px, 436px) scale(-0.2, 0.2); }
    100% { transform: translate(500px, 436px) scale(0.2); }
  }
  @keyframes wave { from { transform: translateX(0); } to { transform: translateX(80px); } }
  @media (prefers-reduced-motion: reduce) {
    .air path, .flow, .rflow, .fan, .piston, .wave, .wave2, .koi, .ring { animation: none !important; }
  }
`;
