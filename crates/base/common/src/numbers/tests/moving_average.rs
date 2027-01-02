use super::super::MovingAverage;

fn check_update(mean: &mut MovingAverage, sample: f64, expected: f64) {
    let result = mean.update(sample);
    if expected.is_nan() {
        assert!(result.is_nan());
        assert!(mean.value().is_nan());
    } else {
        assert_eq!(result.to_bits(), expected.to_bits(), "sample {sample}");
        assert_eq!(
            mean.value().to_bits(),
            expected.to_bits(),
            "sample {sample}"
        );
    }
}

#[test]
fn opposite_orders_can_straddle_an_integer_boundary() {
    let mut ascending = MovingAverage::default();
    let mut descending = MovingAverage::default();
    assert_eq!(ascending.value().to_bits(), 0);
    assert_eq!(descending.value().to_bits(), 0);
    for (low, high, forward, reverse) in [
        (76.0, 160.0, 76.0, 160.0),
        (91.0, 149.0, 83.5, 154.5),
        (126.0, 130.0, 97.66666666666667, 146.33333333333334),
        (130.0, 126.0, 105.75, 141.25),
        (149.0, 91.0, 114.4, 131.2),
        (160.0, 76.0, 122.0, 121.99999999999999),
    ] {
        check_update(&mut ascending, low, forward);
        check_update(&mut descending, high, reverse);
    }
}

#[test]
fn cancellation_and_inexact_division_round_at_each_step() {
    let mut mean = MovingAverage::default();
    for (sample, expected) in [(1e16, 1e16), (1.0, 5e15), (-1e16, 0.0)] {
        check_update(&mut mean, sample, expected);
    }
    // A reciprocal rounded before multiplication gives 113.99999999999999.
    // The actual consumer would truncate that value to 113 milliseconds.
    let mut delays = MovingAverage::default();
    for (sample, expected) in [
        (103.0, 103.0),
        (70.0, 86.5),
        (233.0, 135.33333333333334),
        (50.0, 114.0),
    ] {
        check_update(&mut delays, sample, expected);
    }
    let mut impulse = MovingAverage::default();
    check_update(&mut impulse, 1.0, 1.0);
    for expected in [
        0.5,
        0.33333333333333337,
        0.25,
        0.2,
        0.16666666666666669,
        0.14285714285714288,
    ] {
        check_update(&mut impulse, 0.0, expected);
    }
}

#[test]
fn signed_zero_and_subnormal_updates_preserve_result_bits() {
    let mut zero = MovingAverage::default();
    for sample in [-0.0, -0.0, 0.0] {
        check_update(&mut zero, sample, 0.0);
    }
    let tiny = f64::from_bits(1);
    let mut mean = MovingAverage::default();
    for (sample, expected) in [(tiny, tiny), (0.0, tiny), (-tiny, 0.0)] {
        check_update(&mut mean, sample, expected);
    }
}

#[test]
fn overflow_and_nonfinite_samples_affect_later_updates() {
    let mut mean = MovingAverage::default();
    check_update(&mut mean, f64::MAX, f64::MAX);
    check_update(&mut mean, -f64::MAX, f64::NEG_INFINITY);
    check_update(&mut mean, 0.0, f64::NAN);
    for (first, second) in [
        (f64::INFINITY, 1.0),
        (f64::NEG_INFINITY, f64::NEG_INFINITY),
        (f64::NAN, 0.0),
    ] {
        let mut stream = MovingAverage::default();
        check_update(&mut stream, first, first);
        check_update(&mut stream, second, f64::NAN);
    }
}

#[test]
fn binary64_sample_count_stalls_at_the_precision_limit() {
    // Reproduce the private seed in the original --precision probe without
    // adding public state setters or running quadrillions of updates.
    let high = 9_007_199_254_740_992.0_f64;
    let mut mean = MovingAverage {
        count: high - 1.0,
        value: 0.0,
    };
    for expected in [1.0_f64.next_up(), 2.0, 3.0, 4.0_f64.next_down()] {
        check_update(&mut mean, high, expected);
        assert_eq!(mean.count, high);
    }
}
