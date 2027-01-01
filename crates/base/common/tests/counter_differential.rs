//! Replay an interleaved sequence of constructor and increment calls from Code - OSS.
use rscode_base_common::numbers::Counter;
use std::process::Command;

fn oracle(mode: &str) -> String {
    let output = Command::new("node")
        .args(["../../../migration/tests/MIG-000005/oracle.mjs", mode])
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
fn counter_matches_live_typescript_across_binary32_precision_limit() {
    let rows = oracle("--precision");
    let mut counter = Counter::new();
    for _ in 0..(1 << 24) - 2 {
        counter.get_next();
    }
    assert_eq!(rows.lines().count(), 6);
    for row in rows.lines() {
        let bits = row.strip_prefix("0 ").unwrap();
        assert_eq!(
            counter.get_next().to_bits(),
            u64::from_str_radix(bits, 16).unwrap(),
            "{row}"
        );
    }
}

#[test]
fn counter_matches_live_typescript_across_interleaved_replacements() {
    let rows = oracle("--differential");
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
