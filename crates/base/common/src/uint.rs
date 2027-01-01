//! Numeric limits and conversions from Code - OSS `src/vs/base/common/uint.ts`.
//!
//! The input is a JavaScript number represented as an IEEE 754 binary64.
//! Neither conversion allocates or depends on a platform integer width.

/// Upper small-integer boundary used by the original editor.
pub const MAX_SAFE_SMALL_INTEGER: i32 = 1 << 30;
/// Lower small-integer boundary used by the original editor.
pub const MIN_SAFE_SMALL_INTEGER: i32 = -(1 << 30);
/// Largest unsigned byte.
pub const MAX_UINT_8: u8 = u8::MAX;
/// Largest unsigned 16-bit value.
pub const MAX_UINT_16: u16 = u16::MAX;
/// Largest unsigned 32-bit value.
pub const MAX_UINT_32: u32 = u32::MAX;
/// First Unicode code point that takes two UTF-16 code units.
pub const UNICODE_SUPPLEMENTARY_PLANE_BEGIN: u32 = 0x1_0000;

/// Truncate toward zero and saturate to the byte range. NaN yields zero.
///
/// This matches the truncating conversion used for classifier values and
/// minimap intensity, including when the destination array rounds on write.
///
/// ```
/// use rscode_base_common::uint::to_uint8;
/// assert_eq!(to_uint8(127.9), 127);
/// assert_eq!(to_uint8(f64::INFINITY), 255);
/// ```
#[must_use]
pub fn to_uint8(value: f64) -> u8 {
    value as u8
}

/// Preserve the numeric result of Code - OSS `toUint32` before array storage.
///
/// Negative inputs and NaN yield zero. Values strictly above the unsigned
/// maximum yield that maximum. Otherwise, the original bitwise OR with zero
/// interprets the truncated word as signed. Both outcomes fit in an `i64`.
///
/// ```
/// use rscode_base_common::uint::{MAX_UINT_32, to_uint32};
/// let limit = f64::from(MAX_UINT_32);
/// assert_eq!(to_uint32(limit), -1);
/// assert_eq!(to_uint32(limit.next_up()), 4_294_967_295);
/// ```
#[must_use]
pub fn to_uint32(value: f64) -> i64 {
    if value > f64::from(MAX_UINT_32) {
        return i64::from(MAX_UINT_32);
    }
    // A saturating float cast handles negatives and NaN before reinterpreting bit 31.
    i64::from((value as u32).cast_signed())
}

#[cfg(test)]
mod tests;
