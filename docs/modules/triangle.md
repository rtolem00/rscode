# MIG-000006 · Triangle membership

[Issue 25](https://github.com/rtolem00/rscode/issues/25) tracks the arithmetic behind [SafeTriangle.contains](../../src/vs/base/browser/dom.ts#L2731). The original [isPointWithinTriangle](../../src/vs/base/common/numbers.ts#L92) maps to [rscode_base_common::numbers::is_point_within_triangle](../../crates/base/common/src/numbers.rs). The Rust function accepts a point and three ordered vertices as fixed-size pairs of binary64 values. It needs no allocation, mutable state, platform calls or external crate. The original assert import belongs to a different export.

## Why the order matters

For A = (0, 0), B = (1, 0), C = (0, 1), the point (0.5, 0.5) is on the side opposite A. The helper computes coordinates along AC and AB. Both must be nonnegative, and their sum must be strictly less than one. The point fails for ABC and ACB. It passes for BAC, BCA, CAB and CBA. Sorting the vertices changes the contract.

The [tests](../../migration/tests/MIG-000006/README.md) preserve a less obvious result. For the midpoint (1, 7) with vertices (0, 0), (2, 0), (0, 14), each numerator is 392 and the denominator is 784. Multiplying by the rounded reciprocal puts the sum just below one. Dividing the two numerators directly produces exactly one. Keep the reference order of subtraction, multiplication, addition and comparison. Avoid an epsilon, fused multiply-add, winding normalization and early degenerate or finite checks.

A negative zero satisfies a nonnegative comparison. A NaN fails it. Subnormal values, overflow, infinities and degenerate geometry follow the actual floating-point operations. This contract preserves the reference decisions even where an exact geometry routine could disagree.

## Consumer and removal condition

The only identified static production caller converts the target rectangle to signed 16-bit corners and tries up to four pairs in its original order, including wraparound. The origin and test point remain double precision. The caller can accept a point on a later pair after rejecting it on the first.

The isolated contract test returns Rust decisions to the original class and checks all twelve existing assertions. The production browser still runs TypeScript. No runtime binding has been introduced. Keep the helper, caller, tests and shared module in place until the native consumer is integrated and browser interaction, application, accessibility and platform checks pass. GUI implementation stays deferred.
