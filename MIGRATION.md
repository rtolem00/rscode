# RS Code migration status · 2 January 2027

**Three Rust units have passed isolated Linux checks. Zero production units have migrated.** The reference editor still calls TypeScript. No RS Code binary or hybrid build has been published. This branch is a review checkpoint. Never merge it wholesale.

[Milestone and eight issues](https://github.com/rtolem00/rscode/milestone/1) · [Draft reviews](https://github.com/rtolem00/rscode/pulls) · [Machine status](migration/reports/status.json) · [Next assignments](migration/migration-queue.json) · [Resume](docs/ONBOARDING.md)

## Reference and progress

[Code - OSS 1.151.1](https://github.com/microsoft/vscode/releases/tag/1.151.1) was published on 19 December 2026. The tag, signed commit payload, release target and local Git tree matched [5333c1dd678257d8b3d71cbd683e0923ad2d3d0d](https://github.com/microsoft/vscode/commit/5333c1dd678257d8b3d71cbd683e0923ad2d3d0d). The protected default branch main and locked baseline/1.151.1 point there. The original fork head is upstream-main-at-fork. Keep the snapshot fixed. See [verification](migration/upstream-baseline.json) and [local to GitHub commit mapping](migration/reports/revisions.json).

| Area | Verified | Remaining |
| --- | --- | --- |
| [File inventory](migration/inventory/README.md) | 22,589 of 22,589 tracked paths with blob IDs, modes and provisional dispositions | Validate classifications by contract. Review nine native file blockers. Keep 2,402 visual files deferred. |
| [Dependency analysis](migration/tools/graph/evidence/focus.json) | 17,179 JS/TS inputs, 196,334 imports, 45 declarations in four focused partitions | Resolve 450 missing and 100 computed imports. Review external edges and 21 fixture parse errors. Repository-wide symbol graph incomplete. |
| Test discovery | 77,571 candidate registrations | Verify actual tests, generated cases, non-JS harnesses and mappings. The candidate count is not an executable test total. |
| [Upstream reference](migration/reports/upstream.md) | Client transpiled. Node suite had 34,685 passes, 244 pending and 134 failures. Five focused suites passed 107 tests. | No waivers. Reproduce the [26 environment errors and 108 unresolved cases](migration/baseline-exceptions.json), complete install, type checking, application and platform checks. |
| [Rust coverage](docs/COVERAGE.md) | Separate unit, integration and combined profiles each covered 57/57 lines, 9/9 functions and 16/16 branch outcomes | Coverage is scoped to one Linux library. Production contracts, full application checks, Windows and macOS are open. |

## Native work in review

| Unit | Issue and PR | Linux results | Production boundary |
| --- | --- | --- | --- |
| [MIG-000001 · integers](docs/modules/uint.md) | [#4](https://github.com/rtolem00/rscode/issues/4) · [#13](https://github.com/rtolem00/rscode/pull/13) | 4 unit, 2 integration, 8,227 live inputs | Classifier, minimap, prefix sums and constant users remain on TypeScript. |
| [MIG-000002 · index rotation](docs/modules/rot.md) | [#5](https://github.com/rtolem00/rscode/issues/5) · [#14](https://github.com/rtolem00/rscode/pull/14) | 2 unit, 2 integration, 4,352 live inputs, 4,225 grid positions | Seven static callers, including grid and source control. Other number exports retained. |
| [MIG-000003 · numeric ranges](docs/modules/range.md) | [#6](https://github.com/rtolem00/rscode/issues/6) · [#17](https://github.com/rtolem00/rscode/pull/17) | 4 unit, 1 integration test with 28 scenarios, 10,673 live tuples | Eight importers including layout, lists and tests. |

All three differential tests and four documentation tests passed. The two original consumer harnesses passed 51 and 29 tests. The focused runs overlap with upstream suites. Do not add them to the Node baseline count. [Independent QA](migration/reports/qa.json) discovered two surviving integration mutations even with full measured coverage. Disjoint NaN and infinite-bound tests now detect both. All ten deliberate defects were detected individually on the final integration recheck across the three modules.

## Integration policy and next action

The [manifest](migration/migration-manifest.json) and [replayed supervisor record](migration/supervisor-events.json) agree. All three units are blocked during integration. The joint tree contains their test code and Rust implementations without changing production callers. The [source mapping](migration/source-mapping.json) and [blockers](migration/blocked-units.json) are authoritative for this checkpoint. No assignments are running after handoff.

1. Restore hosted CI availability. The [native matrix](https://github.com/rtolem00/rscode/actions/runs/53163973379) failed to start Linux and Windows. The macOS job was queued at inspection. Inherited CI also requests custom Microsoft runner labels. Resolve runner compatibility without disabling tests. Protect main with named checks from all three platforms and the tooling and baseline jobs as they register. GitHub confirmed the Linux and Windows checks, required PRs, conversation resolution and no administrative bypass.
2. Reproduce the complete upstream baseline on a capable runner. Audit inherited workflows, dependencies, notices and platform-specific requirements. Check each [review branch](migration/reports/revisions.json) against its current target. The topic PRs are stacked drafts. They need a reviewed integration plan including the CI workflow on each intended merge result, reconciliation of shared module declarations and renewed QA. Never merge a failing change or a duplicate review copy.
3. Resume dependency analysis from [the queue](migration/migration-queue.json). Recheck nonvisual numeric candidates and the separate LRU dependency. Keep application-owned code in Rust and retain the legacy implementation until production consumer evidence is complete. No framework or extension runtime decision is required yet.

The hosted environment executed specialized roles in separate worktrees. All ten project TOML files parsed. CLI discovery could not be verified because project loading was restricted and the local app server could not initialize. No unattended background scheduler is active.
