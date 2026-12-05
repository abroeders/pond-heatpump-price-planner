import pytest

from core.cooling import cooling_by_lift
from core.model import ModelParams


def test_cooling_by_lift_follows_newton_per_class():
    p = ModelParams(k_open=0.012, offset=0.01)
    table = cooling_by_lift(p)
    assert list(table) == ["<5", "5-10", "10-15", ">=15"]
    assert table["5-10"]["lift"] == 7.5
    assert table["5-10"]["open"] == pytest.approx(24 * (0.012 * 7.5 - 0.01))
    assert table["10-15"]["cover"] == pytest.approx(24 * (0.0072 * 12.5 - 0.01))  # k_open × 0.6 until learned
    assert table["5-10"]["saving"] == pytest.approx(1 - table["5-10"]["cover"] / table["5-10"]["open"])


def test_cooling_by_lift_uses_the_learned_cover_and_may_gain_heat():
    p = ModelParams(k_open=0.012, k_cover=0.005, offset=0.1)
    table = cooling_by_lift(p)
    assert table[">=15"]["cover"] == pytest.approx(24 * (0.005 * 17.5 - 0.1))
    # the offset outweighs the cooling at a small ΔT: the pond gains heat and there is no saving to show
    assert table["<5"]["open"] < 0 and table["<5"]["saving"] is None
