import time

import numpy as np
import pytest
from core.costs import EnergyCosts
from core.efficiency import ConstantEfficiency, LinearEfficiency
from core.model import ModelParams
from core.planner import DynamicProgrammingPlanner, PlanRequest, _preset_change

N = 144


def request(price, outdoor=10.0, **kw):
    defaults = dict(start=0.0, pond=15.0, mode_now="off", target=15.0, band=0.25, params=ModelParams())
    defaults.update(kw)
    costs = price if isinstance(price, EnergyCosts) else EnergyCosts(price)
    out = outdoor if isinstance(outdoor, list) else [outdoor] * len(costs.price)
    return PlanRequest(outdoor=out, costs=costs, **defaults)


def plan(price, **kw):
    return DynamicProgrammingPlanner().make_plan(request(price, **kw))


def block_price(base=0.30, high=0.60, block=range(40, 52)):
    price = [base] * N
    for q in block:
        price[q] = high
    return price


def test_preheats_before_an_expensive_block_and_stays_in_band():
    p = plan(block_price())
    assert all(m == "off" for m in p.modes[40:52])
    assert any(m != "off" for m in p.modes[28:40])
    assert min(p.temps) >= 14.75 and max(p.temps) <= 15.25
    assert p.expensive_share < 0.05


def test_no_preheating_when_low_cannot_keep_up():
    # at 5 °C low mode barely covers the loss: heating in the block is the cheapest option
    p = plan(block_price(), outdoor=5.0)
    assert any(m != "off" for m in p.modes[40:52])


def test_high_only_with_a_large_price_ratio():
    flat = plan([0.30] * N)
    assert "high" not in flat.modes
    price = [0.10] * 8 + [0.60] * (N - 8)  # cheap start, then 6x as expensive
    assert "high" in plan(price, pond=14.9).modes[:8]
    assert "high" not in plan(price, pond=14.9, allow_high=False).modes


def test_start_penalty_reduces_starts():
    rng = np.random.default_rng(3)
    price = list(0.30 + 0.15 * rng.random(N))
    free = plan(price, start_penalty=0.0)
    costly = plan(price, start_penalty=0.5)
    assert costly.starts <= free.starts
    assert costly.starts <= 2


def test_soft_band_heats_immediately_when_far_below():
    p = plan([0.30] * N, pond=13.5)
    assert p.modes[0] != "off" and all(m != "off" for m in p.modes[:8])
    assert p.temps[7] > 13.5


def test_solar_surplus_moves_heating_into_sunny_quarters():
    price = [0.30] * N
    surplus = [0.0] * N
    for q in range(44, 60):
        surplus[q] = 1.0
    costs = EnergyCosts(price, feed_in=[0.05] * N, surplus_kw=surplus)
    p = plan(costs)
    assert sum(m != "off" for m in p.modes[44:60]) >= 12
    same = plan(EnergyCosts(price, feed_in=price, surplus_kw=surplus))  # net metering: no effect
    assert same.modes == plan(price).modes


def test_expensive_surcharge_avoids_expensive_quarters():
    rng = np.random.default_rng(5)
    price = list(0.25 + 0.20 * rng.random(N))
    plain = plan(EnergyCosts(price), outdoor=7.0)
    avoid = plan(EnergyCosts(price, expensive_surcharge=1.0), outdoor=7.0)
    assert avoid.expensive_share <= plain.expensive_share
    assert avoid.expensive_share < 0.05


