use super::super::is_point_within_triangle as contains;

const A: [f64; 2] = [0.0, 0.0];
const B: [f64; 2] = [1.0, 0.0];
const C: [f64; 2] = [0.0, 1.0];
const ABC: [[f64; 2]; 3] = [A, B, C];

#[test]
fn original_inside_outside_and_edge_examples() {
    // Preserve all three cases in Code - OSS numbers.test.ts.
    assert!(contains([0.25, 0.25], ABC));
    assert!(!contains([2.0, 2.0], ABC));
    assert!(contains([0.5, 0.0], ABC));
}

#[test]
fn membership_depends_on_which_vertex_comes_first() {
    let midpoint = [0.5, 0.5];
    for vertices in [[A, B, C], [A, C, B]] {
        assert!(!contains(midpoint, vertices));
    }
    for vertices in [[B, A, C], [B, C, A], [C, A, B], [C, B, A]] {
        assert!(contains(midpoint, vertices));
    }
    assert!(contains(A, ABC));
    assert!(!contains(B, ABC));
    assert!(!contains(C, ABC));
    assert!(contains([-0.0, 0.5], ABC));
    let tiny = f64::from_bits(1);
    assert!(!contains([-tiny, 0.0], ABC));
    assert!(!contains([0.0, -tiny], ABC));
}

#[test]
fn includes_negative_zero_in_either_barycentric_coordinate() {
    let vertices = [A, [-1.0, -1.0], [0.0, -1.0]];
    assert!(contains([0.0, 0.0], vertices));
    assert!(contains([-0.0, 0.0], vertices));
}

#[test]
fn rounds_the_reciprocal_before_multiplication_and_sum_before_comparison() {
    // Each half is computed as 392 * (1 / 784), just below 0.5.
    assert!(contains([1.0, 7.0], [A, [2.0, 0.0], [0.0, 14.0]]));
    let below = 0.5_f64.next_down();
    assert!(!contains([0.5, below], ABC));
    assert!(contains([0.5, below.next_down()], ABC));
    assert!(!contains([0.5, 0.5_f64.next_up()], ABC));
}

#[test]
fn preserves_degeneracy_nonfinite_and_scale_effects() {
    assert!(!contains([1.0, 1.0], [A, [1.0, 1.0], [2.0, 2.0]]));
    assert!(!contains([0.5, 0.5], [A, A, [1.0, 1.0]]));
    for point in [
        [f64::NAN, 0.0],
        [f64::INFINITY, 0.0],
        [0.0, f64::NEG_INFINITY],
    ] {
        assert!(!contains(point, ABC));
    }
    assert!(!contains(A, [A, B, [0.0, f64::INFINITY]]));
    // Scaling first would hide the reference's denominator and reciprocal overflow.
    for (side, expected) in [
        (2.0_f64.powi(-270), false),
        (2.0_f64.powi(-256), false),
        (2.0_f64.powi(-255), true),
        (2.0_f64.powi(255), true),
        (2.0_f64.powi(256), true),
        (f64::MAX, false),
    ] {
        assert_eq!(
            contains([side / 4.0; 2], [A, [side, 0.0], [0.0, side]]),
            expected,
            "side {side}"
        );
    }
}
