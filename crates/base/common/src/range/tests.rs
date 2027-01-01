use super::Range;

fn r(start: f64, end: f64) -> Range {
    Range { start, end }
}

#[test]
fn emptiness_depends_on_the_difference_including_non_finite_inputs() {
    for (range, expected) in [
        (r(-0.0, 0.0), true),
        (r(1.0, -1.0), true),
        (r(0.0, f64::from_bits(1)), false),
        (r(-f64::MAX, f64::MAX), false),
        (r(f64::MAX, -f64::MAX), true),
        (r(f64::NAN, 1.0), false),
        (r(1.0, f64::NAN), false),
        (r(f64::INFINITY, f64::INFINITY), false),
        (r(f64::NEG_INFINITY, f64::NEG_INFINITY), false),
    ] {
        assert_eq!(range.is_empty(), expected, "{range:?}");
    }
}

#[test]
fn range_map_intersection_preserves_the_upstream_cases() {
    // All 14 cases from RangeMap / intersection, plus touching and reversed intervals.
    let empty = r(0.0, 0.0);
    for (one, other, expected) in [
        (empty, empty, empty),
        (empty, r(5.0, 5.0), empty),
        (r(0.0, 1.0), r(5.0, 6.0), empty),
        (r(5.0, 6.0), r(0.0, 1.0), empty),
        (r(0.0, 5.0), r(2.0, 2.0), empty),
        (r(0.0, 1.0), r(0.0, 1.0), r(0.0, 1.0)),
        (r(0.0, 10.0), r(0.0, 5.0), r(0.0, 5.0)),
        (r(0.0, 5.0), r(0.0, 10.0), r(0.0, 5.0)),
        (r(0.0, 10.0), r(5.0, 10.0), r(5.0, 10.0)),
        (r(5.0, 10.0), r(0.0, 10.0), r(5.0, 10.0)),
        (r(0.0, 10.0), r(2.0, 8.0), r(2.0, 8.0)),
        (r(2.0, 8.0), r(0.0, 10.0), r(2.0, 8.0)),
        (r(0.0, 10.0), r(5.0, 15.0), r(5.0, 10.0)),
        (r(5.0, 15.0), r(0.0, 10.0), r(5.0, 10.0)),
        (r(-4.0, 1.5), r(1.5, 3.0), empty),
        (r(-4.0, 10.0), r(6.0, 2.0), empty),
    ] {
        assert_eq!(one.intersect(other), expected);
        assert_eq!(one.intersects(other), expected != empty);
    }
}

#[test]
fn signed_zero_ties_and_nan_endpoints_preserve_javascript_ordering() {
    for (pos, neg) in [(0.0, -0.0), (-0.0, 0.0)] {
        assert!(r(pos, 1.0).intersect(r(neg, 1.0)).start.is_sign_positive());
        assert!(r(-1.0, pos).intersect(r(-1.0, neg)).end.is_sign_negative());
    }
    let all = r(f64::NEG_INFINITY, f64::INFINITY);
    assert!(r(f64::NAN, 3.0).intersect(all).start.is_nan());
    assert!(all.intersect(r(2.0, f64::NAN)).end.is_nan());
    assert!(all.intersects(r(2.0, f64::NAN)));
    assert_eq!(r(4.0, f64::NAN).intersect(r(2.0, 3.0)), r(0.0, 0.0));
}

#[test]
fn complement_preserves_fragment_order_even_for_inverted_input() {
    let one = r(1.0, 9.0);
    assert!(one.relative_complement(one).is_empty());
    assert_eq!(one.relative_complement(r(-1.0, 1.0)), [one]);
    assert_eq!(one.relative_complement(r(9.0, 10.0)), [one]);
    assert_eq!(
        one.relative_complement(r(3.0, 7.0)),
        [r(1.0, 3.0), r(7.0, 9.0)]
    );
    assert_eq!(
        one.relative_complement(r(5.0, 5.0)),
        [r(1.0, 5.0), r(5.0, 9.0)]
    );
    assert_eq!(
        one.relative_complement(r(7.0, 3.0)),
        [r(1.0, 7.0), r(3.0, 9.0)]
    );
}