def test_plan_summary_fields():
    p = plan(block_price())
    assert len(p.modes) == len(p.temps) == len(p.prices) == N
    assert p.mode == p.modes[0]
    assert p.energy_kwh == pytest.approx(sum(ModelParams().power[m] * 0.25 for m in p.modes[:96]))
    if p.next_start is not None:
        assert p.modes[int(p.next_start // 900)] != "off"


def test_runtime_per_plan():
    req = request(block_price())
    planner = DynamicProgrammingPlanner()
    t0 = time.perf_counter()
    for _ in range(5):
        planner.make_plan(req)
    assert (time.perf_counter() - t0) / 5 < 0.1  # 50 ms on a desktop; margin for CI runners


def test_empty_request_raises():
    with pytest.raises(ValueError):
        plan([])


def test_boost_only_when_allowed():
    cold = plan([0.30] * N, outdoor=-8.0, pond=14.6)
    assert "boost" not in cold.modes
    assert (
        "boost" not in plan([0.30] * N, outdoor=-8.0, pond=14.6, allow_capacity=True, allow_high=False).modes
    )


def test_no_capacity_modes_without_allow_capacity():
    price = block_price()
    for outdoor in (-8.0, 5.0):
        p = plan(price, outdoor=outdoor, pond=14.6)
        assert not {"boost", "boost_low"} & set(p.modes)


def test_boost_low_is_never_chosen_with_default_parameters():
    # dominated by low: same power, lower gain
    rng = np.random.default_rng(7)
    price = list(0.30 + 0.3 * rng.random(N))
    for outdoor in (-4.0, 5.0, 10.0):
        assert "boost_low" not in plan(price, outdoor=outdoor, allow_capacity=True).modes


BETTER_BOOST_LOW = ModelParams(
    power={"off": 0.005, "low": 0.39, "high": 0.90, "boost": 1.10, "boost_low": 0.39},
    gain={"off": 0.0, "low": 0.30, "high": 0.21, "boost": 0.19, "boost_low": 0.36},
)


def test_boost_low_is_chosen_when_it_is_cheaper_per_kelvin():
    p = plan(block_price(), params=BETTER_BOOST_LOW, allow_capacity=True)
    assert "boost_low" in p.modes
    assert "low" not in p.modes
    assert min(p.temps) >= 14.75


def test_boost_low_does_not_depend_on_allow_high():
    p = plan(block_price(), params=BETTER_BOOST_LOW, allow_capacity=True, allow_high=False)
    assert "boost_low" in p.modes and "boost" not in p.modes and "high" not in p.modes


def test_preset_penalty_applies_to_low_and_boost_low_but_not_between_boost_low_and_boost():
    for prev, mode, expected in (
        ("low", "boost_low", True),
        ("boost_low", "high", True),
        ("high", "boost_low", True),
        ("low", "boost", True),
        ("boost", "high", True),
        ("boost_low", "boost", False),
        ("boost", "boost_low", False),
        ("low", "high", False),
        ("off", "boost_low", False),
        ("boost_low", "off", False),
    ):
        assert _preset_change(prev, mode) is expected, (prev, mode)


def test_start_straight_into_boost_low_is_allowed_with_the_start_factor():
    p = plan([0.30] * 8, params=BETTER_BOOST_LOW, allow_capacity=True, pond=14.9, outdoor=5.0)
    assert p.modes[0] == "boost_low"
    assert p.starts == 1


def test_boost_when_high_cannot_keep_the_pond_in_the_band():
    # at -8 °C high (0.19 K/h) cannot cover the loss (k · 23 K ≈ 0.28 K/h); boost (0.36 K/h) can
    params = ModelParams(
        power={"off": 0.005, "low": 0.39, "high": 0.90, "boost": 1.20},
        gain={"off": 0.0, "low": 0.30, "high": 0.21, "boost": 0.30},
    )
    without = plan([0.30] * N, outdoor=-8.0, params=params)
    with_boost = plan([0.30] * N, outdoor=-8.0, params=params, allow_capacity=True)
    assert min(without.temps) < 14.75
    assert "boost" in with_boost.modes
    assert min(with_boost.temps) >= 14.75


def test_no_boost_when_high_is_enough():
    p = plan([0.30] * N, outdoor=8.0, allow_capacity=True)
    assert "boost" not in p.modes


def test_preset_penalty_limits_switching_between_presets():
    rng = np.random.default_rng(5)
    price = list(0.30 + 0.2 * rng.random(N))
    params = ModelParams(
        power={"off": 0.005, "low": 0.39, "high": 0.90, "boost": 1.20},
        gain={"off": 0.0, "low": 0.30, "high": 0.21, "boost": 0.30},
    )

    def changes(p):
        pairs = zip(p.modes, p.modes[1:], strict=False)
        return sum(_preset_change(a, b) for a, b in pairs)

    free = plan(price, outdoor=-8.0, params=params, allow_capacity=True, preset_penalty=0.0)
    costly = plan(price, outdoor=-8.0, params=params, allow_capacity=True, preset_penalty=1.0)
    assert changes(costly) <= changes(free)
    assert changes(costly) <= 2


def test_overshoot_stores_heat_above_the_band_before_an_expensive_block():
    price = [0.30] * 48 + [0.60] * 48 + [0.30] * 48
    same = plan(price)
    over = plan(price, overshoot=2.0)
    assert max(same.temps) <= 15.25
    assert max(over.temps) > 15.25 + 0.02
    assert max(over.temps) <= 15.5
    assert sum(m != "off" for m in over.modes[48:96]) < sum(m != "off" for m in same.modes[48:96])


def test_overshoot_1_is_todays_behaviour():
    price = block_price()
    assert plan(price, overshoot=1.0).modes == plan(price).modes


def test_overshoot_not_used_with_flat_prices_unless_it_saves_a_start():
    assert max(plan([0.30] * N, overshoot=2.0, start_penalty=0.0).temps) <= 15.25
    # with a start penalty, a longer run above the band may replace a start
    assert max(plan([0.30] * N, overshoot=2.0).temps) <= 15.5


def test_overshoot_does_not_fill_up_at_the_end_of_the_horizon():
    price = [0.30] * (N - 8) + [0.10] * 8  # cheap at the very end, nothing expensive after
    p = plan(price, overshoot=2.0)
    assert max(p.temps[-8:]) <= 15.25


def test_ceiling():
    assert request([0.3], overshoot=2.0).ceiling == pytest.approx(15.5)
    assert request([0.3], overshoot=0.5).ceiling == pytest.approx(15.25)


def test_constant_efficiency_gives_the_same_plan():
    price = block_price()
    outdoor = [4.0 + 8.0 * (q % 48 >= 24) for q in range(N)]
    base = plan(price, outdoor=outdoor)
    constant = plan(price, outdoor=outdoor, params=ModelParams(efficiency=ConstantEfficiency()))
    assert constant.modes == base.modes and constant.temps == base.temps and constant.cost == base.cost


def test_prefers_warmer_quarters_at_equal_prices():
    outdoor = [4.0 if (q // 12) % 2 == 0 else 14.0 for q in range(N)]
    params = ModelParams(efficiency=LinearEfficiency(beta=0.04, lift_lo=-5.0, lift_hi=15.0))
    p = plan([0.30] * N, outdoor=outdoor, params=params)
    cold = sum(m != "off" for q, m in enumerate(p.modes) if outdoor[q] < 10)
    warm = sum(m != "off" for q, m in enumerate(p.modes) if outdoor[q] > 10)
    assert warm > 1.5 * cold
    assert min(p.temps) >= 14.7


def test_prefers_quarters_with_colder_water_at_the_same_outdoor_temperature():
    params = ModelParams(efficiency=LinearEfficiency(beta=0.04, lift_lo=-10.0, lift_hi=30.0))
    p = plan([0.30] * N, outdoor=10.0, band=1.0, params=params)
    starts = [p.temps[q - 1] for q in range(1, N) if p.modes[q] != "off" and p.modes[q - 1] == "off"]
    assert starts and np.mean(starts) < np.mean(p.temps)


def test_state_dependent_rates_match_step():
    params = ModelParams(efficiency=LinearEfficiency(beta=0.04, lift_lo=-10.0, lift_hi=30.0))
    outdoor = [4.0 + 8.0 * (q % 48 >= 24) for q in range(N)]
    p = plan(block_price(), outdoor=outdoor, params=params)
    temp, prev = 15.0, "off"
    for q, mode in enumerate(p.modes):
        temp = params.step(temp, mode, outdoor[q], starting=(prev == "off" and mode != "off"))
        assert p.temps[q] == pytest.approx(temp)
        prev = mode
