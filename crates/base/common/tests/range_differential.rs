//! Compare original Code - OSS calls against the public native API.
use rscode_base_common::range::Range;
use std::process::Command;

fn decode(bits: &str) -> f64 {
    match bits {
        "nan" => f64::NAN,
        _ => f64::from_bits(u64::from_str_radix(bits, 16).unwrap()),
    }
}

fn check(actual: Range, expected: &[&str], row: &str) {
    for (value, bits) in [actual.start, actual.end].into_iter().zip(expected) {
        let reference = decode(bits);
        if reference.is_nan() {
            assert!(value.is_nan(), "{row}");
        } else {
            assert_eq!(value.to_bits(), reference.to_bits(), "{row}");
        }
    }
}

#[test]
fn all_exports_match_live_upstream() {
    let result = Command::new("node")
        .args([
            "--experimental-transform-types",
            "../../../migration/tests/MIG-000003/oracle.mjs",
            "--sample",
        ])
        .output()
        .expect("Node 24 required");
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    let text = String::from_utf8(result.stdout).unwrap();
    let stored = include_str!("../../../../migration/tests/MIG-000003/boundaries.txt");
    assert!(text.starts_with(&stored.replace("\r\n", "\n")));
    assert_eq!(text.lines().count(), 10_673);
    for row in text.lines() {
        let cols: Vec<_> = row.split_ascii_whitespace().collect();
        let one = Range {
            start: decode(cols[0]),
            end: decode(cols[1]),
        };
        let other = Range {
            start: decode(cols[2]),
            end: decode(cols[3]),
        };
        assert_eq!(one.is_empty(), cols[4].parse::<bool>().unwrap(), "{row}");
        assert_eq!(
            one.intersects(other),
            cols[5].parse::<bool>().unwrap(),
            "{row}"
        );
        check(one.intersect(other), &cols[6..8], row);
        let parts = one.relative_complement(other);
        assert_eq!(parts.len(), cols[8].parse::<usize>().unwrap(), "{row}");
        assert_eq!(cols.len(), 9 + 2 * parts.len());
        for (part, expected) in parts.into_iter().zip(cols[9..].as_chunks::<2>().0) {
            check(part, expected, row);
        }
    }
}
