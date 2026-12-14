import pytest
from core.safety import (
    ABOVE_BAND,
    BELOW_BAND,
    FAR_BELOW_BAND,
    MODE_RANK,
    NO_PLAN,
    NO_POND_TEMPERATURE,
    PLAN,
    Decision,
    MismatchTracker,
    SafetyGuard,
    ShortfallTracker,
)
from core.setpoint import FilteredBase, OffsetSetpoint


def decide(guard, pond, plan_mode="off", **kw):
    args = dict(plan_mode=plan_mode, pond=pond, pond_age=0, target=15.0, band=0.25)
    args.update(kw)
    return guard.decide(**args)


def test_plan_is_followed_inside_the_band():
    assert decide(SafetyGuard(), 15.0, "low") == Decision("low", PLAN)


def test_without_a_pond_temperature_the_target_caps_the_setpoint():
    g = SafetyGuard()
    assert decide(g, None, target=14.0).cap == 14.0
    assert decide(g, 15.0).cap is None  # a valid, fresh temperature: no cap


def test_missing_or_stale_pond_temperature_gives_low():
    g = SafetyGuard()
    assert decide(g, None) == Decision("low", NO_POND_TEMPERATURE, cap=15.0)
    assert decide(g, 15.0, pond_age=7 * 3600) == Decision("low", NO_POND_TEMPERATURE, cap=15.0)
    # a sensor that only reports changes may be quiet for hours: that is not missing
    assert decide(g, 15.0, "off", pond_age=3 * 3600) == Decision("off", PLAN)


def test_far_below_gives_high_or_low_when_high_is_not_allowed():
    assert decide(SafetyGuard(), 14.4) == Decision("high", FAR_BELOW_BAND)
    assert decide(SafetyGuard(), 14.4, allow_high=False) == Decision("low", FAR_BELOW_BAND)


def test_below_band_never_lowers_the_plan():
    assert decide(SafetyGuard(), 14.7, "off") == Decision("low", BELOW_BAND)
    assert decide(SafetyGuard(), 14.7, "high") == Decision("high", BELOW_BAND)
    assert decide(SafetyGuard(), 14.7, "high", allow_high=False) == Decision("low", BELOW_BAND)


def test_above_band_gives_off():
    assert decide(SafetyGuard(), 15.3, "high") == Decision("off", ABOVE_BAND)


def test_hysteresis_at_the_lower_limit():
    g = SafetyGuard()
    assert decide(g, 14.74).reason == BELOW_BAND
    assert decide(g, 14.77).reason == BELOW_BAND  # not yet 0.05 K back inside
    assert decide(g, 14.80).reason == PLAN


def test_hysteresis_at_the_upper_and_far_limits():
    g = SafetyGuard()
    assert decide(g, 15.26, "low").reason == ABOVE_BAND
    assert decide(g, 15.22, "low").reason == ABOVE_BAND
    assert decide(g, 15.20, "low").reason == PLAN
    assert decide(g, 14.44).reason == FAR_BELOW_BAND
    assert decide(g, 14.47).reason == FAR_BELOW_BAND
    assert decide(g, 14.50).reason == BELOW_BAND


def test_no_plan_acts_as_thermostat():
    g = SafetyGuard()
    assert decide(g, 14.9, None) == Decision("low", NO_PLAN)
    assert decide(g, 15.2, None) == Decision("off", NO_PLAN)
    assert decide(g, 15.05, None, previous="low") == Decision("low", NO_PLAN)


@pytest.mark.parametrize(
    ("mode", "inlet", "pond", "expected"),
    [
        ("low", 14.4, 15.0, 14),
        ("low", 14.5, 15.0, 15),
        ("high", 14.0, 15.0, 15),
        ("off", 14.0, 15.0, 12),
        ("low", None, 15.3, 15),
        ("off", 8.0, 8.0, 7),  # clamped to the minimum
    ],
)
def test_offset_setpoint(mode, inlet, pond, expected):
    assert OffsetSetpoint().setpoint(mode, inlet, pond, min_temp=7, max_temp=60, step=1) == expected


