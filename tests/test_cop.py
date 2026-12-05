import math
import random

import pytest
from conftest import TZ, epoch
from core.cop import (
    CopBucket,
    CopResult,
    FlowAccumulator,
    LossFit,
    LossSelection,
    _summarize,
    backfill_bucket_presets,
    capacity_kwh_per_k,
    combine,
    cop_flow,
    cop_pond,
    fit_loss,
    heat_loss_w_per_k,
    loss_hours,
    model_check,
    outlet_offset,
    select_loss,
    thermal_power_w,
)
from core.learning import Hour, hourly
from core.model import ModeClassifier, ModelParams
from core.samples import QUARTER, Sample

H = 3600.0


def test_capacity_heat_loss_and_thermal_power():
    c = capacity_kwh_per_k(21)
    assert c == pytest.approx(24.423)
    p = ModelParams()
    assert heat_loss_w_per_k(p, False, c) == pytest.approx(0.012 * c * 1000)
    assert heat_loss_w_per_k(p, True, c) == pytest.approx(0.012 * 0.6 * c * 1000)
    assert thermal_power_w(p, "low", c) == pytest.approx(0.30 * 0.39 * c * 1000)
    assert thermal_power_w(p, "off", c) == 0
    assert capacity_kwh_per_k(None) is None and heat_loss_w_per_k(p, False, None) is None


def test_accumulator_skips_settling_time_and_idle():
    acc = FlowAccumulator(run_threshold_w=100, settle_s=1200)
    acc.update(0, power=5, t_in=14, t_out=14)
    acc.update(600, power=400, t_out=15)  # start at 10 min
    (b,) = acc.close_hour(H)
    # counted from 600 + 1200 = 1800 to 3600: half an hour
    assert b.seconds == pytest.approx(1800)
    assert b.heat_per_flow_kwh == pytest.approx(1.163 * 1 * 0.5)
    assert b.elec_kwh == pytest.approx(0.4 * 0.5)  # power integrated: no energy counter
    assert b.power_w == pytest.approx(400)


def test_accumulator_uses_energy_counter_and_ignores_reset():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14, t_out=15, energy=100.0)
    acc.update(1800, energy=100.3)  # 0.3 kWh in the first half hour, all counted
    acc.update(2700, power=5)  # stops: the rest of the counter increase is only partly counted
    acc.update(3600, energy=100.5)
    (b,) = acc.close_hour(3600)
    assert b.elec_kwh == pytest.approx(0.3 + 0.2 * 900 / 1800)
    acc.update(3700, power=400, energy=0.0)  # counter reset
    acc.update(5400, energy=0.2)
    (b2,) = acc.close_hour(2 * H)
    assert b2.elec_kwh == pytest.approx(0.2)


def test_accumulator_needs_both_water_temperatures():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14)
    acc.update(1800, power=400)
    assert acc.close_hour(H)[0].seconds == 0


def test_late_timer_keeps_the_finished_hour():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14, t_out=15)
    (b,) = acc.close_hour(H + 1)  # the hourly timer runs at hh:00:01
    assert b.t == 0 and b.seconds == pytest.approx(H)
    assert acc.close_hour(2 * H + 1)[0].seconds == pytest.approx(H)


def test_update_after_the_hour_keeps_the_finished_hour():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14, t_out=15)
    acc.update(H + 0.5, power=410)  # a sensor update just after the hour, before the timer
    (b,) = acc.close_hour(H + 1)
    assert b.t == 0 and b.seconds == pytest.approx(H)


def test_one_update_crossing_several_hours_keeps_them_all():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14, t_out=15)
    acc.update(3 * H + 60, power=400)
    assert [b.t for b in acc.close_hour(3 * H + 61)] == [0, H, 2 * H]
    assert acc.close_hour(3 * H + 62) == []


def test_bucket_roundtrip():
    b = CopBucket(3600, 1800, 0.5, 0.2, 400 * 1800, 5 * 1800, 1800)
    assert CopBucket.from_list(b.to_list()) == b
    assert b.outdoor == 5 and b.hours == 0.5


def test_bucket_lift_from_water_minus_outdoor_pond_preferred_over_inlet():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=500, t_in=12, t_out=14, outdoor=5)
    acc.update(1800, pond=13)
    acc.update(3600, power=0)
    (b,) = acc.close_hour(3600)
    assert b.lift_s == 3600 and b.lift == pytest.approx((7 * 1800 + 8 * 1800) / 3600)
    assert CopBucket.from_list(b.to_list()) == b


