//! Replay an interleaved sequence of constructor and increment calls from Code - OSS.
use rscode_base_common::numbers::Counter;
use std::process::Command;

#[test]
fn counter_matches_live_typescript_across_interleaved_replacements() {
    let output = Command::new("node")
        .args([
            "../../../migration/tests/MIG-000005/oracle.mjs",
            "--differential",
        ])
        .output()
        .expect("Node 24 and the pinned TypeScript compiler are required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let rows = String::from_utf8(output.stdout).unwrap();
    let captured = include_str!("../../../../migration/tests/MIG-000005/boundaries.txt");
    assert!(
        rows.lines().take(5).eq(captured.lines().take(5)),
        "reference drift"
    );
    let mut counters = [Counter::new(), Counter::default(), Counter::new()];
    let mut increments = 0;
    let mut resets = 0;
    for (line, row) in rows.lines().enumerate() {
        let (operation, value) = row.split_once(' ').unwrap();
        if operation == "reset" {
            counters[value.parse::<usize>().unwrap()] = Counter::new();
            resets += 1;
        } else {
            let actual = counters[operation.parse::<usize>().unwrap()].get_next();
            let expected = u64::from_str_radix(value, 16).unwrap();
            assert_eq!(actual.to_bits(), expected, "oracle row {line}: {row}");
            increments += 1;
        }
    }
    assert_eq!((increments, resets), (8197, 32));
}
