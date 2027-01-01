# MIG-000003 · Original contracts and regression checks

Before implementing the Rust module, the Node 24 oracle verified the original range.ts blob, executed all four exported methods and saved the first sixteen inputs and expected results in boundaries.txt. Each line holds four binary64 bounds, two boolean results, two intersection bounds, the number of fragments and their ordered bounds. Hex encoding preserves signed zeros. The token nan represents any NaN payload.

With the pinned TypeScript compiler in node_modules or an isolated NODE_PATH, run these commands from the root.

```sh
node --experimental-transform-types migration/tests/MIG-000003/oracle.mjs
node --test migration/tests/MIG-000003/upstream.test.mjs
cargo test --workspace --locked --lib range::
cargo test --workspace --locked --test range
cargo test --workspace --locked --test range_differential
cargo test --workspace --locked --doc
```

| Behavior | Verification |
| --- | --- |
| RangeMap / intersection at rangeMap.test.ts line 15 | Unit test range_map_intersection_preserves_the_upstream_cases preserves all fourteen upstream comparisons. Additional cases cover touching bounds, reversed intervals, signed zeros, infinities and NaN. |
| RangeMap / multiIntersect at line 32 | Native clipping compares group boundaries, order and sizes with the actual groupIntersect export for the seven original examples and nine additional inputs. A finite disjoint endpoint still rejects a group when its opposite endpoint is NaN. |
| Anchor placement | The original layout2d export supplies four placements. Native overlap checks distinguish touching vertical intervals from placements that must shift horizontally. |
| ListView.render row differences | Six transitions compare removal and reversed insertion fragments with the TypeScript operations and replay updates on native row storage. Browser DOM effects remain pending. |
| Unbounded cuts | The native API and the original TypeScript export return both fragments in the same order, including a pair of equal infinities. These two cases compare bounds only. |
| Every original method | The differential target compares the sixteen saved examples, 6,561 Cartesian boundary cases and 4,096 deterministic random tuples to live original behavior, including fragment order and signs of zero. |

The original RangeMap and Layout suites run unchanged under Node's test runner with the original leak checks. The layout suite tests the one-dimensional function. The separate integration harness exercises the two-dimensional caller. No original test has been retired. The loader transpiles pinned TypeScript code in memory for tests only.

The initial results in results.json apply to the isolated range-only revision `366033d`. The [follow-up measurement](../../reports/coverage/2027-01-02-linux-x86_64-range-recheck.json) covers all three native modules with the four additional range scenarios. The three cargo-llvm-cov invocations use nightly-2026-12-20 and the arguments below, with the indicated targets. Test sources are excluded from the production denominator. Differential testing is independent of both coverage gates.

```sh
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --lib --json --output-path target/ut.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --test range --json --output-path target/it.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
cargo +nightly-2026-12-20 llvm-cov --locked --workspace --branch --lib --test range --json --output-path target/combined.json --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
```