def test_old_bucket_lift_falls_back_to_pond_minus_outdoor_and_loads_without_lift():
    row = [3600, 1800, 0.5, 0.2, 400 * 1800, 5 * 1800, 1800, 0, 0, 14 * 1800, 1800, 0, 0, 0]
    b = CopBucket.from_list(row)
    assert b.lift_s == 0 and b.lift == pytest.approx(9.0)
    assert CopBucket.from_list(row[:5] + [0, 0] + row[7:]).lift is None  # outdoor unknown
    assert CopBucket.from_list(row[:7]).lift is None


def test_old_bucket_list_loads_without_sums():
    b = CopBucket.from_list([3600, 1800, 0.5, 0.2, 400 * 1800, 5 * 1800, 1800])
    assert not b.has_sums and b.out_ks == 0 and b.cal_s == 0
    assert cop_flow([b], 3.0, 2 * H, min_hours=0, inlet="heat_pump").cop == pytest.approx(0.5 * 3 / 0.2)
    assert cop_flow([b], 3.0, 2 * H, min_hours=0, inlet="pond").hours == 0  # cannot use the pond


def test_calibration_starts_30_minutes_after_a_stop():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=400, t_in=14, t_out=15, pond=14.6)
    acc.update(600, power=5)  # stops
    acc.update(1800, t_out=14)
    (b,) = acc.close_hour(H)
    assert b.cal_s == pytest.approx(H - 600 - 1800)  # from 2400 s
    assert b.cal_ks == pytest.approx(0.6 * b.cal_s)
    assert b.seconds == pytest.approx(600)
    assert b.out_ks == pytest.approx(15 * 600) and b.pond_ks == pytest.approx(14.6 * 600)


def test_no_calibration_without_flow_or_pond_and_after_start_up_only_later():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=5, t_out=14)  # start-up with the heat pump off: wait 30 minutes
    acc.update(2400, pond=14.5)  # pond known only from 40 min
    acc.update(3000, circulation=False)  # no flow from 50 min
    (b,) = acc.close_hour(H)
    assert b.cal_s == pytest.approx(600)
    acc.update(H + 600, circulation=True)
    (b2,) = acc.close_hour(2 * H)
    assert b2.cal_s == pytest.approx(H - 600)


def test_outlet_offset_learned_manual_and_none():
    b = CopBucket(0, cal_s=1800, cal_ks=0.28 * 1800)
    learned = outlet_offset([b], H, None)
    assert learned.source == "learned" and learned.offset == pytest.approx(0.28) and learned.hours == 0.5
    assert outlet_offset([b], H, 0.3).offset == 0.3 and outlet_offset([b], H, 0.3).source == "manual"
    assert outlet_offset([b], 30 * 86400, None).source == "none"  # outside the 21 days


def test_pond_inlet_and_learned_offset_recover_the_cop_from_biased_sensors():
    """Whole-degree sensors as on the W'eau: the inlet stays at 14 and the outlet reads 0.28 K low."""
    rng = random.Random(3)
    cop, flow = 4.5, 2.75
    true_dt = cop * 0.4 / (flow * 1.163)
    acc = FlowAccumulator(settle_s=1200)
    buckets = []
    for i in range(21 * 96):
        t = i * QUARTER
        buckets += acc.close_hour(t)
        on = (i % 96) < 72  # 18 h a day on, 6 h off
        pond = 14.6 + 0.05 * math.sin(i / 20)
        t_out = pond + (true_dt if on else 0) - 0.28 + rng.uniform(-0.5, 0.5)
        acc.update(t, power=400 if on else 5, t_in=14, t_out=round(t_out), pond=round(pond / 0.06) * 0.06)
    now = 21 * 86400
    offset = outlet_offset(buckets, now, None)
    assert offset.offset == pytest.approx(0.28, abs=0.05) and offset.hours > 50
    raw = cop_flow(buckets, flow, now, window_days=21)
    fixed = cop_flow(buckets, flow, now, window_days=21, inlet="pond", offset=offset.offset)
    assert raw.cop > 1.3 * cop  # the stuck inlet overestimates
    assert fixed.cop == pytest.approx(cop, rel=0.05)


