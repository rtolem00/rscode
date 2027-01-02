//! Numeric operations from Code - OSS `src/vs/base/common/numbers.ts`.
//! Copyright (c) Microsoft Corporation. Licensed under the MIT License.

// Math.max propagates NaN and prefers +0 over -0 for a tie.
pub(crate) fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        return f64::NAN;
    }
    std::cmp::max_by(a, b, f64::total_cmp)
}

// Reversing signs also reverses the signed-zero preference for Math.min.
pub(crate) fn js_min(a: f64, b: f64) -> f64 {
    -js_max(-a, -b)
}

/// Apply the lower bound first, then the upper bound, as in Code - OSS.
///
/// Any NaN propagates. With reversed non-NaN bounds the upper bound wins.
/// When opposite signed zeros tie, the lower-bound operation chooses +0
/// and the upper-bound operation chooses -0.
///
/// ```
/// use rscode_base_common::numbers::clamp;
/// assert_eq!(clamp(120.0, 25.0, 80.0), 80.0);
/// assert_eq!(clamp(5.0, 9.0, 3.0), 3.0);
/// assert!(clamp(1.0, f64::NAN, 2.0).is_nan());
/// ```
#[must_use]
pub fn clamp(value: f64, min: f64, max: f64) -> f64 {
    js_min(js_max(value, min), max)
}

/// Wraps an index using the original binary64 operation order.
///
/// For positive integer moduli and small integer indices this gives a zero-based
/// position. Zero moduli and non-finite operands yield NaN. A negative modulus
/// can yield negative zero. The intermediate addition can round or overflow.
///
/// ```
/// use rscode_base_common::numbers::rot;
/// assert_eq!(rot(-1.0, 3.0), 2.0);
/// assert!(rot(1.0, 0.0).is_nan());
/// ```
#[must_use]
pub fn rot(index: f64, modulo: f64) -> f64 {
    (modulo + index % modulo) % modulo
}

/// A per-owner sequence of Code - OSS numeric request identifiers.
///
/// Values start at positive zero and follow JavaScript binary64 addition.
/// After reaching 2^53, adding one rounds back to the same value. This type
/// therefore cannot guarantee unique identifiers indefinitely.
///
/// ```
/// use rscode_base_common::numbers::Counter;
/// let mut first = Counter::new();
/// let mut second = Counter::default();
/// assert_eq!([first.get_next(), first.get_next(), second.get_next()], [0.0, 1.0, 0.0]);
/// ```
#[derive(Default)]
pub struct Counter {
    next: f64,
}

impl Counter {
    /// Create a sequence independent of every other instance.
    #[must_use]
    pub const fn new() -> Self {
        Self { next: 0.0 }
    }

    /// Return the current value and advance by one binary64 addition.
    pub fn get_next(&mut self) -> f64 {
        let current = self.next;
        self.next += 1.0;
        current
    }
}

/// Test a point against three ordered vertices using Code - OSS arithmetic.
///
/// In exact arithmetic the two edges meeting at the first vertex are included
/// and the opposite edge is excluded. The order matters. Rounding near an edge
/// can change the answer. Degenerate and nonfinite inputs go through the same
/// calculation, so a NaN coordinate in the result fails the comparisons.
///
/// ```
/// use rscode_base_common::numbers::is_point_within_triangle;
/// let [a, b, c] = [[0.0, 0.0], [1.0, 0.0], [0.0, 1.0]];
/// let point = [0.5, 0.5];
/// assert!(!is_point_within_triangle(point, [a, b, c]));
/// assert!(is_point_within_triangle(point, [b, c, a]));
/// ```
#[must_use]
pub fn is_point_within_triangle(point: [f64; 2], vertices: [[f64; 2]; 3]) -> bool {
    let [[ax, ay], [bx, by], [cx, cy]] = vertices;
    let ac = [cx - ax, cy - ay];
    let ab = [bx - ax, by - ay];
    let ap = [point[0] - ax, point[1] - ay];

    let ac_ac = ac[0] * ac[0] + ac[1] * ac[1];
    let ac_ab = ac[0] * ab[0] + ac[1] * ab[1];
    let ac_ap = ac[0] * ap[0] + ac[1] * ap[1];
    let ab_ab = ab[0] * ab[0] + ab[1] * ab[1];
    let ab_ap = ab[0] * ap[0] + ab[1] * ap[1];

    // Direct division or fused operations would round differently at the boundary.
    let reciprocal = 1.0 / (ac_ac * ab_ab - ac_ab * ac_ab);
    let u = (ab_ab * ac_ap - ac_ab * ab_ap) * reciprocal;
    let v = (ac_ac * ab_ap - ac_ab * ac_ap) * reciprocal;
    u >= 0.0 && v >= 0.0 && u + v < 1.0
}

/// Online mean used by language-feature debounce and delay calculations.
///
/// The initial value is positive zero. Each stream owns its state. The order of
/// updates can affect the result, including which side of an integer it falls on.
///
/// ```
/// use rscode_base_common::numbers::MovingAverage;
/// let mut mean = MovingAverage::default();
/// assert_eq!(mean.update(1.0), 1.0);
/// assert_eq!(mean.update(3.0), 2.0);
/// assert_eq!(mean.update(8.0), 4.0);
/// assert_eq!(mean.value(), 4.0);
/// ```
pub struct MovingAverage {
    // Divisor for the next sample. Like a JavaScript number, this stops
    // advancing when adding one can no longer change the binary64 value.
    count: f64,
    value: f64,
}

impl Default for MovingAverage {
    fn default() -> Self {
        Self {
            count: 1.0,
            value: 0.0,
        }
    }
}

impl MovingAverage {
    /// Include one sample and return the updated value.
    ///
    /// Subtraction can overflow even for finite inputs. Preserve the original
    /// rounding order and let infinities and NaNs propagate through the stream.
    pub fn update(&mut self, sample: f64) -> f64 {
        self.value += (sample - self.value) / self.count;
        self.count += 1.0;
        self.value
    }

    /// Read the current mean without consuming a sample.
    pub fn value(&self) -> f64 {
        self.value
    }
}

#[cfg(test)]
mod tests;