def test_start_offset_while_not_running():
    sp = OffsetSetpoint()
    # inlet 14: a stopped heat pump only starts on 16 (measured on the reference heat pump)
    assert sp.setpoint("low", 14.0, 14.6, 7, 60, 1, running=False) == 16
    assert sp.setpoint("high", 14.0, 14.6, 7, 60, 1, running=False) == 16
    assert sp.setpoint("off", 14.0, 14.6, 7, 60, 1, running=False) == 12
    assert sp.setpoint("low", 14.0, 14.6, 7, 60, 1, running=True) == 14
    # the start offset never lowers the mode's setpoint
    assert (
        OffsetSetpoint({"off": -2, "low": 0, "high": 3, "start": 2}).setpoint(
            "high", 14.0, 14.6, 7, 60, 1, False
        )
        == 17
    )
    # without a start offset nothing changes
    assert OffsetSetpoint({"off": -2, "low": 0, "high": 1}).setpoint("low", 14.0, 14.6, 7, 60, 1, False) == 14


def test_offset_setpoint_half_degree_step_and_custom_offsets():
    sp = OffsetSetpoint({"off": -3, "low": 0.5, "high": 2})
    assert sp.setpoint("low", 14.3, 15.0, 7, 60, 0.5) == 15.0
    assert sp.setpoint("off", 14.3, 15.0, 7, 60, 0.5) == 11.5


def test_mismatch_after_grace_and_repair_after_two_hours():
    m = MismatchTracker()
    m.applied("low", 0)
    assert m.observe("off", 600) == (False, False)  # still starting up
    assert m.observe("off", 1800) == (True, False)
    assert m.observe("off", 1800 + 5399) == (True, False)
    assert m.observe("off", 1800 + 5400) == (True, True)
    assert m.observe("low", 9000) == (False, False)  # follows again
    assert m.observe("high", 9100) == (False, False)  # high while low was asked is fine


def test_mismatch_resets_on_new_mode_and_without_data():
    m = MismatchTracker()
    assert m.observe("off", 0) == (False, False)
    m.applied("off", 0)
    assert m.observe(None, 5000) == (False, False)
    m.applied("low", 100)
    assert m.observe("off", 1000) == (False, False)


def test_far_below_gives_boost_when_available():
    assert decide(SafetyGuard(), 14.4, allow_capacity=True) == Decision("boost", FAR_BELOW_BAND)
    assert decide(SafetyGuard(), 14.4, allow_capacity=True, allow_high=False) == Decision(
        "low", FAR_BELOW_BAND
    )


def test_below_band_keeps_boost_only_when_available():
    assert decide(SafetyGuard(), 14.7, "boost", allow_capacity=True) == Decision("boost", BELOW_BAND)
    assert decide(SafetyGuard(), 14.7, "boost") == Decision("high", BELOW_BAND)
    assert decide(SafetyGuard(), 15.0, "boost", allow_capacity=True) == Decision("boost", PLAN)


def test_below_band_keeps_boost_low_and_far_below_never_gives_it():
    assert decide(SafetyGuard(), 14.7, "boost_low", allow_capacity=True) == Decision("boost_low", BELOW_BAND)
    assert decide(SafetyGuard(), 14.7, "boost_low", allow_capacity=True, allow_high=False) == Decision(
        "boost_low", BELOW_BAND
    )
    assert decide(SafetyGuard(), 14.7, "boost_low") == Decision("low", BELOW_BAND)  # without presets
    assert decide(SafetyGuard(), 15.0, "boost_low", allow_capacity=True) == Decision("boost_low", PLAN)
    for kw in ({}, {"allow_capacity": True}, {"allow_capacity": True, "allow_high": False}):
        assert decide(SafetyGuard(), 14.4, "boost_low", **kw).mode != "boost_low"
    assert MODE_RANK["boost_low"] == MODE_RANK["low"]


def test_boost_low_setpoint_uses_its_own_offset_and_the_start_offset():
    s = OffsetSetpoint()
    assert s.setpoint("boost_low", 14.0, 14.0, 7, 35, 1) == 14.0
    assert s.setpoint("boost_low", 14.0, 14.0, 7, 35, 1, running=False) == 16.0
    assert OffsetSetpoint({"boost_low": 1.0, "boost": 2}).setpoint("boost_low", 14.0, 14.0, 7, 35, 1) == 15.0


def test_shortfall_counts_boost_on_low_power_also_when_measured_as_boost_low():
    t = ShortfallTracker(settle=0, count=1)
    t.applied("boost", 0)
    assert t.observe("boost_low", 10) == (True, False)


