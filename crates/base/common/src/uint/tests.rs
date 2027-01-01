use super::*;

#[test]
fn small_integer_and_unicode_limits_match_code_oss() {
    assert_eq!(MAX_SAFE_SMALL_INTEGER, 1_073_741_824);
    assert_eq!(MIN_SAFE_SMALL_INTEGER, -1_073_741_824);
    assert_eq!(MAX_UINT_8, u8::MAX);
    assert_eq!(MAX_UINT_16, u16::MAX);
    assert_eq!(MAX_UINT_32, u32::MAX);
    assert_eq!(UNICODE_SUPPLEMENTARY_PLANE_BEGIN, 65_536);
}

#[test]
fn negative_and_non_numeric_inputs_become_zero() {
    for v in [f64::NEG_INFINITY, -1.0, -0.5, -0.0, 0.0, f64::NAN] {
        assert_eq!(to_uint8(v), 0, "{v}");
        assert_eq!(to_uint32(v), 0, "{v}");
    }
}

#[test]
fn byte_truncates_before_storage_and_saturates_above_max() {
    for (v, byte) in [
        (1.0_f64.next_down(), 0),
        (1.999, 1),
        (255.0_f64.next_down(), 254),
        (255.0, 255),
        (255.0_f64.next_up(), 255),
        (256.0, 255),
        (f64::INFINITY, 255),
    ] {
        assert_eq!(to_uint8(v), byte, "{v}");
    }
}

#[test]
fn word_keeps_the_signed_bitwise_result_until_the_strict_upper_bound() {
    let sign = 2_147_483_648.0_f64;
    let max = 4_294_967_295.0_f64;
    for (v, word) in [
        (0.999, 0),
        (9.875, 9),
        (sign.next_down(), 2_147_483_647),
        (sign, -2_147_483_648),
        (sign.next_up(), -2_147_483_648),
        (max.next_down(), -2),
        (max, -1),
        (max.next_up(), 4_294_967_295),
        (f64::INFINITY, 4_294_967_295),
    ] {
        assert_eq!(to_uint32(v), word, "{v}");
    }
}
