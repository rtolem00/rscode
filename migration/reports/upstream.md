# Code - OSS 1.151.1 baseline

Observed on Linux x86-64 on 2027-01-02 in Tokyo. The [pinned revision](../upstream-baseline.json) is 5333c1dd678257d8b3d71cbd683e0923ad2d3d0d. The original application source and test assertions were retained. **Baseline incomplete. No failure is waived.** See [host inventory](../environment.json) and [reproduction](../../docs/BUILD.md).

## Establishing the reference

| Stage | Evidence | Result |
| --- | --- | --- |
| Root install | `pnpm install --frozen-lockfile --reporter=append-only` | Failed. Playwright Chromium 1.61.1 could not download Chromium build 1228. The endpoint returned HTTP 403. |
| Frozen root retry | Same command with a local Debian sysroot and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` | Failed. Separate build and remote installs completed. The Copilot tsx postinstall failed to listen on its IPC pipe with EPERM. Browsers remain unprovisioned. |
| Copilot diagnostic | In extensions/copilot, `node --import tsx ./script/postinstall.ts` | Ran separately and reached symlink creation. The frozen root install still requires a clean rerun. |
| Native modules | Build logs show output for SQLite, node-pty, native-keymap, spdlog and other modules | Partial. No complete runtime linkage or packaging verification. |
| Client transpilation | `pnpm run transpile-client` initially failed with missing esbuild. After build dependencies became available, `GOMAXPROCS=3 pnpm run transpile-client` completed in 26.429 s. | Passed. Found 12,591 files and copied 2,474 resources. |
| Type check | `GOMEMLIMIT=3500MiB GOMAXPROCS=3 pnpm run typecheck-client` | Killed, exit 137. |
| Lower-memory check | `GOMEMLIMIT=2400MiB GOMAXPROCS=1 node_modules/.bin/tsc --project ./src/tsconfig.json --noEmit --skipLibCheck --singleThreaded --extendedDiagnostics` | Killed before diagnostics. Resource pressure suspected, cause unconfirmed. |

The initial root invocations used the frozen flag. Their success and propagation to nested roots are unverified. On a fresh runner also set PNPM_CONFIG_FROZEN_LOCKFILE=true. Reproduce without changing dependency versions or bypassing network or socket policy.

## Original Node tests

`pnpm run test-node --workers 1` ran the full Node suite in the partially provisioned workspace. Mocha reported 12 minutes, 34,685 passing, 244 pending and 134 failing out of 35,063. Exit code 1. Pending tests are separate from unsupported or unexecuted suites.

The [exception registry](../baseline-exceptions.json) maps all 134 failing titles to unique test registrations in 14 suites. The TypeScript compiler API verified the file, suite, title and declaration line. Twenty listen permission failures and six host interface errors are environment observations. The other 108 remain unresolved, including 42 timeouts. No test has a confirmed nondeterministic result, verified upstream defect or approved exemption. A change that creates or worsens an unexplained failure cannot integrate.

Reproduce the focused run with the selectors below. The first three selectors yielded 56 passing tests. All five yielded 107 passing tests including the harness error check. These overlap the full run and must not be summed with it.

```sh
pnpm run test-node \
  --run src/vs/base/test/common/numbers.test.ts \
  --run src/vs/editor/test/common/viewModel/prefixSumComputer.test.ts \
  --run src/vs/editor/test/common/core/characterClassifier.test.ts \
  --run src/vs/editor/test/common/diff/diffComputer.test.ts \
  --run src/vs/editor/test/browser/view/minimapCharRenderer.test.ts
```

Adding `--run src/vs/workbench/contrib/debug/test/browser/callStack.test.ts` stopped loading with ERR_UNKNOWN_FILE_EXTENSION for CSS. This suite requires a browser-capable harness and remains open.

## Outstanding verification

Repeat installation and type checking on a provisioned host with sufficient memory. Run the same Node suite with supported IPC, interface enumeration and local service access before comparing candidates. Preserve failures by stable ID. No assertion or timeout changes are authorized to clear the baseline.

Full application compilation, Electron and browser suites, integration, end-to-end tests, application launch, packaging, upstream coverage, product performance benchmarks, Windows and macOS remain unverified in this report. The transpilation duration is a build observation only.
