"""Thermal model of the pond.

Per quarter hour (DT = 0.25 h) with mode m in off/low/high/boost/boost_low:

    T[t+1] = T[t] + DT * (gain_m * f(T[t] - T_out[t]) * s * power_m - k * (T[t] - T_out[t]) + offset)

where s is the start factor in the first quarter after the heat pump was off, k depends on the
insulation cover and f is the lift efficiency of ΔT = water − outdoor (1 without a fit, see efficiency.py).
Learning the parameters lives in learning.py. See docs/design/2026-11-17-thermal-model.md and
docs/design/2026-12-05-cop-table.md.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field

from .efficiency import ConstantEfficiency, LiftEfficiency

DT = 0.25  # hours per quarter
MODES = ("off", "low", "high", "boost", "boost_low")
CAPACITY_MODES = ("boost", "boost_low")  # the modes that run on the capacity preset

COVER_DEFAULT_RATIO = 0.6  # k_cover / k_open until k_cover has been learned
# gain_boost / gain_high until boost has been learned: a capacity preset has a lower COP
BOOST_GAIN_RATIO = 0.9
# gain_boost_low / gain_low until boost low has been learned
BOOST_LOW_GAIN_RATIO = 0.9


@dataclass
class ModelParams:
    """Parameters of the thermal model and the prediction of one step."""

    power: dict[str, float] = field(
        default_factory=lambda: {"off": 0.005, "low": 0.39, "high": 0.90, "boost": 1.10, "boost_low": 0.39}
    )
    gain: dict[str, float] = field(
        default_factory=lambda: {
            "off": 0.0,
            "low": 0.30,
            "high": 0.21,
            "boost": 0.21 * BOOST_GAIN_RATIO,
            "boost_low": 0.30 * BOOST_LOW_GAIN_RATIO,
        }
    )
    k_open: float = 0.012
    k_cover: float | None = None
    offset: float = -0.01
    start_factor: float = 0.75
    learned_at: float | None = None
    samples_used: int = 0
    fitted: list[str] = field(default_factory=list)  # modes whose gain has been fitted at least once
    # derived from the COP, not stored
    efficiency: LiftEfficiency = field(default_factory=ConstantEfficiency, compare=False)

    def __post_init__(self) -> None:
        # parameters from before boost existed: boost starts from high
        self.power.setdefault("boost", self.power.get("high", 0.0))
        self.gain.setdefault("boost", self.gain.get("high", 0.0) * BOOST_GAIN_RATIO)
        # parameters from before boost low existed: it starts from low
        self.power.setdefault("boost_low", self.power.get("low", 0.0))
        self.gain.setdefault("boost_low", self.gain.get("low", 0.0) * BOOST_LOW_GAIN_RATIO)

    def k(self, cover: bool) -> float:
        if not cover:
            return self.k_open
        return self.k_cover if self.k_cover is not None else self.k_open * COVER_DEFAULT_RATIO

    def rate(self, mode: str, lift: float | None = None) -> float:
        """Heating rate of a mode in K/h: at the reference lift, or at the given lift (water − outdoor)."""
        rate = self.gain[mode] * self.power[mode]
        return rate if lift is None else rate * self.efficiency.factor(lift)

    def step(
        self, temp: float, mode: str, t_out: float, starting: bool = False, cover: bool = False
    ) -> float:
        """Pond temperature after one quarter hour."""
        heat = self.rate(mode, temp - t_out) * (self.start_factor if starting and mode != "off" else 1.0)
        return temp + DT * (heat - self.k(cover) * (temp - t_out) + self.offset)

    def copy(self) -> ModelParams:
        new = ModelParams.from_dict(self.to_dict())
        new.efficiency = self.efficiency
        return new

    def to_dict(self) -> dict:
        data = asdict(self)
        del data["efficiency"]
        return data

    @classmethod
    def from_dict(cls, data: dict | None) -> ModelParams:
        params = cls()
        if not data:
            return params
        for key, value in data.items():
            if key in ("power", "gain") and isinstance(value, dict):
                getattr(params, key).update({m: float(v) for m, v in value.items() if m in MODES})
            elif key != "efficiency" and hasattr(params, key):
                setattr(params, key, value)
        if "boost" not in (data.get("gain") or {}):
            params.gain["boost"] = params.gain["high"] * BOOST_GAIN_RATIO  # stored before boost existed
        if "boost" not in (data.get("power") or {}):
            params.power["boost"] = ModelParams().power["boost"]
        if "boost_low" not in (data.get("gain") or {}):
            params.gain["boost_low"] = params.gain["low"] * BOOST_LOW_GAIN_RATIO
        if "boost_low" not in (data.get("power") or {}):
            params.power["boost_low"] = params.power["low"]
        return params


def cooling_summary(params: ModelParams, pond: float | None, outdoor: float | None) -> dict:
    """Cooling with and without the insulation cover, for the cooling coefficient sensor.

    The K/day values are the cooling without heating at the current temperatures; they and the saving are
    None without both temperatures or when the pond is not warmer than the outside air.
    """
    k_cover_used = params.k(True)
    summary: dict = {
        "k_open": params.k_open,
        "k_cover": params.k_cover,
        "k_cover_used": k_cover_used,
        "k_cover_learned": params.k_cover is not None,
        "cooling_open_k_day": None,
        "cooling_cover_k_day": None,
        "cover_saving": None,
    }
    if pond is None or outdoor is None or pond <= outdoor:
        return summary
    delta = pond - outdoor
    open_day = 24 * (params.k_open * delta - params.offset)
    cover_day = 24 * (k_cover_used * delta - params.offset)
    summary["cooling_open_k_day"] = open_day
    summary["cooling_cover_k_day"] = cover_day
    if open_day > 0:
        summary["cover_saving"] = 1 - cover_day / open_day
    return summary


@dataclass(frozen=True)
class ModeClassifier:
    """Derives the mode from the mean power of the heat pump and, for boost and boost low, its preset."""

    low_w: float = 150.0  # below: off
    high_w: float = 650.0  # from here: high
    capacity_preset: str | None = None  # the preset of boost and boost low; None: neither

    def mode(self, power_w: float | None, preset: str | None = None) -> str | None:
        if power_w is None:
            return None
        if power_w < self.low_w:
            return "off"
        capacity = self.capacity_preset is not None and preset == self.capacity_preset
        if power_w < self.high_w:
            return "boost_low" if capacity else "low"
        return "boost" if capacity else "high"
