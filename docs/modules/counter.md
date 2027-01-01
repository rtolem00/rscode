# MIG-000005 · Workspace request IDs

[Issue 23](https://github.com/rtolem00/rscode/issues/23) tracks the Counter class in [numbers.ts](../../src/vs/base/common/numbers.ts). The Rust [Counter](../../crates/base/common/src/numbers.rs) owns one private binary64 field. Each workspace owns a separate instance. Both construction paths start at positive zero. Calling get_next requires an exclusive borrow and returns the value from before the increment. There is no shared global state or public seed.

## Compatibility

The upstream postincrement uses JavaScript numbers. At 2^53, adding one rounds to the same value, so this sequence alone cannot guarantee lifetime uniqueness. The diagnostic fixture starts near this boundary using private test access. No normal workload is claimed to reach it. Changing to an integer or silently wrapping would alter the contract.

[ExtHostWorkspace](../../src/vs/workbench/api/common/extHostWorkspace.ts) allocates one ID before checking cancellation. Multiple include patterns share an ID. Each workspace stores its own callback table. The [observed interaction traces](../../migration/reports/counter-contracts.json) record the overlap and error paths. Early cancellation left a callback slot registered in the reference implementation. A seeded precision-boundary probe produced duplicate identifiers. Preserve the original tests and track both inherited risks during the search migration. No waiver or new production defect classification is implied.

## Verification and removal

The [test mapping](../../migration/tests/MIG-000005/README.md) covers interleaved instances, independent defaults, private boundary cases and live reference comparisons. The integration test uses IDs returned by Rust with the original TypeScript workspace handlers. It controls the search transport and checks callback order, cancellation and failure. The separate reference run includes all eleven workspace text-search tests.

The test channel is isolated from the application. Do not retire the TypeScript class until the workspace API, progress routing, cleanup, cancellation and extension workflows run through verified native consumers. Keep the GUI deferred.

## Precision and test boundaries

Independent review injected eight faults in disposable checkouts. Unit tests detected all eight. The first integration and differential runs each caught six. They caught an incorrect starting value, negative zero, preincrement, a missing increment, a double increment and a shared global sequence. The short public sequences could not distinguish addition in binary32 or premature wrapping at the safe-integer limit. The private unit fixture catches both.

Two additional tests advance real counters through public calls and compare IDs across 2^24. They exercise the original workspace handlers and a separate live numeric oracle. Both detect the binary32 defect at ID 16,777,217. The warmup increments are excluded from reported comparison counts. The six extra comparisons bring Counter to 8,203.

An exhaustive public run to 2^53 is impractical. Keep private boundary coverage paired with the original seeded observation. The library deliberately provides no seed or setter. The production handoff remains blocked on the downstream contract, and no exception is granted.
