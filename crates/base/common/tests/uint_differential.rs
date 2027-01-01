//! Compare the public API to the pinned TypeScript source, including binary64 edge cases.
use rscode_base_common::uint::{
    MAX_SAFE_SMALL_INTEGER, MAX_UINT_8, MAX_UINT_16, MAX_UINT_32, MIN_SAFE_SMALL_INTEGER,
    UNICODE_SUPPLEMENTARY_PLANE_BEGIN, to_uint8, to_uint32,
};
use std::process::Command;

#[test]
fn compare_with_live_code_oss() {
    let response = Command::new("node")
        .args([
            "--experimental-transform-types",
            "../../../migration/tests/MIG-000001/oracle.mjs",
            "--sample",
        ])
        .output()
        .expect("Node 24 must be installed to execute the upstream module");
    assert!(
        response.status.success(),
        "upstream execution failed: {}",
        String::from_utf8_lossy(&response.stderr)
    );
    let output = String::from_utf8(response.stdout).unwrap();
    let fixture = include_str!("../../../../migration/tests/MIG-000001/characterization.txt");
    assert!(
        output.starts_with(&fixture.replace("\r\n", "\n")),
        "original behavior changed"
    );

    let mut rows = output.lines();
    let signature = format!(
        "{MAX_SAFE_SMALL_INTEGER} {MIN_SAFE_SMALL_INTEGER} {MAX_UINT_8} {MAX_UINT_16} {MAX_UINT_32} {UNICODE_SUPPLEMENTARY_PLANE_BEGIN}"
    );
    assert_eq!(rows.next(), Some(signature.as_str()));

    let mut count = 0;
    for row in rows {
        let (bits, expected) = row.split_once(' ').unwrap();
        let input = f64::from_bits(u64::from_str_radix(bits, 16).unwrap());
        assert_eq!(
            format!("{} {}", to_uint8(input), to_uint32(input)),
            expected,
            "input {input} (0x{bits})"
        );
        count += 1;
    }
    assert_eq!(count, 8_227, "missing or extra differential cases");
}
