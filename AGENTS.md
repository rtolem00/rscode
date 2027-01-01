# Rust Studio Code agent agreement

Start with MIGRATION.md, migration/upstream-baseline.json, the migration manifest, the active task branch and its Git status. The official upstream commit is fixed. Preserve the upstream source, notices and behavioral tests. Never write to microsoft/vscode. Only rtolem00/rscode is the intended GitHub destination. Verify ownership, fork parent, base and permissions before publishing anything.

The supervisor owns state, reservations, shared manifests and integration decisions. Use project agent definitions in .codex/agents. When custom discovery is unavailable, explicitly pass the matching role instructions to a hosted subagent. Never simulate an independent review. One writer per worktree. Work on reserved module paths only. Do not modify shared files concurrently. No more than three parallel writers on the initial host. Serialize full builds, graph generation and timing runs if memory or latency is constrained.

Agents implement Rust, tests, builds, reviews, documentation and GitHub operations autonomously. Reproduce original behavior and verify all relevant dependencies and consumers before implementation. Retain unresolved dependencies. Use the smallest meaningful unit, one traceable commit per coherent change and PRs for integration. Require separately measured 100% unit and integration line, function and measurable branch coverage for all new production logic and tooling, full contract coverage, differential parity, regression and relevant end-to-end checks, independent QA and documented local verification of the exact merge tree. Use the manual GitHub browser procedure in docs/adr/0002-reference-and-review.md. GitHub Actions is optional. Respect all enforced checks and avoid administrator bypass. Development library merges do not advance production integration. Combined coverage is supplementary. Never discard tests, introduce placeholder behavior or lower gates to obtain a pass.

Keep GUI last. Preserve UTF-16 indices, numeric semantics, event order, cancellation and compatibility-sensitive names. Avoid runtime bridges. A Rust library passing isolated tests does not replace production code. Preserve security boundaries. Do not import proprietary assets or enable Microsoft distribution services. Record blockers, responsible roles and evidence. Recover independently and continue other eligible work. Escalate only genuine access, licensing or strategic decisions.

## Retained upstream guidance

# VS Code Agents Instructions

This file provides instructions for AI coding agents working with the VS Code codebase.

For detailed project overview, architecture, coding guidelines, and validation steps, see the [Copilot Instructions](.github/copilot-instructions.md).

Prefer `CancellationToken`/`CancellationTokenSource` internally and adapt `AbortSignal` only at native or third-party API boundaries; see the [cancellation guidance](.github/copilot-instructions.md#cancellation).
