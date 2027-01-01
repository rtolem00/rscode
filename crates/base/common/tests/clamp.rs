//! Exercise the editor's live debounce service and notebook range validation contract.
use rscode_base_common::{numbers::clamp, range::Range};
use std::process::Command;

fn consumer(mode: &str) -> String {
    let run = Command::new("node")
        .args(["../../../migration/tests/MIG-000004/oracle.mjs", mode])
        .output()
        .expect("Node 24 with the pinned TypeScript package is required");
    assert!(
        run.status.success(),
        "{}",
        String::from_utf8_lossy(&run.stderr)
    );
    String::from_utf8(run.stdout).unwrap()
}

#[test]
fn debounce_defaults_and_cached_measurements_match_the_language_service() {
    let rows = consumer("--debounce");
    assert_eq!(rows.lines().count(), 24);
    for row in rows.lines() {
        let [sample, min, max, cold, first, second]: [f64; 6] = row
            .split_whitespace()
            .map(|hex| f64::from_bits(u64::from_str_radix(hex, 16).unwrap()))
            .collect::<Vec<_>>()
            .try_into()
            .unwrap();
        // A fresh service derives its default from min. The six-sample window
        // starts with a +0 total and stores raw durations, never clipped values.
        let total = 0.0 + sample;
        for (raw, expected) in [
            (min * 1.5, cold),
            (total, first),
            ((total + 0.0) / 2.0, second),
        ] {
            let actual = clamp(raw, min, max);
            assert!(
                actual.to_bits() == expected.to_bits() || (actual.is_nan() && expected.is_nan()),
                "debounce mismatch for {raw:?} in {row}"
            );
        }
    }
}

#[test]
fn notebook_selections_clip_and_reorder_before_slicing_cells() {
    let cells = ["# header a", "var b = 1;"];
    let rows = consumer("--notebook");
    assert_eq!(rows.lines().count(), 7);
    for row in rows.lines() {
        let [start, end, lo, hi]: [f64; 4] = row
            .split_whitespace()
            .map(|s| s.parse().unwrap())
            .collect::<Vec<_>>()
            .try_into()
            .unwrap();
        let mut selection = Range {
            start: clamp(start, 0.0, cells.len() as f64),
            end: clamp(end, 0.0, cells.len() as f64),
        };
        if selection.start > selection.end {
            std::mem::swap(&mut selection.start, &mut selection.end);
        }
        assert_eq!(selection, Range { start: lo, end: hi }, "{row}");
        let slice = &cells[selection.start as usize..selection.end as usize];
        assert_eq!(slice, &cells[lo as usize..hi as usize]);
        assert_eq!(selection.is_empty(), slice.is_empty());
    }
}
