# MIG-000007 · Running mean test map

Use [the locked tools](../../../docs/DEVELOPMENT.md) from the repository root. Use the frozen original dependency installation for the outline regression. It needs the ESM export of the locked Sinon 12.0.1. The other tests only require Rust, Node and the locked TypeScript alias.

```bash
node --test migration/tests/MIG-000004/upstream.test.mjs
node --test migration/tests/MIG-000007/outline.test.mjs
node migration/tests/MIG-000007/oracle.mjs --characterize
node migration/tests/MIG-000007/oracle.mjs --precision
cargo test --locked --lib numbers::tests::moving_average
cargo test --locked --test moving_average
cargo test --locked --test moving_average_differential
```

## What runs

- [numbers.test.ts](../../../src/vs/base/test/common/numbers.test.ts) has six original tests. None directly tests the mean. The [unit cases](../../../crates/base/common/src/numbers/tests/moving_average.rs) preserve observed state, including cancellation, signed zero, overflow and the order-sensitive examples in the [contract](../../../docs/modules/moving_average.md). The precision check seeds private state just below 2^53 in both languages. A short public stream cannot reach that boundary.
- [oracle.mjs](oracle.mjs) runs the pinned TypeScript class. The first 48 [reference rows](characterization.txt) preserve the stream ID, reset or input and expected value. Numeric words are big-endian binary64. NaN payloads have no specified identity. Seed 0x841c2335 adds 4,096 bounded and 4,096 arbitrary bit-pattern inputs with periodic resets. The [live comparison](../../../crates/base/common/tests/moving_average_differential.rs) checks 298 initial reads and 8,230 updates. It checks each return and following read separately. The fixture prefix is counted once.
- [debounce.mjs](debounce.mjs) records the two real aggregation paths. The [native integration suite](../../../crates/base/common/tests/moving_average.rs) replays 282 requests across 117 original streams. It returns the input identity and native result for each request. The second run checks both before the service uses the reply. It covers nested means, fallback, clamping, integer conversion, overflow, subnormal and nonfinite inputs. Truncated and surplus answers must fail.
- [delay.mjs](delay.mjs) extracts the original guard, delay assignment and calculation body by syntax tree. Two fixed traces yield 15 decisions, including two independent warmup periods. The original mean checks every Rust reply. This test performs no discovery, networking or timer waits.
- [outline.test.mjs](outline.test.mjs) runs all eight unchanged [OutlineModel cases](../../../src/vs/editor/contrib/documentSymbols/test/browser/outlineModel.test.ts#L24) under Node. The cache and cancellation cases exercise the upstream service indirectly. The suite preserves its original leak checks, assertions and fixture lifecycle. It supplies regression evidence for TypeScript only. No direct assertion for this calculation was found in the original tunnel tests.

Recheck the numerical contract by replacing the division with multiplication by a reciprocal in a disposable build. Independently run each of the three Cargo commands. Repeat with a version that replaces subnormal samples with zero. Restore the reviewed tree before [measuring coverage](../../../docs/COVERAGE.md).
