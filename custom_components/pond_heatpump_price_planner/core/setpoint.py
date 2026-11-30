"""Turning a mode into a setpoint for the heat pump.

A strategy, so heat pumps that are controlled differently can get their own implementation.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Protocol

DEFAULT_OFFSETS = {"off": -2, "low": 0, "high": 1, "boost": 1, "boost_low": 0, "start": 2}
HEATING = ("low", "high", "boost", "boost_low")


class SetpointStrategy(Protocol):
    def setpoint(
        self,
        mode: str,
        inlet: float | None,
        pond: float,
        min_temp: float,
        max_temp: float,
        step: float,
        running: bool = True,
    ) -> float: ...


def _round_to_step(value: float, step: float) -> float:
    step = step or 1.0
    return math.floor(value / step + 0.5) * step


@dataclass
class FilteredBase:
    """The inlet temperature as a stable base for the setpoint.

    Many sensors report whole degrees and flip between two values. The base is the time-weighted mean over a
    window and only moves when the mean is clearly past the rounding boundary (hysteresis).
    See docs/design/2026-11-29-stable-high-power.md §3.
    """

    window_s: float = 900.0
    min_s: float = 300.0  # with less data than this the last reading is used
    hysteresis: float = 0.2  # K, on top of half a step
    _readings: list[tuple[float, float]] = field(default_factory=list)
    _base: float | None = None

    def add(self, t: float, value: float) -> None:
        self._readings.append((t, value))
        # keep the reading that was already valid at the start of the window
        cutoff = t - self.window_s
        while len(self._readings) > 1 and self._readings[1][0] <= cutoff:
            self._readings.pop(0)

    def mean(self, now: float) -> float | None:
        if not self._readings:
            return None
        start = max(now - self.window_s, self._readings[0][0])
        if now - start < self.min_s:
            return self._readings[-1][1]
        total = 0.0
        for i, (t, value) in enumerate(self._readings):
            end = self._readings[i + 1][0] if i + 1 < len(self._readings) else now
            total += value * max(0.0, min(end, now) - max(t, start))
        return total / (now - start)

    def base(self, now: float, step: float) -> float | None:
        mean = self.mean(now)
        if mean is None:
            return None
        if self._base is None or abs(mean - self._base) >= (step or 1.0) / 2 + self.hysteresis:
            self._base = _round_to_step(mean, step)
        return self._base


@dataclass(frozen=True)
class OffsetSetpoint:
    """Setpoint = rounded inlet temperature (or pond temperature) + offset of the mode, within the limits.

    A stopped heat pump does not start on the low (or high) setpoint: it needs a higher one. While it is not
    running, the heating modes use the start offset (at least the mode's offset); once it runs, the mode's
    offset.
    """

    offsets: Mapping[str, float] = field(default_factory=lambda: dict(DEFAULT_OFFSETS))

    def setpoint(
        self,
        mode: str,
        inlet: float | None,
        pond: float,
        min_temp: float,
        max_temp: float,
        step: float,
        running: bool = True,
    ) -> float:
        base = _round_to_step(inlet if inlet is not None else pond, step)
        offset = self.offsets[mode]
        if mode in HEATING and not running and "start" in self.offsets:
            offset = max(offset, self.offsets["start"])
        value = _round_to_step(base + offset, step)
        return min(max(value, min_temp), max_temp)