def synthetic_buckets(days: int, cop: float, flow: float, quantum: float, seed: int = 2):
    """Running 12 h a day at 400 W; the true ΔT gives the COP; water temperatures quantised."""
    rng = random.Random(seed)
    true_dt = cop * 0.4 / (flow * 1.163)
    acc = FlowAccumulator(settle_s=0)
    out = []
    for i in range(days * 96):
        t = i * QUARTER
        out += acc.close_hour(t)
        on = (i % 96) < 48
        t_in = 14 + 0.3 * math.sin(i / 10) + rng.uniform(-0.5, 0.5)
        t_out = t_in + (true_dt if on else 0)
        acc.update(
            t,
            power=400 if on else 5,
            t_in=round(t_in / quantum) * quantum,
            t_out=round(t_out / quantum) * quantum,
            outdoor=8.0,
        )
    return out


def test_flow_method_recovers_cop_over_two_weeks_but_not_per_day():
    buckets = synthetic_buckets(14, cop=5.0, flow=3.0, quantum=1.0)
    now = 14 * 86400
    res = cop_flow(buckets, 3.0, now, window_days=14)
    assert res.cop == pytest.approx(5.0, rel=0.05)
    assert res.by_lift["5-10"] == pytest.approx(5.0, rel=0.05)
    daily = [cop_flow(buckets, 3.0, (d + 1) * 86400, window_days=1, min_hours=1).cop for d in range(14)]
    assert max(abs(c / 5.0 - 1) for c in daily) > 0.3  # why there is no daily COP
    assert cop_flow(buckets, None, now) is None


def reference_hours(reference):
    rows = [r for r in reference if r["t"] < epoch("2026-11-17T00:00:00+01:00")]
    samples = [Sample(r["t"], r["pond"], r["outdoor"], r["power_w"]) for r in rows]
    return rows, hourly(samples, TZ, ModeClassifier())


def test_reference_flow_method(reference):
    rows, _ = reference_hours(reference)
    acc, buckets = FlowAccumulator(), []
    for r in rows:
        buckets += acc.close_hour(r["t"])
        acc.update(r["t"], power=r["power_w"], t_in=r["water_in"], t_out=r["water_out"], outdoor=r["air_in"])
    res = cop_flow(buckets, 3.0, rows[-1]["t"] + QUARTER, window_days=40)
    assert res.cop == pytest.approx(5.3, abs=0.2)
    assert 1.3 < res.by_power["low"] / res.by_power["high"] < 1.7


def test_reference_pond_method(reference):
    rows, hours = reference_hours(reference)
    now = rows[-1]["t"] + QUARTER
    capacity = capacity_kwh_per_k(21)
    loss = fit_loss(hours, capacity, now, days=40)
    assert loss is not None and 0.1 < loss.b_kw_per_k < 0.4
    assert loss.fitted_at == now and loss.capacity == capacity
    assert loss_hours(hours, now, days=40) == loss.hours
    res = cop_pond(hours, loss, capacity, now, window_days=40)
    assert res.cop == pytest.approx(5.5, abs=0.3)
    assert 1.3 < res.by_power["low"] / res.by_power["high"] < 1.7


def test_fit_loss_needs_off_hours_and_pond_needs_inputs():
    assert fit_loss([], 24.4, 0) is None
    assert cop_pond([], None, 24.4, 0) is None
    assert cop_pond([], LossFit(0.6, 0.2, 100), None, 0) is None


def test_model_check():
    params = ModelParams()  # ratio 0.30 / 0.21 = 1.43
    close = CopResult(5.0, 100, by_power={"low": 6.9, "high": 4.7})
    far = CopResult(5.0, 100, by_power={"low": 6.0, "high": 5.9})
    assert model_check(params, close) is None
    assert model_check(params, far) is not None
    assert model_check(params, close, far) is None  # one method agrees
    assert model_check(params, None) is None


def test_combine_methods():
    flow = CopResult(5.4, 400, by_lift={"<5": 5.0, "5-10": None}, by_power={"low": 7.0, "high": 4.6})
    pond = CopResult(5.6, 700, by_lift={"<5": None, "5-10": 5.4}, by_power={"low": 6.8, "high": 5.0})
    assert combine("flow", flow, pond) is flow
    assert combine("pond", flow, pond) is pond
    avg = combine("average", flow, pond)
    assert avg.cop == pytest.approx(5.5)
    assert avg.by_lift == {"<5": 5.0, "5-10": 5.4}  # the method with a value fills the gap
    assert avg.by_power["low"] == pytest.approx(6.9) and avg.by_power["high"] == pytest.approx(4.8)
    assert combine("average", None, pond) is pond
    assert combine("average", None, None) is None
    with pytest.raises(ValueError):
        combine("other", flow, pond)


