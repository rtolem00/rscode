# Native coverage and parity

The [latest Linux check](../migration/reports/coverage/2027-01-02-linux-x86_64-range-recheck.json) covers the four additional integration scenarios in `aedc0336535cb9571b6939eb9bb218d7e6bfcce7`. The [first Linux measurement with ranges](../migration/reports/coverage/2027-01-02-linux-x86_64-range.json) covers the isolated review commit `2fe4e498672b4add372008d6020a3e20d9228a14`. The [previous measurement](../migration/reports/coverage/2027-01-02-linux-x86_64.json) covers numeric conversions and rotation alone. The [workflow](../.github/workflows/rscode.yml) ran locally as separate shell steps with Node 24.22.3 and TypeScript 6.0.3. GitHub execution, Windows and macOS remain unverified.

| Suite | Tests | Lines | Functions | Instrumented branch outcomes |
| --- | ---: | ---: | ---: | ---: |
| Unit | 10 | 57/57 | 9/9 | 16/16 |
| Integration | 5 | 57/57 | 9/9 | 16/16 |
| Combined including differential | 18 | 57/57 | 9/9 | 16/16 |

The measured crate is `rscode-base-common`. Each suite covered the same lines and functions. The `uint` module accounts for 9 lines, 2 functions and both outcomes of the strict upper-bound check. The `range` module adds 45 lines, 6 functions and 14 branch outcomes to the numeric-only measurement. The `numbers` module accounts for 3 lines and 1 function. LLVM emitted no branch in `rot`. The zero denominator means no applicable branch. The public constants have no executable counters and are checked by value. The crate root only declares modules.

## Reproducible checks

Start from a clean checkout of the tested revision. Use the root Rust pin and the compiler alias `typescript` from the frozen upstream workspace. The workflow provides an isolated test compiler installation with lockfile integrity checks when the app dependencies are unavailable. It verifies the package metadata and entire upstream `src` tree against Code - OSS 1.151.1. Future removal of a legacy caller requires preserving the reference in a pinned test fixture and reviewing this guard first.

```bash
rustup toolchain install nightly-2026-12-20 --profile minimal --component llvm-tools-preview
cargo install cargo-llvm-cov --version '=0.9.4' --locked
cargo test --workspace --locked --lib
cargo test --workspace --locked --test uint --test rot --test range
cargo test --workspace --locked --test uint_differential --test rot_differential --test range_differential
cargo test --workspace --locked --doc
node --test migration/tests/MIG-000001/upstream.test.mjs
node --test migration/tests/MIG-000003/upstream.test.mjs
```

For coverage use Bash and execute the collection and assertion steps in `.github/workflows/rscode.yml` with `COVERAGE_TOOLCHAIN=nightly-2026-12-20`, `CARGO_TERM_COLOR=never`, `GITHUB_SHA=$(git rev-parse HEAD)` and `GITHUB_STEP_SUMMARY` pointing to a writable file. Each lane cleans previous LLVM profiles, recompiles with `--branch` and retains the JSON export, test log, file summary and missing lines in `target/rscode/`. The separate combined run also includes differential tests. Doctests run on stable outside coverage.

The gate requires exact covered and instrumented counts for every expected module, plus complete positive totals for all three metrics. Missing files and unexpected files fail. Both the expected denominators and the test lists must be reviewed when the native surface changes. Version 0.9.4 checks `--fail-under-file-lines` using strict greater-than, so setting that option to 100 rejects a fully covered file. The gate instead compares integer counts directly, including branch outcomes. Fault injection on copies of the reports verified rejection of missing branches, an absent module and a renamed contract.

Default path exclusions are disabled. Only the dedicated `src/{numbers,uint,range}/tests.rs` unit sources and `tests/{rot,uint,range,rot_differential,uint_differential,range_differential}.rs` integration and differential sources are filtered beneath `crates/base/common`. Build scripts are included. New handwritten tooling outside the Cargo workspace needs separate coverage evidence. The native report makes no claim about tooling coverage or the full application.

## Integration and regression evidence

| Unit | Integrated contract | Negative or boundary evidence |
| --- | --- | --- |
| MIG-000001 | Real classifier receives converted bytes | Overflow, negatives, NaN and reset |
| MIG-000001 | Signed indices and unsigned writes round-trip through JavaScript typed arrays | Out-of-range indices and sign-bit transitions |
| MIG-000002 | Original grid validator across 4,225 insertion positions | Invalid indices on both sides of the range |
| MIG-000002 | Public rotation result selects an item from a Rust slice | Empty collection and NaN |
| MIG-000003 | Group clipping compared with 16 original consumer executions | Empty, reversed, infinite and NaN endpoints |
| MIG-000003 | Four placements from the original layout function | Touching and overlapping intervals |
| MIG-000003 | Six visible-row transitions on native storage | Nested and disjoint ranges, reversed insertion order |
| MIG-000003 | Two unbounded cuts checked against the original complement function | Equal infinities retain each fragment and its position |

The independent integration run requires all five test names. The range integration test exercises four boundaries through 28 scenarios. Its row checks exercise the ordering of list operations. Browser DOM behavior remains unverified. The 23,252 differential inputs, 80 original regression tests and four doctests are additional evidence. Production callers still execute TypeScript. A passing coverage gate cannot establish production integration, performance parity or final migration status.

For each reviewed change keep a compact, dated report with the tested revision and platform in `migration/reports/coverage/`. The first entry establishes the baseline for trends. Compare counts and denominators across revisions and review changes per module. The workflow retains full artifacts for 30 days, including on failure. `verified.json` is produced only after all coverage assertions pass.
