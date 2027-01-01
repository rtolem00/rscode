//! Numeric operations from Code - OSS `src/vs/base/common/numbers.ts`.
//! Copyright (c) Microsoft Corporation. Licensed under the MIT License.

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

#[cfg(test)]
mod tests;
