use super::rot;

#[test]
fn wraps_in_both_directions_and_across_repeated_cycles() {
    for (index, modulus, expected) in [
        (-15.0, 7.0, 6.0),
        (-7.0, 7.0, 0.0),
        (-2.5, 7.0, 4.5),
        (7.0, -2.5, -0.5),
        (14.0, 7.0, 0.0),
        (15.0, 7.0, 1.0),
    ] {
        assert_eq!(rot(index, modulus), expected);
    }
}

#[test]
fn preserves_binary64_exceptions_sign_and_rounding() {
    for (index, modulus) in [
        (0.0, 0.0),
        (1.0, -0.0),
        (f64::NAN, 1.0),
        (0.0, f64::INFINITY),
        (f64::INFINITY, 2.0),
        (f64::MAX / 2.0, f64::MAX),
    ] {
        assert!(rot(index, modulus).is_nan());
    }
    assert_eq!(rot(7.0, -7.0).to_bits(), (-0.0_f64).to_bits());
    assert_eq!(rot(-0.0, 7.0).to_bits(), 0);
    // The intermediate sum rounds to 1. An optimized one-remainder version would fail.
    assert_eq!(rot(f64::MIN_POSITIVE, 1.0), 0.0);
}

#[test]
fn clamp_applies_lower_bound_before_upper_even_for_inverted_intervals() {
    use super::clamp;
    let tiny = f64::from_bits(1);
    for (value, min, max, expected) in [
        (-11.0, 0.0, 9.0, 0.0),
        (12.0, 0.0, 9.0, 9.0),
        (0.25, 0.0, 9.0, 0.25),
        (1.0, 2.0, 2.0, 2.0),
        (5.0, 9.0, 3.0, 3.0),
        (f64::NEG_INFINITY, -2.0, 1.0, -2.0),
        (f64::INFINITY, -1.0, f64::INFINITY, f64::INFINITY),
        (1.0, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY),
        (tiny, -1.0, 1.0, tiny),
        (-tiny, -1.0, 1.0, -tiny),
    ] {
        assert_eq!(clamp(value, min, max), expected, "{value} {min} {max}");
    }
}

#[test]
fn clamp_propagates_nan_in_each_operand() {
    use super::clamp;
    assert!(clamp(f64::NAN, 1.0, 2.0).is_nan());
    assert!(clamp(f64::NEG_INFINITY, f64::NAN, 0.0).is_nan());
    assert!(clamp(f64::INFINITY, 0.0, f64::NAN).is_nan());
}

#[test]
fn clamp_zero_ties_choose_positive_at_the_floor_and_negative_at_the_ceiling() {
    use super::clamp;
    for (value, min, max, expected) in [
        (-0.0, 0.0, 1.0, 0.0_f64),
        (0.0, -0.0, 1.0, 0.0),
        (0.0, -1.0, -0.0, -0.0),
        (-0.0, -1.0, 0.0, -0.0),
        (-0.0, -0.0, -0.0, -0.0),
        (-0.0, 0.0, -0.0, -0.0),
        (0.0, 0.0, 0.0, 0.0),
        (-0.0, -0.0, 0.0, -0.0),
    ] {
        assert_eq!(
            clamp(value, min, max).to_bits(),
            expected.to_bits(),
            "{value} {min} {max}"
        );
    }
}

mod counter;
mod moving_average;
mod triangle;