def test_boost_setpoint_uses_its_own_offset_and_the_start_offset():
    s = OffsetSetpoint()
    assert s.setpoint("boost", 14.0, 14.0, 7, 35, 1) == 15.0
    assert s.setpoint("boost", 14.0, 14.0, 7, 35, 1, running=False) == 16.0
    assert OffsetSetpoint({"boost": 2}).setpoint("boost", 14.0, 14.0, 7, 35, 1) == 16.0


def feed(base, readings):
    for t, value in readings:
        base.add(t, value)


def test_filtered_base_ignores_a_flipping_reading():
    b = FilteredBase()
    # 14 for 60 % and 15 for 40 % of every 5 minutes: mean 14.4
    readings = [(i * 300 + off, v) for i in range(6) for off, v in ((0, 14), (180, 15))]
    feed(b, readings)
    assert b.base(1800, 1.0) == 14.0
    feed(b, [(1800, 14), (1980, 15), (2100, 14), (2280, 15)])
    assert b.base(2400, 1.0) == 14.0


def test_filtered_base_follows_a_steady_rise_once():
    b = FilteredBase()
    b.add(0, 14.0)
    assert b.base(1000, 1.0) == 14.0
    b.add(1000, 15.3)
    assert b.base(1200, 1.0) == 14.0  # mean is still below 14.7
    assert b.base(2000, 1.0) == 15.0
    assert b.base(2100, 1.0) == 15.0


def test_filtered_base_uses_the_last_reading_with_little_data():
    b = FilteredBase()
    assert b.mean(0) is None and b.base(0, 1.0) is None
    feed(b, [(0, 14.0), (100, 15.0)])
    assert b.mean(200) == 15.0
    assert b.base(200, 1.0) == 15.0


def test_filtered_base_rounds_to_half_steps():
    b = FilteredBase()
    b.add(0, 14.0)
    assert b.base(600, 0.5) == 14.0
    b.add(700, 14.6)
    assert b.base(1000, 0.5) == 14.0  # mean 14.2: within half a step plus hysteresis
    assert b.base(1600, 0.5) == 14.5


def test_shortfall_needs_the_settle_time_and_two_observations():
    s = ShortfallTracker()
    s.applied("high", 0)
    assert s.observe("low", 600) == (False, False)  # still settling
    assert s.observe("low", 1200) == (False, False)  # first observation
    assert s.observe("low", 2100) == (True, False)
    assert s.since == 2100
    assert s.observe("high", 3000) == (False, False)  # reaches high power: over
    assert s.since is None


def test_shortfall_counts_boost_but_not_off_or_low_mode():
    s = ShortfallTracker()
    s.applied("boost", 0)
    s.observe("low", 1300)
    assert s.observe("low", 2200) == (True, False)
    assert s.observe("off", 3100) == (False, False)  # defrosting or stopped: not a shortfall
    s.applied("low", 3200)
    assert s.observe("low", 9000) == (False, False)
    s.applied("high", 9100)
    s.observe("low", 11000)
    assert s.observe("low", 11900) == (True, False)
    s.applied("low", 12000)  # changing the mode resets
    assert s.since is None and s.observe("low", 20000) == (False, False)


def test_shortfall_raises_a_repair_after_two_hours():
    s = ShortfallTracker()
    s.applied("high", 0)
    s.observe("low", 1200)
    assert s.observe("low", 2000) == (True, False)
    assert s.observe("low", 2000 + 7199) == (True, False)
    assert s.observe("low", 2000 + 7200) == (True, True)


def test_above_band_at_the_ceiling_not_at_the_band_edge():
    g = SafetyGuard()
    assert decide(g, 15.3, "low", ceiling=15.5) == Decision("low", PLAN)
    assert decide(g, 15.51, "low", ceiling=15.5) == Decision("off", ABOVE_BAND)
    assert decide(g, 15.47, "low", ceiling=15.5).reason == ABOVE_BAND  # hysteresis below the ceiling
    assert decide(g, 15.45, "low", ceiling=15.5).reason == PLAN


def test_ceiling_below_the_band_edge_is_ignored():
    assert decide(SafetyGuard(), 15.2, "low", ceiling=15.0) == Decision("low", PLAN)
