# MIG-000004 · Numeric bounds

[Issue #20](https://github.com/rtolem00/rscode/issues/20) covers the three-argument `clamp` in [numbers.ts](../../src/vs/base/common/numbers.ts) from Code - OSS 1.151.1. Its native interface is [rscode_base_common::numbers::clamp](../../crates/base/common/src/numbers.rs), taking three binary64 values in the order value, minimum, maximum.

## Behavioral contract

First take the greater of the value and the minimum. Then take the lesser of that result and the maximum. A NaN in any position propagates. Reversed finite bounds return the maximum. Mixed signed-zero ties choose positive zero for the first operation and negative zero for the second. Rust's built-in float clamp can panic on reversed or NaN bounds. This implementation accepts those inputs without allocating, panicking or validating the interval in advance.

The original function has no application-owned runtime dependencies. Only the separate randomChance export uses the assertion import. The native clamp and [range](range.md) functions share the crate-private numeric helpers js_max and js_min. Both helpers moved from range.rs into numbers.rs without arithmetic changes. The range module now calls numbers directly. The public range API is unchanged.

The focused static analysis found 116 clamp call sites across 42 files. Examples include cached language feature debounce times, notebook selection bounds and shell environment timeouts. The tests verify selected contracts. All production callers still use TypeScript. Keep the original until the complete consumer set has verified native replacements and regression checks pass. The tests use Node only as a reference.

## Local verification

Linux x86-64, Rust 1.101.0, Node 24.22.3, TypeScript package @typescript/typescript6 6.0.2. The [test map](../../migration/tests/MIG-000004/README.md) lists the reproduction commands. The clamp differential check matched all 5,444 inputs. Integration compared 24 fresh debounce services and seven numeric selections. The original notebook method also verified null and undefined without entering clamp.

The locked workspace passed both debug and release runs with 13 unit tests, 7 integration tests, 4 differential tests and 5 documentation tests per profile. Formatting, Clippy with warnings denied and rustdoc with warnings denied passed. The original regression harnesses for uint and range passed 80 tests. Six additional unmodified numbers.test.ts cases passed under the same TypeScript loader. They exercise other numeric exports.

Each cargo-llvm-cov 0.9.4 run used nightly-2026-12-20 with branch instrumentation and excluded test sources. All reported counts below apply independently to unit, integration and combined runs.

| Production source | Lines | Functions | Branches |
| --- | ---: | ---: | ---: |
| numbers.rs | 15/15 | 4/4 | 4/4 |
| range.rs | 36/36 | 4/4 | 10/10 |
| uint.rs | 9/9 | 2/2 | 2/2 |
| rscode-base-common | 60/60 | 10/10 | 16/16 |

Run each command separately with the locked TypeScript package available. Differential checks and documentation tests are outside these coverage measurements.

```sh
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --lib --json --output-path target/ut.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --test clamp --test range --test rot --test uint --json --output-path target/it.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --lib --test clamp --test range --test rot --test uint --json --output-path target/combined.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
```

These results cover an isolated library worktree. They do not establish independent QA, CI, production integration or verification on other platforms.
