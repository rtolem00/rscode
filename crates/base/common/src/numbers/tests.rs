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