def level_buckets(level_w: float, capacity_share: float, hours: int = 30, t0: float = 0.0):
    """Counted hours at one mean power with a share of the time on the capacity preset."""
    return [
        CopBucket(t0 + i * H, H, 0.5, 0.4, level_w * H, capacity_s=capacity_share * H, has_sums=0.0)
        for i in range(hours)
    ]


def test_flow_method_has_four_levels_with_hours():
    buckets = (
        level_buckets(400, 0.0, t0=0)
        + level_buckets(900, 0.0, t0=100 * H)
        + level_buckets(450, 0.9, t0=200 * H)
        + level_buckets(1100, 0.8, t0=300 * H)
    )
    res = cop_flow(buckets, 3.0, 400 * H, window_days=30)
    assert list(res.by_power) == ["low", "high", "boost_low", "boost"]
    assert all(res.hours_by_power[k] == 30 for k in res.by_power)
    assert all(v == pytest.approx(0.5 * 3 / 0.4) for v in res.by_power.values())


def test_a_bucket_counts_as_capacity_only_when_mostly_on_the_capacity_preset():
    buckets = level_buckets(450, 0.5) + level_buckets(450, 0.51, t0=100 * H)  # exactly half is not mostly
    res = cop_flow(buckets, 3.0, 200 * H, window_days=30)
    assert res.hours_by_power["low"] == 30 and res.hours_by_power["boost_low"] == 30
    assert res.hours_by_power["high"] == res.hours_by_power["boost"] == 0
    assert res.by_power["high"] is None and res.by_power["boost"] is None  # too few hours


def test_bucket_without_capacity_s_counts_as_efficient():
    row = CopBucket(0, H, 0.5, 0.4, 450 * H, 0, 0).to_list()[:13]  # stored before #64
    old = CopBucket.from_list(row)
    assert old.capacity_s == 0
    res = cop_flow([old], 3.0, 2 * H, min_hours=0)
    assert res.hours_by_power["low"] == 1 and res.hours_by_power["boost_low"] == 0


def test_bucket_roundtrip_keeps_capacity_s():
    b = CopBucket(3600, 1800, 0.5, 0.2, 400 * 1800, 5 * 1800, 1800, capacity_s=900)
    assert CopBucket.from_list(b.to_list()) == b


def test_accumulator_counts_the_time_on_the_capacity_preset():
    acc = FlowAccumulator(settle_s=0)
    acc.update(0, power=500, t_in=10, t_out=14, capacity=False)
    acc.update(1200, capacity=True)
    acc.update(3000, capacity=False)
    (b,) = acc.close_hour(2 * H)[:1]
    assert b.seconds == 3600 and b.capacity_s == 1800


def hour_on(mode: str, t: float) -> Hour:
    """A running hour in one mode (0.5 kWh) that warms the pond by 0.1 K/h."""
    w = {m: 0.0 for m in ("low", "high", "boost", "boost_low")}
    w[mode] = 0.5
    return Hour(t, 15.0, 5.0, dict(w), False, 12, slope=0.1, w=w, w_delta=10.0)


def test_pond_method_level_is_the_mode_with_the_largest_share():
    modes = ("low", "high", "boost_low", "boost")
    hours = [hour_on(m, (i * 4 + j) * H) for j, m in enumerate(modes) for i in range(30)]
    res = cop_pond(hours, LossFit(0.6, 0.2, 100), 24.4, 1000 * H, window_days=100)
    assert list(res.by_power) == ["low", "high", "boost_low", "boost"]
    assert all(res.hours_by_power[m] == 30 for m in modes)
    assert all(res.by_power[m] is not None for m in modes)
    assert fit_loss(hours, 24.4, 1000 * H, min_hours=1) is None  # every mode counts as running


