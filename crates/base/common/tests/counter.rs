//! Route native request IDs through the original extension host search handlers.
use rscode_base_common::numbers::Counter;
use std::process::Command;

#[test]
fn workspace_search_routes_native_ids_across_cancellation_and_failure() {
    check_workspace(false);
}

#[test]
fn workspace_routes_distinct_requests_past_binary32_precision() {
    check_workspace(true);
}

fn check_workspace(high_ids: bool) {
    let mut first = Counter::new();
    let mut command = Command::new("node");
    command.arg("../../../migration/tests/MIG-000005/search.mjs");
    if high_ids {
        // Span 2^24 with live, cancelled, failed and retried requests.
        for _ in 0..(1 << 24) - 2 {
            first.get_next();
        }
        command.arg("--precision");
    }
    let mut second = Counter::default();
    // Each operation gets one ID, including a pre-cancelled search and a search
    // with two include patterns. A second workspace owns a separate sequence.
    let ids = [
        first.get_next(),
        first.get_next(),
        first.get_next(),
        first.get_next(),
        first.get_next(),
        first.get_next(),
        second.get_next(),
    ];
    let output = command
        .args(ids.map(|id| id.to_string()))
        .output()
        .expect("Node 24 and the pinned TypeScript compiler are required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(
        String::from_utf8(output.stdout).unwrap().trim(),
        "other:workspace cancelled:before live:one next:new live:two"
    );
}
