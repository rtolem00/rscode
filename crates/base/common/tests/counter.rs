//! Route native request IDs through the original extension host search handlers.
use rscode_base_common::numbers::Counter;
use std::process::Command;

#[test]
fn workspace_search_routes_native_ids_across_cancellation_and_failure() {
    let mut first = Counter::new();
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
    let output = Command::new("node")
        .arg("../../../migration/tests/MIG-000005/search.mjs")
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
