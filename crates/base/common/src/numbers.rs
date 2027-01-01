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

#[cfg(test)]
mod tests;
