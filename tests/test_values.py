import math
from zoneinfo import ZoneInfo

import pytest
from core.prices import DictListParser, parse_intervals
from core.safety import NO_POND_TEMPERATURE
from core.values import finite_float


@pytest.mark.parametrize("value", ["nan", "NaN", "inf", "-inf", float("nan"), float("inf"), "x", None, ""])
def test_non_finite_or_invalid_values_are_missing(value):
    assert finite_float(value) is None


@pytest.mark.parametrize(("value", "expected"), [("14.9", 14.9), (15, 15.0), ("-3", -3.0), (" 7.5 ", 7.5)])
def test_numbers_are_read(value, expected):
    assert finite_float(value) == expected
    assert math.isfinite(finite_float(value))


def test_non_finite_prices_are_dropped():
    rows = [{"start": 0, "end": 3600, "value": float("nan")}, {"start": 3600, "end": 7200, "value": 0.3}]
    iv = parse_intervals({"raw_today": rows}, ZoneInfo("UTC"), (DictListParser(),))
    assert [i.value for i in iv] == [0.3]


def test_a_missing_value_gives_the_capped_fallback_not_the_plan():
    from core.safety import SafetyGuard

    d = SafetyGuard().decide(plan_mode="high", pond=finite_float("nan"), pond_age=0, target=15.0, band=0.25)
    assert (d.mode, d.reason, d.cap) == ("low", NO_POND_TEMPERATURE, 15.0)
