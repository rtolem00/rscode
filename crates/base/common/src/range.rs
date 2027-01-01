//! Half-open numeric intervals from Code - OSS `src/vs/base/common/range.ts`.
//! Copyright (c) Microsoft Corporation. Licensed under the MIT License.
//!
//! Bounds retain the original binary64 values, including inverted intervals,
//! fractional offsets, signed zeros, infinities and NaN.

/// Start and end offsets corresponding to `IRange`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Range {
    /// Inclusive lower bound.
    pub start: f64,
    /// Exclusive upper bound.
    pub end: f64,
}

/// A range of items with a common size, corresponding to `IRangedGroup`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RangedGroup {
    /// Interval of items.
    pub range: Range,
    /// Size per item in the interval.
    pub size: f64,
}

// Math.max propagates NaN and prefers +0 over -0 for a tie.
fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        return f64::NAN;
    }
    std::cmp::max_by(a, b, f64::total_cmp)
}

// Reversing signs also reverses the signed-zero preference for Math.min.
fn js_min(a: f64, b: f64) -> f64 {
    -js_max(-a, -b)
}

impl Range {
    const EMPTY: Self = Self {
        start: 0.0,
        end: 0.0,
    };

    /// Test for a nonpositive length. A NaN difference compares false, even
    /// when both bounds are the same infinity.
    #[must_use]
    pub fn is_empty(self) -> bool {
        self.end - self.start <= 0.0
    }

    /// Clip to the overlap, returning `[0, 0)` for empty intersections.
    ///
    /// The early disjointness check matters when one endpoint is NaN.
    #[must_use]
    pub fn intersect(self, other: Self) -> Self {
        if self.start >= other.end || other.start >= self.end {
            return Self::EMPTY;
        }
        let overlap = Self {
            start: js_max(self.start, other.start),
            end: js_min(self.end, other.end),
        };
        if overlap.is_empty() {
            Self::EMPTY
        } else {
            overlap
        }
    }

    /// Test for a nonempty intersection. Touching endpoints alone do not overlap.
    #[must_use]
    pub fn intersects(self, other: Self) -> bool {
        !self.intersect(other).is_empty()
    }

    /// Return the nonempty fragments before and after `other`, in that order.
    /// A zero-width cut inside the interval still splits it into two pieces.
    ///
    /// ```
    /// use rscode_base_common::range::Range;
    /// let visible = Range { start: 0.0, end: 9.0 };
    /// let covered = Range { start: 2.0, end: 5.0 };
    /// assert!(visible.intersects(covered));
    /// assert_eq!(visible.relative_complement(covered), [
    ///     Range { start: 0.0, end: 2.0 },
    ///     Range { start: 5.0, end: 9.0 },
    /// ]);
    /// ```
    #[must_use]
    pub fn relative_complement(self, other: Self) -> Vec<Self> {
        let before = Self {
            start: self.start,
            end: js_min(other.start, self.end),
        };
        let after = Self {
            start: js_max(other.end, self.start),
            end: self.end,
        };
        let mut parts = Vec::new();
        if !before.is_empty() {
            parts.push(before);
        }
        if !after.is_empty() {
            parts.push(after);
        }
        parts
    }
}

#[cfg(test)]
mod tests;
