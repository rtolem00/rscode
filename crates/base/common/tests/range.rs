//! Native list and anchor calculations checked against actual Code - OSS consumers.
use rscode_base_common::range::{Range, RangedGroup};
use std::process::Command;

fn check_numbers(actual: &[f64], expected: &[f64]) {
    assert_eq!(actual.len(), expected.len());
    for (got, want) in actual.iter().zip(expected) {
        assert!(
            (got.is_nan() && want.is_nan()) || got.to_bits() == want.to_bits(),
            "{actual:?} vs {expected:?}"
        );
    }
}

fn clip(view: Range, columns: &[f64]) {
    let groups = [1.0, 5.0, 10.0]
        .into_iter()
        .enumerate()
        .take(columns[0] as usize)
        .map(|(index, size)| RangedGroup {
            range: Range {
                start: (10 * index) as f64,
                end: (10 * index + 10) as f64,
            },
            size,
        });
    let mut clipped = vec![];
    for group in groups {
        let span = view.intersect(group.range);
        let reverse = group.range.intersect(view);
        check_numbers(&[span.start, span.end], &[reverse.start, reverse.end]);
        if !span.is_empty() {
            clipped.extend([span.start, span.end, group.size]);
        }
    }
    check_numbers(&clipped, &columns[1..]);
}

fn rows(before: Range, after: Range, columns: &[f64]) {
    let mut visible = [false; 8];
    let indices = |r: Range| r.start as usize..r.end as usize;
    visible[indices(before)].fill(true);
    let remove = before.relative_complement(after);
    let insert = after.relative_complement(before);
    assert_eq!(remove.len(), columns[0] as usize);
    let mut fragments = vec![];
    for part in remove {
        visible[indices(part)].fill(false);
        fragments.extend([part.start, part.end]);
    }
    for part in insert.into_iter().rev() {
        visible[indices(part)].fill(true);
        fragments.extend([part.start, part.end]);
    }
    check_numbers(&fragments, &columns[1..]);
    assert_eq!(
        visible,
        std::array::from_fn(|i| indices(after).contains(&i))
    );
}

#[test]
fn list_group_clipping_anchor_avoidance_and_visible_row_updates() {
    let output = Command::new("node")
        .arg("../../../migration/tests/MIG-000003/consumers.mjs")
        .output()
        .expect("Node 24 and the upstream TypeScript compiler required");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let mut counts = [0; 4];
    for row in String::from_utf8(output.stdout).unwrap().lines() {
        let (kind, data) = row.split_once(' ').unwrap();
        let cols: Vec<f64> = data
            .split_ascii_whitespace()
            .map(|s| s.parse().unwrap())
            .collect();
        let range = |i: usize| Range {
            start: cols[i],
            end: cols[i + 1],
        };
        match kind {
            "clip" => {
                clip(range(0), &cols[2..]);
                counts[0] += 1;
            }
            "anchor" => {
                let left = if range(0).intersects(range(2)) {
                    25.0
                } else {
                    20.0
                };
                assert_eq!(left, cols[4]);
                counts[1] += 1;
            }
            "rows" => {
                rows(range(0), range(2), &cols[4..]);
                counts[2] += 1;
            }
            "fragments" => {
                let boundaries: Vec<_> = range(0)
                    .relative_complement(range(2))
                    .into_iter()
                    .flat_map(|part| [part.start, part.end])
                    .collect();
                check_numbers(&boundaries, &cols[4..]);
                counts[3] += 1;
            }
            other => panic!("unexpected upstream output: {other}"),
        }
    }
    assert_eq!(counts, [16, 4, 6, 2]);
}
