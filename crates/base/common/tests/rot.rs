//! Exercise the public ABI against real grid positions and selection boundaries.
use rscode_base_common::numbers::rot;

#[test]
fn insertion_slots_match_the_pinned_grid_validator() {
    let run = std::process::Command::new("node")
        .args(["../../../migration/tests/MIG-000002/oracle.cjs", "--grid"])
        .output()
        .expect("Node 24 and TypeScript are required");
    assert!(
        run.status.success(),
        "{}",
        String::from_utf8_lossy(&run.stderr)
    );
    let rows = String::from_utf8(run.stdout).unwrap();
    assert_eq!(rows.lines().count(), 4225);
    for row in rows.lines() {
        let mut fields = row.split_whitespace().map(|v| v.parse::<f64>().unwrap());
        let index = fields.next().unwrap();
        let count = fields.next().unwrap();
        let slot = rot(index, count + 1.0);
        assert_eq!(Some(slot), fields.next(), "{row}");
        assert!((0.0..=count).contains(&slot));
    }
}

#[test]
fn selection_wraps_but_an_empty_collection_has_no_position() {
    let changes = ["create", "edit", "delete"];
    let select = |items: &[&'static str], cursor| {
        let index = rot(cursor, items.len() as f64);
        index.is_finite().then(|| items[index as usize])
    };
    assert_eq!(select(&changes, -1.0), Some("delete"));
    assert_eq!(select(&changes, 3.0), Some("create"));
    assert_eq!(select(&[], 0.0), None);
    assert_eq!(select(&changes, f64::NAN), None);
}
