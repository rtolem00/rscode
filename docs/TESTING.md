# Test evidence

Run the stable build and examples in [BUILD.md](BUILD.md). Run the native coverage matrix in [COVERAGE.md](COVERAGE.md). Preserve pinned TypeScript oracles, including signed zeros and NaNs. Each unit has focused cases, actual consumer or boundary checks and a separate differential test. Compare all observable results. The isolated harness cannot certify application activation, DOM or packaging. Retain the original suites and inventory. See [baseline results](../migration/reports/upstream.md).

| Unit | Contract and test evidence |
| --- | --- |
| MIG-000001 | [Integer conversions](../migration/tests/MIG-000001/README.md). Byte saturation and signed values at the unsigned limit. |
| MIG-000002 | [Rotation](modules/rot.md). Index cycling, intermediate rounding, signed zero and actual grid validation. |
| MIG-000003 | [Ranges](../migration/tests/MIG-000003/README.md). Clipping, anchors, row changes and unbounded fragments. |

Run the [inventory](../migration/inventory/README.md), [graph](../migration/tools/graph/README.md) and [supervisor](../migration/tools/state/README.md) suites independently. Node's V8 observed branch counts can vary by suite. Require the static graph checks as well. Keep uncertain coverage unverified. Use isolated mutations in disposable copies to challenge boundary assertions. Do not amend the reviewed tests in the QA role. Record which tests detect each deliberate defect, strengthen gaps and repeat.

For regression review, compare a new run with the same platform, harness and matching original test IDs. A passing isolated test cannot justify suppressing a suite failure. Unresolved new or worse failures block integration. Review all missing application-level runs separately, including browser and extension tests.
