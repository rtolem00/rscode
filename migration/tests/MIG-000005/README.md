# MIG-000005 · Counter and search request IDs

Node 24.22.3 and the pinned TypeScript package @typescript/typescript6 6.0.2 executed the original Code - OSS 1.151.1 sources before Rust implementation. The oracle checks the hashes of numbers.ts and the consumer before use. Keep the existing MIG-000003 test hook available. The workspace test supplements it with resolution of real JavaScript files such as marked.js.

## Reproduce

From the repository root, make the locked TypeScript package available locally or through NODE_PATH. The Rust tests require the implementation and the counter test module declaration.

```sh
node migration/tests/MIG-000005/oracle.mjs --characterize
node migration/tests/MIG-000005/oracle.mjs --differential
node migration/tests/MIG-000005/oracle.mjs --precision
node migration/tests/MIG-000005/search.mjs 0 1 2 3 4 5 0
node migration/tests/MIG-000005/search.mjs --precision 16777214 16777215 16777216 16777217 16777218 16777219 0
cargo test --locked --lib numbers::tests::counter
cargo test --locked --test counter
cargo test --locked --test counter_differential
```

The ten lines in boundaries.txt encode instance and returned binary64 bits. Two fresh counters returned positive zero independently. The private diagnostic started at 2⁵³ − 2 and repeated 2⁵³ after the last exact increment. Only the original oracle and the Rust unit test seed private state. The public differential test replays the five captured ordinary calls and 8,192 more increments with 32 instance replacements. It compares every returned bit pattern.

A second differential test advances fresh counters through 16,777,214 ordinary calls, then compares six results against live TypeScript through 16,777,219. Both tests together compare 8,203 results. The warmup calls do not count as comparisons.

## Search contracts

The Rust integration test passes two independent ID sequences to the original ExtHostWorkspace. The test controls the main-thread search transport, leaving allocation, cancellation, result revival and callback dispatch in the original methods. An already-cancelled operation consumes ID 0 without starting a search. The first live request starts at 1. Two includes share ID 2. A cancelled request drops subsequent results. Rejection and successful completion both remove the relevant callback, and out-of-order progress reaches the matching live search. Another workspace starts at 0. The original callbacks returned five expected messages. Swapping IDs 1 and 2 failed the oracle.

A second search test repeats the lifecycle across 2²⁴. The test advances the original workspace's request provider and the independent native instance by ordinary increments before dispatch. The multi-include search uses 16,777,216. The cancelled, failed and subsequent requests must have distinct IDs while the other workspace starts at zero. An isolated mutation using binary32 addition repeated 16,777,216. Both the high-ID search test and the differential test detected that defect independently.

The pinned source allocates a callback before its early cancellation return. This test verifies the ID gap and absence of a transport request. It makes no claim that this path releases the callback. No search implementation or extension API is replaced.

## Original test map

Run the upstream harness on a transpiled reference with its own dependency installation.

```sh
node node_modules/mocha/bin/mocha.js test/unit/node/index.ts --delay --ui=tdd --exit --run src/vs/workbench/api/test/browser/extHostWorkspace.test.ts
```

On the Linux reference the command passed 51 workspace tests plus the harness error check. The two search suites below contain 11 of those 51 tests. All original assertions remain active. An exploratory Node adapter initially passed the wrong callback signature to three unrelated tests. Correcting its Mocha done mapping yielded the same 51 workspace passes as the original harness.

| Upstream extHostWorkspace.test.ts suite | Original identifiers | Native coverage boundary |
| --- | --- | --- |
| findTextInFiles - at line 1067 | no include, string include, RelativePattern include, with cancelled token, RelativePattern exclude | counter.rs exercises allocation, pre-cancellation and progress routing. Include and exclude conversion remains upstream. |
| findTextInFiles2 - at line 1172 | no include, string include, RelativePattern include, with cancelled token, RelativePattern exclude, caseInsensitive | counter.rs checks one ID across multiple includes and completion. Conversion, case options and cancellation for this entry point remain upstream. |

The original numbers.test.ts does not exercise Counter directly. The Rust unit tests cover construction, per-instance mutation and precision. Native search lifecycle integration, remote transports and product-level extension tests remain open.
