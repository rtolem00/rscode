# Platform evidence

| Target | Evidence | Remaining requirements |
| --- | --- | --- |
| Linux x86-64 | Isolated Rust library, tests, documentation, coverage, client transpilation and partial upstream suite | Clean dependency lifecycle, type check, full baseline and application integration on a host supporting the required IPC, display and network access |
| Windows | Local verification pending | MSVC SDK build, drive and UNC paths, case behavior, CRLF, process lifecycle, accessibility, signing and installer tests |
| macOS | Local verification pending | Apple SDK and architecture builds, filesystem normalization, sandbox, input methods, VoiceOver, signing and notarization |

No packaged native editor exists on any platform. Verify startup, steady and peak memory, CPU, large files, editing, search, parsing, persistence, extension startup, watcher load and workspace opening on the same machine and corpus. Record revision, OS, hardware, input sizes, warmup, raw samples and dispersion. Run timing checks with the analyzer idle. Timing data collected under contention cannot establish performance parity.
