import pytest
from core.efficiency import LinearEfficiency
from core.model import CAPACITY_MODES, DT, MODES, ModeClassifier, ModelParams, cooling_summary


def test_step_matches_hand_calculation():
    p = ModelParams()
    assert p.step(15.0, "low", 5.0) == pytest.approx(15.0 + DT * (0.30 * 0.39 - 0.012 * 10 - 0.01))
    starting = p.step(15.0, "low", 5.0, starting=True)
    assert starting == pytest.approx(15.0 + DT * (0.75 * 0.30 * 0.39 - 0.012 * 10 - 0.01))
    assert p.step(15.0, "off", 5.0, starting=True) == pytest.approx(15.0 + DT * (-0.12 - 0.01))


def test_cover_uses_default_ratio_until_learned():
    p = ModelParams()
    assert p.k(True) == pytest.approx(0.012 * 0.6)
    p.k_cover = 0.004
    assert p.k(True) == 0.004 and p.k(False) == 0.012


def test_params_roundtrip_copy_and_partial_dict():
    p = ModelParams(k_cover=0.004)
    assert ModelParams.from_dict(p.to_dict()) == p
    c = p.copy()
    c.gain["low"] = 1.0
    assert p.gain["low"] == 0.30  # copy is independent
    q = ModelParams.from_dict({"gain": {"low": 0.3}, "unknown": 1})
    assert q.gain["low"] == 0.3 and q.gain["high"] == 0.21


def test_mode_classifier():
    c = ModeClassifier()
    assert c.mode(None) is None
    assert c.mode(5) == "off"
    assert c.mode(390) == "low"
    assert c.mode(900) == "high"
    assert ModeClassifier(low_w=500, high_w=1000).mode(900) == "low"


def test_boost_parameters_default_to_high():
    p = ModelParams(power={"off": 0.0, "low": 0.4, "high": 0.9}, gain={"off": 0.0, "low": 0.3, "high": 0.2})
    assert p.power["boost"] == 0.9 and p.gain["boost"] == pytest.approx(0.18)
    old = ModelParams.from_dict({"gain": {"low": 0.3, "high": 0.15}, "power": {"high": 0.95}})
    assert old.gain["boost"] == pytest.approx(0.135)  # stored before boost existed: boost starts from high
    assert old.power["boost"] == 1.10
    assert ModelParams.from_dict(old.to_dict()) == old


def test_boost_low_parameters_default_to_low_and_old_parameters_load():
    p = ModelParams(power={"off": 0.0, "low": 0.4, "high": 0.9}, gain={"off": 0.0, "low": 0.3, "high": 0.2})
    assert p.power["boost_low"] == 0.4 and p.gain["boost_low"] == pytest.approx(0.27)
    old = ModelParams.from_dict({"gain": {"low": 0.2, "high": 0.15, "boost": 0.1}, "power": {"low": 0.5}})
    assert old.gain["boost_low"] == pytest.approx(0.18) and old.power["boost_low"] == 0.5
    assert old.gain["boost"] == 0.1  # stored values stay
    assert ModelParams.from_dict(old.to_dict()) == old
    assert MODES[:4] == ("off", "low", "high", "boost") and CAPACITY_MODES == ("boost", "boost_low")


def test_mode_classifier_boost_needs_the_capacity_preset():
    c = ModeClassifier(capacity_preset="quick_heat")
    assert c.mode(1100, "quick_heat") == "boost"
    assert c.mode(1100, "quiet_heat") == "high"
    assert c.mode(1100) == "high"  # unknown preset: the efficient one
    assert c.mode(390, "quick_heat") == "boost_low"
    assert c.mode(649, "quick_heat") == "boost_low" and c.mode(650, "quick_heat") == "boost"
    assert c.mode(390, "quiet_heat") == "low" and c.mode(390) == "low"
    assert c.mode(5, "quick_heat") == "off"
    assert ModeClassifier().mode(1100, "quick_heat") == "high"  # no capacity preset configured
    assert ModeClassifier().mode(390, "quick_heat") == "low"


def test_cooling_summary_with_and_without_the_cover():
    p = ModelParams(k_open=0.012, offset=-0.01)
    s = cooling_summary(p, 15.0, 5.0)
    assert s["k_open"] == 0.012 and s["k_cover"] is None and not s["k_cover_learned"]
    assert s["k_cover_used"] == pytest.approx(0.0072)  # k_open × 0.6 until learned
    assert s["cooling_open_k_day"] == pytest.approx(24 * (0.012 * 10 + 0.01))
    assert s["cooling_cover_k_day"] == pytest.approx(24 * (0.0072 * 10 + 0.01))
    assert s["cover_saving"] == pytest.approx(1 - s["cooling_cover_k_day"] / s["cooling_open_k_day"])
    p.k_cover = 0.005
    learned = cooling_summary(p, 15.0, 5.0)
    assert learned["k_cover_learned"] and learned["k_cover_used"] == 0.005
    assert learned["cover_saving"] > s["cover_saving"]


def test_cooling_summary_without_cooling_to_show():
    for pond, outdoor in ((None, 5.0), (15.0, None), (15.0, 15.0), (10.0, 15.0)):
        s = cooling_summary(ModelParams(), pond, outdoor)
        assert s["cooling_open_k_day"] is s["cooling_cover_k_day"] is s["cover_saving"] is None
        assert s["k_open"] == 0.012


def test_rate_and_step_with_efficiency():
    p = ModelParams()
    for mode in MODES:
        assert p.rate(mode, 3.0) == p.rate(mode)
    f = LinearEfficiency(beta=0.03, lift_lo=0.0, lift_hi=20.0)
    q = ModelParams(efficiency=f)
    assert q.rate("low") == p.rate("low")
    assert q.rate("low", 11.0) == pytest.approx(p.rate("low") * f.factor(11.0))
    assert q.step(15.0, "low", 4.0) == pytest.approx(15.0 + DT * (0.30 * 0.39 * 0.82 - 0.012 * 11 - 0.01))
    assert q.step(15.0, "off", 4.0) == p.step(15.0, "off", 4.0)


def test_efficiency_is_not_stored_but_kept_by_copy():
    f = LinearEfficiency(beta=0.03)
    q = ModelParams(efficiency=f)
    assert "efficiency" not in q.to_dict()
    assert q.copy().efficiency is f
    assert ModelParams.from_dict({**q.to_dict(), "efficiency": 5}).efficiency != 5
    assert q == ModelParams()
