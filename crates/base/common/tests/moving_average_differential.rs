//! Check both the returned value and the next public read against Code - OSS.
use rscode_base_common::numbers::MovingAverage;
use std::process::Command;

fn decode(word: &str) -> f64 {
    match word {
        "NaN" => f64::NAN,
        _ => f64::from_bits(u64::from_str_radix(word, 16).unwrap()),
    }
}

fn check(actual: f64, expected: f64, line: usize, row: &str) {
    if expected.is_nan() {
        assert!(actual.is_nan(), "line {line}: {row}");
    } else {
        assert_eq!(actual.to_bits(), expected.to_bits(), "line {line}: {row}");
    }
}

#[test]
fn moving_average_matches_live_interleaved_updates_and_restarts() {
    let response = Command::new("node")
        .args([
            "../../../migration/tests/MIG-000007/oracle.mjs",
            "--differential",
        ])
        .output()
        .expect("Node 24 and the pinned TypeScript compiler are required");
    assert!(
        response.status.success(),
        "{}",
        String::from_utf8_lossy(&response.stderr)
    );
    let output = String::from_utf8(response.stdout).unwrap();
    let fixture = include_str!("../../../../migration/tests/MIG-000007/characterization.txt");
    assert_eq!(fixture.lines().count(), 48);
    assert!(
        output.lines().take(48).eq(fixture.lines()),
        "reference drift"
    );

    let mut means = [MovingAverage::default(), MovingAverage::default()];
    let mut restarts = 0;
    let mut updates = 0;
    for (index, row) in output.lines().enumerate() {
        let mut words = row.split_ascii_whitespace();
        let id: usize = words.next().unwrap().parse().unwrap();
        let action = words.next().unwrap();
        let expected = decode(words.next().unwrap());
        assert_eq!(words.next(), None, "extra fields in {row}");
        let mean = &mut means[id];
        if action == "reset" {
            *mean = MovingAverage::default();
            restarts += 1;
        } else {
            check(mean.update(decode(action)), expected, index + 1, row);
            updates += 1;
        }
        check(mean.value(), expected, index + 1, row);
    }
    assert_eq!((restarts, updates), (298, 8230));
}
