//! Compare ordered triangle membership with unmodified Code - OSS TypeScript.
use rscode_base_common::numbers::is_point_within_triangle;
use std::process::Command;

#[test]
fn triangle_matches_live_typescript_across_numeric_boundaries() {
    let output = Command::new("node")
        .args([
            "../../../migration/tests/MIG-000006/oracle.mjs",
            "--differential",
        ])
        .output()
        .expect("Node 24 and the pinned TypeScript compiler are required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let results = String::from_utf8(output.stdout).unwrap();
    let golden = include_str!("../../../../migration/tests/MIG-000006/characterization.txt");
    assert_eq!(golden.lines().count(), 31);
    assert!(
        results.lines().take(31).eq(golden.lines()),
        "reference drift"
    );

    let mut count = 0;
    for row in results.lines() {
        let (words, bit) = row.rsplit_once(' ').unwrap();
        let expected = match bit {
            "0" => false,
            "1" => true,
            _ => panic!("invalid membership bit in {row}"),
        };
        let mut bits = words.split_ascii_whitespace();
        let [point, a, b, c] = std::array::from_fn(|_| {
            std::array::from_fn(|_| {
                f64::from_bits(u64::from_str_radix(bits.next().unwrap(), 16).unwrap())
            })
        });
        assert_eq!(bits.next(), None, "unexpected coordinates in {row}");
        assert_eq!(
            is_point_within_triangle(point, [a, b, c]),
            expected,
            "{row}"
        );
        count += 1;
    }
    assert_eq!(count, 31 + 4096 + 4096);
}
