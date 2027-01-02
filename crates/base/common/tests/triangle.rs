//! Drive the original SafeTriangle.contains control flow with native answers.
use rscode_base_common::numbers::is_point_within_triangle;
use std::process::Command;

fn consumer(answers: Option<&str>) -> String {
    let output = Command::new("node")
        .arg("../../../migration/tests/MIG-000006/consumer.mjs")
        .args(answers)
        .output()
        .expect("Node 24 and the pinned TypeScript compiler are required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8(output.stdout).unwrap()
}

#[test]
fn safe_triangle_routes_original_and_wrapped_corners_through_rust() {
    // First record every ordered call, including misses. The second pass checks
    // each native decision and uses it to drive the original short-circuit loop.
    let mut answers = String::new();
    for row in consumer(None).lines() {
        assert_eq!(row.len(), 8 * 16);
        let mut words = row.as_bytes().as_chunks::<16>().0.iter();
        let [point, a, b, c] = std::array::from_fn(|_| {
            std::array::from_fn(|_| {
                let bits = std::str::from_utf8(words.next().unwrap()).unwrap();
                f64::from_bits(u64::from_str_radix(bits, 16).unwrap())
            })
        });
        answers.push(if is_point_within_triangle(point, [a, b, c]) {
            '1'
        } else {
            '0'
        });
    }
    assert_eq!(answers.len(), 67);
    assert_eq!(consumer(Some(&answers)).trim(), "verified 67");
}
