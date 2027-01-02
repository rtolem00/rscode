# RS Code migration status · 2 January 2027

**Seven Rust units have passed isolated Linux checks. Zero production units have migrated.** The editor still calls TypeScript. No RS Code binary or hybrid build has been published. The [merge ledger](migration/reports/revisions.json) covers thirteen development merges through [5c16a48](https://github.com/rtolem00/rscode/commit/5c16a481280a6d868c3cabc02b2dfbe8db964fda). The machine counts are dated snapshots.

[Engineering milestone](https://github.com/rtolem00/rscode/milestone/1) · [Pull requests](https://github.com/rtolem00/rscode/pulls) · [Machine status](migration/reports/status.json) · [Next assignments](migration/migration-queue.json) · [Resume](docs/ONBOARDING.md)

## Public verification

The [roadmap](ROADMAP.md) pairs each engineering stage with a reproducible example. Start with [the counter experiment](docs/where-the-port-breaks-01.md). [Issue 26](https://github.com/rtolem00/rscode/issues/26) collects independent runs, challenges and corrections. No external result changes migration state. The [ordered triangle experiment](docs/modules/triangle.md) now has independent arithmetic and isolated consumer evidence.

## Reference and progress

[Code - OSS 1.151.1](https://github.com/microsoft/vscode/releases/tag/1.151.1) was published on 19 December 2026. The tag, signed commit payload, release target and local Git tree matched [5333c1dd678257d8b3d71cbd683e0923ad2d3d0d](https://github.com/microsoft/vscode/commit/5333c1dd678257d8b3d71cbd683e0923ad2d3d0d). The locked baseline/1.151.1 points there. The protected main branch descends from it. The original fork head is upstream-main-at-fork. Keep the snapshot fixed. See [verification](migration/upstream-baseline.json) and [local to GitHub commit mapping](migration/reports/revisions.json).

| Area | Verified | Remaining |
| --- | --- | --- |
| [File inventory](migration/inventory/README.md) | 22,589 of 22,589 tracked paths with blob IDs, modes and provisional dispositions | Validate classifications by contract. Review nine native file blockers. Keep 2,402 visual files deferred. |
| [Dependency analysis](migration/tools/graph/evidence/focus.json) | 17,179 JS/TS inputs, 196,334 imports, 45 declarations in four focused partitions | Resolve 450 missing and 100 computed imports. Review external edges and 21 fixture parse errors. Repository-wide symbol graph incomplete. |
| Test discovery | 77,571 candidate registrations | Verify actual tests, generated cases, non-JS harnesses and mappings. The candidate count is not an executable test total. |
| [Upstream reference](migration/reports/upstream.md) | Client transpiled. Node suite had 34,685 passes, 244 pending and 134 failures. Five focused suites passed 107 tests. | No waivers. Reproduce the [26 environment errors and 108 unresolved cases](migration/baseline-exceptions.json), complete install, type checking, application and platform checks. |
| [Rust coverage](docs/COVERAGE.md) | Separate unit, integration and combined profiles each covered 97/97 lines, 16/16 functions and 20/20 branch outcomes | Coverage is scoped to one Linux library. Production contracts, full application checks, Windows and macOS are open. |

## Development library verification

| Unit | Issue and PR | Linux results | Production boundary |
| --- | --- | --- | --- |
| [MIG-000001 · integers](docs/modules/uint.md) | [#4](https://github.com/rtolem00/rscode/issues/4) · [#13](https://github.com/rtolem00/rscode/pull/13) | 4 unit, 2 integration, 8,227 live inputs | Classifier, minimap, prefix sums and constant users remain on TypeScript. |
| [MIG-000002 · index rotation](docs/modules/rot.md) | [#5](https://github.com/rtolem00/rscode/issues/5) · [#14](https://github.com/rtolem00/rscode/pull/14) | 2 unit, 2 integration, 4,352 live inputs, 4,225 grid positions | Seven static callers, including grid and source control. Other number exports retained. |
| [MIG-000003 · numeric ranges](docs/modules/range.md) | [#6](https://github.com/rtolem00/rscode/issues/6) · [#17](https://github.com/rtolem00/rscode/pull/17) | 4 unit, 1 integration test with 28 scenarios, 10,673 live tuples | Eight importers including layout, lists and tests. |
| [MIG-000004 · clamp](docs/modules/clamp.md) | [#20](https://github.com/rtolem00/rscode/issues/20) · [#22](https://github.com/rtolem00/rscode/pull/22) | 3 unit, 2 integration, 5,444 inputs | 116 calls in 42 files remain in TypeScript. |
| [MIG-000005 · request IDs](docs/modules/counter.md) | [#23](https://github.com/rtolem00/rscode/issues/23) · [#24](https://github.com/rtolem00/rscode/pull/24) | 2 unit, 2 integration, 8,203 comparisons | ExtHostWorkspace still manages live searches. |
| [MIG-000006 · triangle membership](docs/modules/triangle.md) | [#25](https://github.com/rtolem00/rscode/issues/25) · [#29](https://github.com/rtolem00/rscode/pull/29) | 5 unit, 1 integration with 69 calls, 8,223 comparisons | SafeTriangle still runs in the browser. |
| [MIG-000007 · running mean](docs/modules/moving_average.md) | [#28](https://github.com/rtolem00/rscode/issues/28) · [#30](https://github.com/rtolem00/rscode/pull/30) | 5 unit, 2 integration, 8,528 reference operations | Both debounce paths and the duration loop still run TypeScript. |

All eight differential tests (53,650 comparisons) and eight documentation tests passed. The [workspace suite](migration/reports/counter-contracts.json) passed 51 tests, including 11 search cases. The three focused original harnesses passed 51, 29 and 6 tests. An additional eight original outline tests passed under Node. The focused runs overlap with upstream suites. Do not add them to the Node baseline count. [Independent QA](migration/reports/qa.json) discovered two surviving integration mutations even with full measured coverage. Disjoint NaN and infinite-bound tests now detect both. All ten deliberate defects were detected individually on the final integration recheck in the initial three units. The new clamp suites each caught ten further mutations. The triangle tests initially missed a sign-bit substitution and a relaxed bound. Each suite now catches all nine injected faults.

## Manual verification and next work

Use [the local gates](docs/TESTING.md) and [browser merge procedure](docs/adr/0002-reference-and-review.md). Pull requests, resolved conversations and the prohibition on administrative bypass remain enforced. GitHub Actions is optional. No hosted results are credited. The supervisor must check the proposed tree, independent evidence and final parents. [Development receipts](migration/reports/revisions.json) record the exact revisions. The duplicate verification drafts were archived without merging.

The [manifest](migration/migration-manifest.json) and [supervisor journal](migration/supervisor-events.json) keep all seven units blocked on production integration. Review the [native mapping](migration/source-mapping.json) and [remaining callers](migration/blocked-units.json) before assigning dependents. No legacy implementation has been retired.

Next up is [MIG-000008 · formatTokenCount](https://github.com/rtolem00/rscode/issues/31). Recheck the [numeric analysis](migration/reports/after-counter.json) after #30. Review exact ECMAScript string conversion and the 14 original assertions before implementation. The [queue](migration/migration-queue.json) retains baseline, normalization and deferred graphical work.

Ten role definitions parsed and hosted agents worked in separate checkouts. Standalone CLI discovery remains unverified. No unattended scheduler is running.
