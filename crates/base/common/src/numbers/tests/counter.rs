use super::super::Counter;

#[test]
fn counter_returns_then_advances_each_instance_from_positive_zero() {
    let mut a = Counter::new();
    let mut b = Counter::default();
    let ids = [
        a.get_next(),
        a.get_next(),
        b.get_next(),
        a.get_next(),
        b.get_next(),
    ];
    assert_eq!(
        ids.map(f64::to_bits),
        [0.0, 1.0, 0.0, 2.0, 1.0].map(f64::to_bits)
    );
}

#[test]
fn counter_repeats_at_the_binary64_integer_precision_limit() {
    // A private seed makes the last two exact increments observable in a short test.
    let high = 9_007_199_254_740_992.0;
    let mut counter = Counter { next: high - 2.0 };
    for expected in [high - 2.0, high - 1.0, high, high, high] {
        assert_eq!(counter.get_next(), expected);
    }
    assert_eq!(counter.next, high);
}
