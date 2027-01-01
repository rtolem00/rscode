# Resume an engineering session

1. Read [AGENTS.md](../AGENTS.md), the latest migration checkpoint and [the baseline](../migration/upstream-baseline.json). Reconcile GitHub main, active pull requests, issues and local worktrees. Verify the fork owner and parent before writes. Preserve unrelated changes.
2. Follow [Development](DEVELOPMENT.md) and [Build](BUILD.md). Confirm that the tag and baseline reference still resolve to the pinned commit. Keep the upstream remote read-only.
3. At a checkpoint containing the supervisor journal, run `node migration/tools/state/replay.mjs migration/supervisor-events.json`. Compare its reservations, failure reasons and evidence with the manifest and actual Git history. Resolve mismatches before assignment.
4. Refresh stale [dependency partitions](../migration/tools/graph/README.md). Select a verified nonvisual closure. Assign one writer per worktree and serialize shared interfaces, manifests, lockfiles and review records. Never treat a blocked production unit as an integrated dependency.
5. Characterize the original behavior, prepare tests, implement and follow [local testing](TESTING.md) and [coverage](COVERAGE.md). Return defects to their owners and require independent verification of corrections.
6. Follow [the manual pull request procedure](adr/0002-reference-and-review.md). Record the actual main commit and production status separately. Refresh reverse edges and reassess eligibility only when the required dependencies have been integrated.

The project stores ten [role definitions](../.codex/agents). The bootstrap exercised hosted agents through explicit assignments in isolated worktrees. The standalone CLI reported a read-only filesystem during startup. Automatic discovery and unattended execution remain unverified.
