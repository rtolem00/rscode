# MIG-000006 · Ordered triangle tests

Run from the repository root with Node 24.24.0, the [pinned TypeScript alias](../../../docs/DEVELOPMENT.md) and the locked Rust workspace. The compiler can be resolved from an isolated NODE_PATH. The oracle and consumer are test fixtures. The shipped editor never calls them.

```sh
node --test migration/tests/MIG-000004/upstream.test.mjs
node migration/tests/MIG-000006/oracle.mjs --characterize
node migration/tests/MIG-000006/consumer.mjs
cargo test --locked --lib numbers::tests::triangle
cargo test --locked --test triangle
cargo test --locked --test triangle_differential
```

## Test map

| Original location and case | Rust verification | Expected behavior |
| --- | --- | --- |
| [numbers.test.ts](../../../src/vs/base/test/common/numbers.test.ts#L13) · should return true if the point is within the triangle | [original_inside_outside_and_edge_examples](../../../crates/base/common/src/numbers/tests/triangle.rs) | (0.25, 0.25) passes |
| Same file, line 18 · should return false if the point is outside the triangle | Same unit test | (2, 2) fails |
| Same file, line 23 · should return true if the point is on the edge of the triangle | Same unit test | (0.5, 0) passes for the original vertex order |
| [dom.test.ts](../../../src/vs/base/test/browser/dom.test.ts#L505) · SafeTriangle / works | [Consumer test](../../../crates/base/common/tests/triangle.rs) | Preserve all nine assertions in the supplied 3 × 3 grid |
| Same file, line 521 · SafeTriangle / other dirations | Same consumer test | Preserve the three original assertions with different origins |

The original test spelling is retained. The direct cases run in the upstream numbers suite. The two consumer bodies run in isolation with their original fake element. The full DOM test environment and graphical behavior remain unverified.

## Replaying a decision

[oracle.mjs](oracle.mjs) checks the upstream blob before loading numbers.ts through the existing test compiler hook. Each [golden row](characterization.txt) encodes point, A, B and C as eight big-endian binary64 words in x/y order, then the expected membership bit. The first three rows preserve the original examples. Rows four through nine show why changing the first vertex can change an edge decision. The [live comparison](../../../crates/base/common/tests/triangle_differential.rs) checks that prefix plus 4,096 bounded and 4,096 arbitrary bit-pattern samples from seed 0x4c3198a5. All 8,223 rows count once.

[consumer.mjs](consumer.mjs) verifies the original source blobs, isolates SafeTriangle using the TypeScript AST and runs the original two test bodies. Its first pass records the 69 ordered helper invocations from those cases and 16 additional checks. Rust decodes the exact bits. A second pass checks every native answer against the live helper before letting that answer control the original loop. Wrong, missing or surplus decisions fail the test. The extra checks include signed 16-bit wrapping, fractional truncation, cancellation in floating-point arithmetic, negative zero, a nonfinite point, degenerate pairs, early exit and the final pair.

To challenge the contract in a disposable copy, change the last comparison in the Rust helper from strict to inclusive, then run the three Rust commands separately. Each suite should reject the change. Also check the two independent lower bounds with an epsilon or a sign-bit test. Restore the unmodified source for the [separate coverage runs](../../../docs/COVERAGE.md). The [module guide](../../../docs/modules/triangle.md) explains the production boundary.
