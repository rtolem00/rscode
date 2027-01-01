//! Consumer contracts at the native library boundary. No runtime bridge is linked.
use rscode_base_common::uint::{MAX_UINT_8, MAX_UINT_32, to_uint8, to_uint32};
use std::process::Command;

#[test]
fn byte_results_fit_the_real_classifier_and_preserve_active_values() {
    let values = [
        -2.0,
        0.0,
        1.9,
        254.99,
        255.0,
        256.0,
        f64::NAN,
        f64::INFINITY,
    ];
    let bytes = values.map(to_uint8);
    assert_eq!(bytes, [0, 0, 1, 254, 255, MAX_UINT_8, 0, 255]);
    let output = Command::new("node")
        .args([
            "--experimental-transform-types",
            "../../../migration/tests/MIG-000001/classifier.mjs",
        ])
        .args(bytes.map(|v| v.to_string()))
        .output()
        .expect("Node 24 must be installed for the real classifier contract");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(output.stdout, b"classifier matched\n");
}

#[test]
fn prefix_sum_words_keep_raw_indices_distinct_from_uint32_storage() {
    // PrefixSumComputer uses toUint32 for both array indices and stored words.
    // A raw -1 must not accidentally become a usable index before a storage write.
    let words = [
        -1.0,
        f64::NAN,
        1.99,
        2_147_483_648.0,
        4_294_967_295.0,
        f64::INFINITY,
    ]
    .map(to_uint32);
    assert_eq!(words, [0, 0, 1, -2_147_483_648, -1, 4_294_967_295]);
    let stored = words.map(|word| word as u32);
    assert_eq!(stored, [0, 0, 1, 0x8000_0000, MAX_UINT_32, MAX_UINT_32]);
    let indices = words.map(|word| usize::try_from(word).ok().and_then(|i| [12, 34, 56].get(i)));
    assert_eq!(indices, [Some(&12), Some(&12), Some(&34), None, None, None]);
    let output = Command::new("node")
        .args([
            "--experimental-transform-types",
            "../../../migration/tests/MIG-000001/words.mjs",
        ])
        .args(words.map(|v| v.to_string()))
        .output()
        .expect("Node 24 must be installed to verify typed-array writes");
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert_eq!(
        String::from_utf8(output.stdout).unwrap().trim(),
        stored.map(|v| v.to_string()).join(" ")
    );
}
