# Native coverage and parity

The [first Linux measurement](../migration/reports/coverage/2027-01-02-linux-x86_64.json) was taken on the isolated review commit `bc8aa05e57e1c05165aee1d1e6ee3cad7f553b20`. The [workflow](../.github/workflows/rscode.yml) ran locally as separate shell steps with Node 24.22.3 and TypeScript 6.0.3. GitHub execution, Windows and macOS remain unverified.

| Suite | Tests | Lines | Functions | Instrumented branch outcomes |
| --- | ---: | ---: | ---: | ---: |
| Unit | 6 | 12/12 | 3/3 | 2/2 |
| Integration | 4 | 12/12 | 3/3 | 2/2 |
| Combined including differential | 12 | 12/12 | 3/3 | 2/2 |

The measured crate is `rscode-base-common`. Each suite covered the same lines and functions. The `uint` module accounts for 9 lines, 2 functions and both outcomes of the strict upper-bound check. The `numbers` module accounts for 3 lines and 1 function. LLVM emitted no branch in `rot`. The zero denominator means no applicable branch. The public constants have no executable counters and are checked by value. The crate root only declares modules.

## Reproducible checks

Start from a clean checkout of the tested revision. Use the root Rust pin and the compiler alias `typescript` from the frozen upstream workspace. The workflow provides an isolated test compiler installation with lockfile integrity checks when the app dependencies are unavailable. It verifies the package metadata and entire upstream `src` tree against Code - OSS 1.151.1. Future removal of a legacy caller requires preserving the reference in a pinned test fixture and reviewing this guard first.

```bash
rustup toolchain install nightly-2026-12-20 --profile minimal --component llvm-tools-preview
cargo install cargo-llvm-cov --version '=0.9.4' --locked
cargo test --workspace --locked --lib
cargo test --workspace --locked --test uint --test rot
cargo test --workspace --locked --test uint_differential --test rot_differential
cargo test --workspace --locked --doc
node --test migration/tests/MIG-000001/upstream.test.mjs
```

For coverage use Bash and execute the collection and assertion steps in `.github/workflows/rscode.yml` with `COVERAGE_TOOLCHAIN=nightly-2026-12-20`, `CARGO_TERM_COLOR=never`, `GITHUB_SHA=$(git rev-parse HEAD)` and `GITHUB_STEP_SUMMARY` pointing to a writable file. Each lane cleans previous LLVM profiles, recompiles with `--branch` and retains the JSON export, test log, file summary and missing lines in `target/rscode/`. The separate combined run also includes differential tests. Doctests run on stable outside coverage.

The gate requires exact covered and instrumented counts for every expected module, plus complete positive totals for all three metrics. Missing files and unexpected files fail. Both the expected denominators and the test lists must be reviewed when the native surface changes. Version 0.9.4 checks `--fail-under-file-lines` using strict greater-than, so setting that option to 100 rejects a fully covered file. The gate instead compares integer counts directly, including branch outcomes. A local check rejected nine intentionally corrupted copies of the reports, including missing branches, an absent module and a renamed contract.

Default path exclusions are disabled. Only the dedicated `src/{numbers,uint}/tests.rs` unit sources and `tests/{rot,uint,rot_differential,uint_differential}.rs` integration and differential sources are filtered beneath `crates/base/common`. Build scripts are included. New handwritten tooling outside the Cargo workspace needs separate coverage evidence. The native report makes no claim about tooling coverage or the full application.

## Integration and regression evidence

| Unit | Integrated contract | Negative or boundary evidence |
| --- | --- | --- |
| MIG-000001 | Real classifier receives converted bytes | Overflow, negatives, NaN and reset |
| MIG-000001 | Signed indices and unsigned writes round-trip through JavaScript typed arrays | Out-of-range indices and sign-bit transitions |
| MIG-000002 | Original grid validator across 4,225 insertion positions | Invalid indices on both sides of the range |
| MIG-000002 | Public rotation result selects an item from a Rust slice | Empty collection and NaN |

The independent integration run requires all four test names. The 12,579 differential inputs, 51 original regression tests and three doctests are additional evidence. Production callers still execute TypeScript. A passing coverage gate cannot establish production integration, performance parity or final migration status.

For each reviewed change keep a compact, dated report with the tested revision and platform in `migration/reports/coverage/`. The first entry establishes the baseline for trends. Compare counts and denominators across revisions and review changes per module. The workflow retains full artifacts for 30 days, including on failure. `verified.json` is produced only after all coverage assertions pass.
