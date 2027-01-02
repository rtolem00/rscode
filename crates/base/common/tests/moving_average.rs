//! Replay native means through the original model and language-feature debounce logic.
use rscode_base_common::numbers::MovingAverage;
use std::io::Write;
use std::process::{Command, Output, Stdio};

const CONSUMER: &str = "../../../migration/tests/MIG-000007/debounce.mjs";
const REQUEST: usize = 4 + 1 + 8; // instance, operation, binary64 input
const REPLY: usize = REQUEST + 8; // echoed request and binary64 result

fn replay(replies: &[u8]) -> Output {
    let mut child = Command::new("node")
        .args([CONSUMER, "--replay"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("Node 24 is required");
    child.stdin.take().unwrap().write_all(replies).unwrap();
    child.wait_with_output().unwrap()
}

fn expect_rejection(replies: &[u8], reason: &str) {
    let output = replay(replies);
    let stderr = String::from_utf8_lossy(&output.stderr);
    assert!(!output.status.success(), "accepted {reason}");
    assert!(stderr.contains(reason), "expected {reason}, got {stderr}");
}

#[test]
fn native_means_drive_both_debounce_defaults_in_observed_order() {
    let capture = Command::new("node").arg(CONSUMER).output().unwrap();
    assert!(
        capture.status.success(),
        "{}",
        String::from_utf8_lossy(&capture.stderr)
    );

    // The outer mean asks each feature for its default, which computes an
    // inner mean. Instance creation order can differ from first update order.
    let mut means: [MovingAverage; 117] = std::array::from_fn(|_| MovingAverage::default());
    let mut finished = [false; 117];
    let (requests, remainder) = capture.stdout.as_chunks::<REQUEST>();
    assert!(remainder.is_empty(), "truncated debounce request");
    assert_eq!(requests.len(), 165 + means.len());
    let mut replies = Vec::with_capacity(requests.len() * REPLY);
    for request in requests {
        let id = u32::from_be_bytes(request[..4].try_into().unwrap()) as usize;
        assert!(!finished[id], "call after final read of mean {id}");
        let sample = f64::from_be_bytes(request[5..].try_into().unwrap());
        let result = match request[4] {
            0 => {
                assert_eq!(sample.to_bits(), 0, "unexpected getter payload");
                finished[id] = true;
                means[id].value()
            }
            1 => means[id].update(sample),
            op => panic!("unknown debounce operation {op}"),
        };
        replies.extend_from_slice(request);
        replies.extend_from_slice(&result.to_be_bytes());
    }
    assert!(finished.into_iter().all(|read| read));
    let output = replay(&replies);
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(output.stdout, b"verified 117 282\n");

    // A shorter successful prefix or ignored extra answer would mask drift.
    expect_rejection(&replies[..replies.len() - REPLY], "missing reply");
    replies.extend_from_within(..REPLY);
    expect_rejection(&replies, "surplus replies");
}

#[test]
fn delay_ignores_four_warmup_samples_and_applies_the_original_floor() {
    fn delays(answers: Option<&str>) -> String {
        let output = std::process::Command::new("node")
            .arg("../../../migration/tests/MIG-000007/delay.mjs")
            .args(answers)
            .output()
            .unwrap();
        assert!(
            output.status.success(),
            "{}",
            String::from_utf8_lossy(&output.stderr)
        );
        String::from_utf8(output.stdout).unwrap()
    }

    let mut answers = Vec::new();
    for trace in delays(None).lines() {
        let mut average = MovingAverage::default();
        for (i, sample) in trace.split(',').enumerate() {
            if i >= 4 {
                let value = average.update(sample.parse().unwrap());
                assert_eq!(value.to_bits(), average.value().to_bits());
            }
            answers.push(average.value().to_string());
        }
    }
    assert_eq!(answers.len(), 15);
    assert_eq!(delays(Some(&answers.join(","))).trim(), "verified 15");
}
