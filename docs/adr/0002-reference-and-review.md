# 0002 · Verify locally and merge manually

The initial Git transport could not validate the upstream TLS certificate. The local shallow checkout was reconstructed from the official release archive, tree and signed commit payload. All 22,589 Git entries, the tree, the exact commit and the object database were checked. Preserve the pinned commit and its history. Plan any future upstream synchronization as a separate pull request.

The owner chose local verification and manual browser merges for RS Code. For each pull request, record the current main SHA, head SHA and tree ID of the proposed result. Verify that tree on a clean local checkout, including shared module declarations and every required dependency. Record the independent review and local results in GitHub. If either branch changes, recompute the proposed tree and rerun the affected checks. Do not bypass repository protection.

The supervisor authorizes a manual merge only within the scope independently reviewed. Merge on the fork through the GitHub pull request page. Preserve the individual commits. Verify the resulting tree, record the actual merge SHA and reconcile the journal. Where a commit was recreated through the GitHub connector, verify the content tree and parent correspondence rather than relying on an identical commit ID.

A development merge can make isolated native code available for further work while Code - OSS still supplies all production behavior. In this case keep production status blocked and its issue open. Do not advance a migration to MERGED or MIGRATED on the strength of a development pull request.

The GUI decision remains open. Require a separate ADR evaluating text rendering, GPU use, Unicode, bidirectional editing, keyboard and IME support, accessibility, multiple windows, themes, embedded content, performance and licensing after the nonvisual layers are ready.
