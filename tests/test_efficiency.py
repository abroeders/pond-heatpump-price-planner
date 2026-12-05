import math

import pytest
from core.cop import CopResult
from core.efficiency import (
    BETA_MAX,
    ConstantEfficiency,
    LinearEfficiency,
    combine_efficiency,
    fit_efficiency,
)


def result(cells):
    """cells: {(bin, level): (cop, hours, mean lift)}"""
    return CopResult(
        None,
        sum(h for _, h, _ in cells.values()),
        by_cell={c: v[0] for c, v in cells.items()},
        hours_by_cell={c: v[1] for c, v in cells.items()},
        lift_by_cell={c: v[2] for c, v in cells.items()},
    )


def synthetic(beta, levels=None, hours=30.0):
    levels = levels or {"low": 4.0, "high": 3.0}
    temps = {"<5": 2.0, "5-10": 7.5, "10-15": 12.5, ">=15": 17.0}  # mean lift per bin
    return result(
        {
            (b, m): (a * math.exp(-beta * (t - 5.0)), hours, t)
            for m, a in levels.items()
            for b, t in temps.items()
        }
    )


def test_fit_recovers_beta_with_mode_levels():
    fit = fit_efficiency(synthetic(0.03), "flow")
    assert fit is not None
    assert fit.beta == pytest.approx(0.03, abs=1e-9)
    assert fit.lift_lo == pytest.approx(0.0) and fit.lift_hi == pytest.approx(19.0)
    assert fit.source == "flow" and fit.hours == pytest.approx(240.0)


def test_mode_mix_does_not_overestimate_beta():
    # cold cells only in high (low COP by mode), warm cells only in low: the flat COP per mode means no slope
    cells = {
        ("<5", "high"): (3.0, 30.0, 2.0),
        ("5-10", "high"): (3.0, 30.0, 7.5),
        ("10-15", "low"): (4.0, 30.0, 12.5),
        (">=15", "low"): (4.0, 30.0, 17.0),
    }
    fit = fit_efficiency(result(cells), "pond")
    assert fit is not None and fit.beta == pytest.approx(0.0, abs=1e-9)


def test_too_little_data_gives_none():
    assert fit_efficiency(None, "flow") is None
    short = synthetic(0.03, hours=11.0)  # below MIN_CELL_HOURS
    assert fit_efficiency(short, "flow") is None
    enough = result({("<5", "low"): (3.0, 30.0, 2.0), ("5-10", "low"): (3.2, 30.0, 7.5)})
    assert fit_efficiency(enough, "flow") is not None
    thin = result({("<5", "low"): (3.0, 20.0, 2.0), ("5-10", "low"): (3.2, 20.0, 7.5)})  # 40 h < 48
    assert fit_efficiency(thin, "flow") is None
    close = result({("<5", "low"): (3.0, 30.0, 4.0), ("5-10", "low"): (3.2, 30.0, 6.0)})  # 2 K apart
    assert fit_efficiency(close, "flow") is None
    one_bin_per_mode = result({("<5", "low"): (3.0, 60.0, 2.0), ("5-10", "high"): (3.2, 60.0, 12.0)})
    assert fit_efficiency(one_bin_per_mode, "flow") is None


def test_beta_is_clamped():
    assert fit_efficiency(synthetic(0.2), "flow").beta == BETA_MAX
    assert fit_efficiency(synthetic(-0.02), "flow").beta == 0.0


def test_factor_clamps_and_is_flat_outside_the_range():
    eff = LinearEfficiency(beta=0.03, lift_lo=0.0, lift_hi=19.0)
    assert eff.factor(5.0) == 1.0
    assert eff.factor(15.0) == pytest.approx(0.7)
    assert eff.factor(-20.0) == eff.factor(0.0) == pytest.approx(1.15)
    assert eff.factor(40.0) == eff.factor(19.0) == 0.6
    steep = LinearEfficiency(beta=0.04, lift_lo=-50.0, lift_hi=50.0)
    assert steep.factor(50.0) == 0.6 and steep.factor(-50.0) == 1.4


def test_combine_methods():
    flow = LinearEfficiency(0.02, lift_lo=0.0, lift_hi=18.0, hours=100.0, source="flow")
    pond = LinearEfficiency(0.04, lift_lo=-2.0, lift_hi=15.0, hours=300.0, source="pond")
    assert combine_efficiency("flow", flow, pond) is flow
    assert combine_efficiency("pond", flow, pond) is pond
    assert combine_efficiency("pond", flow, None).factor(0.0) == 1.0
    avg = combine_efficiency("average", flow, pond)
    assert avg.beta == pytest.approx(0.035) and avg.lift_lo == -2.0 and avg.lift_hi == 18.0
    assert combine_efficiency("average", flow, None) is flow
    assert isinstance(combine_efficiency("average", None, None), ConstantEfficiency)
    with pytest.raises(ValueError):
        combine_efficiency("other", flow, pond)
