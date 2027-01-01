//! Compare the public clamp function with live Code - OSS binary64 results.
use rscode_base_common::numbers::clamp;
use std::process::Command;

#[test]
fn clamp_matches_captured_and_live_typescript_results() {
    let output = Command::new("node")
        .args([
            "../../../migration/tests/MIG-000004/oracle.mjs",
            "--differential",
        ])
        .output()
        .expect("Node 24 with the pinned TypeScript package is required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let rows = String::from_utf8(output.stdout).unwrap();
    let reference = include_str!("../../../../migration/tests/MIG-000004/boundaries.txt");
    assert_eq!(reference.lines().count(), 17);
    assert!(
        rows.lines().take(17).eq(reference.lines()),
        "reference drift"
    );
    assert_eq!(rows.lines().count(), 17 + 11_usize.pow(3) + 4096);
    for row in rows.lines() {
        let [value, min, max, expected]: [f64; 4] = row
            .split_whitespace()
            .map(|hex| f64::from_bits(u64::from_str_radix(hex, 16).unwrap()))
            .collect::<Vec<_>>()
            .try_into()
            .unwrap();
        let actual = clamp(value, min, max);
        assert!(
            actual.to_bits() == expected.to_bits() || (actual.is_nan() && expected.is_nan()),
            "{row} produced {actual:?}"
        );
    }
}
