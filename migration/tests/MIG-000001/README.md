# MIG-000001 numeric conversion evidence

The baseline has no direct `uint.test.ts`. The tests here cover the typed `number` domain of `src/vs/base/common/uint.ts`. They intentionally preserve the surprising negative results of `v | 0` and the positive saturation value immediately above the unsigned maximum. No JavaScript object coercion is exposed by the native API.

## Reproduce from the repository root

Use the release's Node 24 and TypeScript compiler. Only the last command requires the compiler package, resolved from the workspace or an isolated directory on `NODE_PATH`.

```sh
node --experimental-transform-types migration/tests/MIG-000001/oracle.mjs
cargo test -p rscode-base-common --lib uint::
cargo test -p rscode-base-common --test uint
cargo test -p rscode-base-common --test uint_differential
node --test migration/tests/MIG-000001/upstream.test.mjs
```

The oracle verifies the Git blob of the LF-normalized module and invokes its exports with Node's TS transform. The first line of `characterization.txt` contains the six constants in declaration order. Each of 27 remaining records holds binary64 input bits in big-endian hex, the byte result and the word result. The differential test checks the captured prefix and compares the public Rust API against 8,227 live inputs including eight adjacent floating-point values and 8,192 seeded samples.

| Contract | Evidence | Boundary |
| --- | --- | --- |
| Byte values | `crates/base/common/tests/uint.rs` and `classifier.mjs` | Feed native byte results into the real TS classifier. Compare ASCII and non-ASCII writes, lookup and reset against raw input, including negative, fractional and out-of-range values. |
| Index and word storage | `crates/base/common/tests/uint.rs` and `words.mjs` | Verify signed indexing and subsequent unsigned conversion against JS typed arrays used by the prefix-sum consumer. |
| Constant values and rounding | `crates/base/common/src/uint/tests.rs` and `crates/base/common/tests/uint_differential.rs` | Assert exact limits, saturation, truncation, discontinuities and non-finite behavior. |

Node processes are confined to tests. This checks library contracts and existing consumers without changing shipping code. The prefix-sum test checks its array boundary and does not exercise a native prefix-sum implementation. The classifier still calls the upstream conversion internally.

## Original tests

`upstream.json` lists the 51 tests executed against the original callers on Linux x86-64 at the pinned commit. Their identifiers describe the behavior under test. Each remains active in its original suite, with consumer migration pending. The harness compiles modules in memory and maps the synchronous Mocha TDD hooks to Node's test runner, including the disposable leak checks. The test names, assertions and fixtures are unchanged. This is a focused regression run. It does not establish the full upstream baseline or prove production integration.

Two other suites import small integer constants. `src/vs/editor/test/common/diff/diffComputer.test.ts` requires the missing `sinon` package through the test services in this isolated worktree. `src/vs/workbench/contrib/debug/test/browser/callStack.test.ts` uses it directly and requires the browser test environment. Both remain pending under the full upstream harness.
