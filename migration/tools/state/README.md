# Supervisor journal

Use this offline validator before assigning a writer or accepting a migration transition. It replays a JSON array, prints a snapshot containing `units` and `reservations`, and exits nonzero on the first conflict or evidence failure. It has no network, scheduling, merge or file-writing side effects.

```sh
node migration/tools/state/replay.mjs migration/supervisor-events.json
```

Only the supervisor may append events. Validate a candidate journal with its evidence directory before committing the event and its reports together. Re-read and replay the latest journal after any intervening change. A reservation takes effect when the authoritative record is committed. The supervisor must enforce this single-writer rule across worktrees, verify actual Git state, reconcile the snapshot with the migration manifest and keep shared-file ownership serialized. After a restart, replay the committed journal before resuming an interrupted assignment.

## Contract

The first event for a unit records its original source. For example, an isolated test journal could contain the following record.

```json
[{"id":"MIG-999999","to":"DISCOVERED","source":"src/vs/base/common/example.ts"}]
```

Subsequent events contain `id`, `to` and `evidence`. Evidence is the lowercase SHA-256 over the exact bytes of a JSON report stored alongside the journal at `evidence/<digest>.json`. Each report repeats the event's `id` and `to`, includes a numeric `attempt` starting at zero and supplies the listed checks. [policy.json](policy.json) defines the single forward sequence in insertion order. Never sort those keys. Each required `checks[name]` is an object containing `result` equal to `pass` and a nonempty `artifact` identifying the actual verification record. Keep proof artifacts inside the repository or its GitHub history. Store no secrets.

| Stage | Additional report fields or preconditions |
| --- | --- |
| ANALYZED | `surface` is `nonvisual` or `gui`. `dependencies` lists essential application-owned predecessor IDs outside the validated unit. |
| ELIGIBLE | `unresolved` is empty and every predecessor is MIGRATED. GUI work also requires `nonvisualComplete` equal to true with phase evidence. |
| PLANNED | `assignment` contains distinct writer `agent`, task `branch`, relative `worktree`, nonempty `paths` and an `interfaces` array. If issue creation is inaccessible, cite the documented blocker in issueStatus and record the issue before PR_READY. |
| IMPLEMENTED onward | `revision` is the same 40-character implementation commit ID. A changed head requires reanalysis. |
| UNIT_VERIFIED, INTEGRATION_VERIFIED | `suite` is UNIT or INTEGRATION respectively. Each of `coverage.lines`, `functions`, `branches` has integer `covered` and `total` with exact equality. Integration requires `coverage.contracts` too. Zero is valid only for an instrumented branch count of zero. An unmeasured metric cannot pass. |
| QA_REVIEW | `reviewer` differs from the writer. Reconcile identities independently before recording approval. |
| PR_READY | `pr` and `issue` are positive integers on the verified RS Code fork. |
| CI_VERIFIED | Same `pr`, integration branch `base` SHA and exact `testedTree` SHA of the tested merge. |
| MERGED and MIGRATED | Same `pr` and `base`, actual `tree` matches the tested tree, `merge` identifies the same merge commit in both reports. Only a verified merge releases a successful assignment. |

## Reservations and recovery

The initial capacity is three active writers. Worktree and resource keys use slash-separated portable identifiers. Reserve a containing directory if a path needs a wider character set. Agent, branch, worktree, path and interface overlaps are checked case-insensitively, including parent/child paths. The root Cargo manifests, Rust toolchain, direct `migration/*.json` manifests, `docs/ARCHITECTURE.md` and the entire `.github/workflows` subtree share an additional exclusive reservation. A writer taking any containing directory also takes that reservation. For example, `docs`, `migration` and `.github` each conflict with a simultaneous `Cargo.toml` assignment. The narrower scopes `docs/modules`, `migration/tests` and `.github/workflows-archive` remain independent of the Cargo writer. Declare other shared APIs, build coordination and timing-sensitive tests as explicit interface resources.

Each interruption in the policy specifies its earliest valid pre-merge stage and recovery owner. Its evidence report needs `reason` and `artifact`. Pause the writer before committing the interruption, which releases its reservation. Re-enter through REANALYSIS_REQUIRED with `cause` and `artifact` after diagnosing the failure. Invalidation may also begin directly before a merge. Replay retains failure history and advances the attempt number. Resume at ANALYZED with fresh evidence. A merged unit can only advance to MIGRATED after every final check passes. Record a separate corrective unit for defects discovered after a merge.

The digest detects altered reports. It cannot authenticate a reviewer, prove an external check ran, or validate claims about artifacts named in a report. Independent QA and the supervisor must verify those claims. Replay does not import historical work automatically.

## Merge verification

The owner's manual review process supersedes GitHub-hosted Actions as the project verification mechanism. Independently verify the actual merge candidate, record the base, head, tested tree, commands, outputs and platform scope, then merge through GitHub in the browser only after approval. Keep the existing `CI_VERIFIED` stage and its full evidence requirements, including all applicable platform checks and separate unit and integration coverage thresholds. Never count an unexecuted hosted job as passing. Honor any additional checks and reviews enforced by GitHub. Revalidate if either branch changes and stop on an unmet requirement.

## Verification

Use Node 24 from the repository root. Run the two independent suites, then run both files together for combined coverage. Add `--test-reporter=lcov --test-reporter-destination=<file>` for machine-readable results. Local measurements and outstanding checks are in [verification.json](verification.json).

```sh
for suite in unit integration combined
do
    files="migration/tools/state/tests/$suite.mjs"
    if [ "$suite" = combined ]; then files='migration/tools/state/tests/unit.mjs migration/tools/state/tests/integration.mjs'; fi
    node --experimental-test-coverage --test-coverage-include='migration/tools/state/*.mjs' \
        --test-coverage-lines=100 --test-coverage-functions=100 --test-coverage-branches=100 \
        --test $files || exit 1
done
```

The unit suite tests the reducer with synthetic records and isolates CLI I/O. The integration suite exercises the full CLI with real temporary files, fresh processes and digest checks. The synthetic fixtures establish no real migration status.