def test_backfill_fills_capacity_s_from_the_preset_of_the_samples_once():
    quarters = [
        Sample(i * QUARTER, 15, 5, 500, preset="quick" if i in (0, 1, 2) else "quiet") for i in range(4)
    ] + [Sample(H + i * QUARTER, 15, 5, 500) for i in range(4)]  # second hour: no preset known
    buckets = [CopBucket(0, 1800), CopBucket(H, 1800), CopBucket(2 * H, 1800), CopBucket(0, 0)]
    assert backfill_bucket_presets(buckets, quarters, "quick") == 1
    assert buckets[0].capacity_s == pytest.approx(1800 * 3 / 4)
    assert buckets[1].capacity_s == 0 and buckets[2].capacity_s == 0 and buckets[3].capacity_s == 0
    assert backfill_bucket_presets(buckets, quarters, "quick") == 0  # a bucket that has a value keeps it


def test_cells_keep_bin_level_hours_and_lift():
    rows = [
        (30.0, 10.0, 15.0, "<5", "low", 2.0),
        (30.0, 10.0, 15.0, "<5", "low", 4.0),
        (20.0, 10.0, 6.0, "<5", "high", 3.0),
        (40.0, 10.0, 20.0, "5-10", "low", None),
    ]
    r = _summarize(rows, 1.0)
    assert r.by_cell[("<5", "low")] == pytest.approx(3.0)
    assert r.hours_by_cell[("<5", "low")] == 30.0
    assert r.lift_by_cell[("<5", "low")] == pytest.approx(3.0)
    assert r.by_cell[("<5", "high")] is None  # under MIN_CELL_HOURS
    assert r.raw_by_cell[("<5", "high")] == pytest.approx(2.0)  # the COP of any cell with electricity
    assert r.by_cell[("5-10", "low")] == pytest.approx(4.0) and r.lift_by_cell[("5-10", "low")] is None
    assert r.by_lift["<5"] is not None  # existing keys unchanged


def test_combine_keeps_cells_of_both():
    a = _summarize([(30.0, 10.0, 15.0, "<5", "low", 2.0)], 1.0)
    b = _summarize([(40.0, 10.0, 20.0, "<5", "low", 4.0)], 1.0)
    c = combine("average", a, b)
    assert c.by_cell[("<5", "low")] == pytest.approx(3.5)
    assert c.hours_by_cell[("<5", "low")] == 20.0
    assert c.lift_by_cell[("<5", "low")] == pytest.approx(3.0)
    assert c.raw_by_cell[("<5", "low")] == pytest.approx(3.5)


def test_loss_fit_roundtrip_and_malformed_data():
    fit = LossFit(0.6, 0.2, 100, 1000.0, 24.4)
    assert LossFit.from_dict(fit.to_dict()) == fit
    assert LossFit.from_dict({"a_kw": 0.6, "b_kw_per_k": 0.2, "hours": 100}) == LossFit(0.6, 0.2, 100)
    assert LossFit.from_dict(None) is None
    assert LossFit.from_dict([1, 2, 3]) is None
    assert LossFit.from_dict({"b_kw_per_k": 0.2, "hours": 100}) is None
    assert LossFit.from_dict({"a_kw": "x", "b_kw_per_k": 0.2, "hours": 100}) is None


def test_select_loss_prefers_fresh_then_stored_then_none():
    fresh = LossFit(0.5, 0.2, 60, 2000.0, 24.4)
    stored = LossFit(0.6, 0.3, 90, 1000.0, 24.4)
    assert select_loss(fresh, stored, 24.4, 60) == LossSelection(fresh, "fresh", 60, 48)
    sel = select_loss(None, stored, 24.4, 10)
    assert sel.source == "stored" and sel.fit == stored
    sel = select_loss(None, None, 24.4, 10, hours_needed=40)
    assert sel.source == "none" and sel.fit is None and sel.hours == 10 and sel.hours_needed == 40


def test_stored_loss_is_rescaled_to_the_current_capacity():
    stored = LossFit(0.6, 0.3, 90, 1000.0, 20.0)
    fit = select_loss(None, stored, 30.0, 10).fit
    assert fit.a_kw == pytest.approx(0.9) and fit.b_kw_per_k == pytest.approx(0.45)
    assert fit.capacity == 30.0 and fit.hours == 90 and fit.fitted_at == 1000.0
    assert select_loss(None, stored, 20.0, 10).fit == stored
    no_capacity = LossFit(0.6, 0.3, 90, 1000.0, None)
    assert select_loss(None, no_capacity, 30.0, 10).fit == no_capacity
