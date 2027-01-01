# Architecture and dependencies

Rust Studio Code is an independent project targeting native desktop editing on Windows, Linux and macOS. The Rust workspace currently builds a platform-independent library. The pinned Code - OSS source remains the behavioral reference. Application launch is unverified. No editor executable is distributed.

## Source boundaries

| Pinned source | Responsibility and migration constraint |
| --- | --- |
| src/vs/base/common | Values and algorithms independent of the OS. Keep Rust dependencies below the platform layer. See [uint](modules/uint.md), [rotation](modules/rot.md), [ranges](modules/range.md), [numeric bounds](modules/clamp.md) and [workspace counters](modules/counter.md). |
| src/vs/base/node and src/vs/base/browser | Separate system access from presentation. Classify shared data models independently from DOM-dependent behavior. |
| src/vs/platform | Files, configuration, extension management, logging and injected service contracts. Distinguish interface references from runtime providers. |
| src/vs/editor/common | Migrate text models, buffers, undo, tokenization and search before rendering. Preserve UTF-16 offsets and edit ordering. |
| src/vs/editor/browser | Layout, view parts, accessibility and input remain reference behavior. The GUI stays last. |
| src/vs/workbench | Services, contributions and extension API. Avoid moving orchestration into the base crate. |
| src/vs/sessions | May depend on workbench. Keep the reverse direction prohibited. |
| src/vs/code and src/vs/server | Application and remote lifecycle. Preserve process privileges and capability boundaries until replacements are verified. |
| extensions and cli | Built-in extensions and a pre-existing Rust CLI. The latter has its own lockfile and remains outside this workspace. |

See [source mapping](../migration/source-mapping.json) and [ADR 0001](adr/0001-boundaries.md). The [review procedure](adr/0002-reference-and-review.md) separates local library verification from production integration. A directory reservation never establishes a migration order. Follow call sites and essential edges. Group indivisible runtime cycles before allocating a crate. Keep imported API identifiers when users or extensions depend on them.

## Verification boundary

The compiled library has no Node dependency. Tests execute pinned TypeScript oracles in child processes. These processes are test fixtures only. Keep original code active until each real production consuming path can call the Rust implementation directly. Rust-to-Rust calls stay in process. No gateway or product bridge is present. A future temporary binding requires an explicit consumer, threat review, removal trigger and test plan.
