# Security boundaries

Retain LICENSE.txt, ThirdPartyNotices.txt, component manifests and upstream SECURITY.md. The upstream disclosure process concerns the upstream product. Report fork-specific concerns privately to the repository owner through an authorized channel. Do not put secrets or sensitive findings in public issues, fixtures or logs. Confirm that private vulnerability reporting is configured before directing anyone to it.

During migration keep Electron sandboxing, context isolation, permission prompts, workspace trust, process separation and OS secret storage intact. Do not introduce an HTTP bridge, unsolicited network services or telemetry. New code forbids unsafe Rust in this workspace. Any exception requires an architectural decision, documented invariants and independent review before changing policy.

The new crate currently has no third-party dependency. The upstream CLI and application still require independent audits. For each proposed dependency inspect provenance, maintenance, license, audit advisories, feature flags, transitive impact and supported targets. The pinned compiler and JS orchestration exist for testing the original application. Run pull-request checks in an isolated local worktree without publishing credentials. Keep privileged publishing and untrusted test runs separate. Leave inherited Microsoft workflows inactive.
