//! Compare with the original compiled TypeScript function on deterministic inputs.
use rscode_base_common::numbers::rot;

#[test]
fn binary64_parity_with_legacy_rotation() {
    let response = std::process::Command::new("node")
        .args(["../../../migration/tests/MIG-000002/oracle.cjs", "--sample"])
        .output()
        .expect("Node 24 and TypeScript are required");
    assert!(
        response.status.success(),
        "{}",
        String::from_utf8_lossy(&response.stderr)
    );
    let rows = String::from_utf8(response.stdout).unwrap();
    let boundaries = include_str!("../../../../migration/tests/MIG-000002/boundaries.txt");
    assert_eq!(rows.lines().count(), 4352);
    for (n, row) in rows.lines().enumerate() {
        let mut values = row
            .split_whitespace()
            .map(|s| f64::from_bits(u64::from_str_radix(s, 16).unwrap()));
        let actual = rot(values.next().unwrap(), values.next().unwrap());
        let expected = values.next().unwrap();
        assert!(
            expected.to_bits() == actual.to_bits() || (expected.is_nan() && actual.is_nan()),
            "parity failure {row}"
        );
        if n < 256 {
            let original = boundaries.lines().nth(n).unwrap();
            let (inputs, result) = original.rsplit_once(' ').unwrap();
            assert_eq!(inputs, row.rsplit_once(' ').unwrap().0);
            let captured = f64::from_bits(u64::from_str_radix(result, 16).unwrap());
            assert!(
                captured.to_bits() == expected.to_bits()
                    || (captured.is_nan() && expected.is_nan()),
                "reference drift {row}"
            );
        }
    }
}
