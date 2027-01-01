# RS Code development

Use separate working directories for the pinned TypeScript reference, each migration writer and the independent reviewer. The target platforms are Windows, Linux and macOS. The [first environment record](../migration/environment.json) describes one Linux machine. Reserve room for dependencies, worktrees, native toolchains and symbols. Run the full type checker separately from graph builds and benchmarks on memory-constrained hosts.

## Verify the base

Use a trusted Git client and the existing checkout. The reference object must be available locally. In a full clone, check that the upstream tag resolves to the recorded commit before creating the detached reference. A shallow checkout may need an explicit fetch of that tag from the official upstream. Never move an existing integration branch.

```sh
base=5333c1dd678257d8b3d71cbd683e0923ad2d3d0d
test "$(git rev-parse 'refs/tags/1.151.1^{commit}')" = "$base"
test "$(git rev-parse "$base^{tree}")" = 65972f23f64f43f0ae46115e326491030ebcf334
git worktree add --detach ../rscode-reference "$base"
```

The reference directory contains the pinned upstream only. See the [baseline record](../migration/upstream-baseline.json). Run native commands on the assigned RS Code branch. Keep each package installation local to its own worktree. Never share or link a node_modules directory between worktrees.

## Prepare the host

Use the official Node.js distribution, Git and rustup. For exact reproduction use Node 24.24.0. The release's .nvmrc specifies 24.22.3 and build/npm/preinstall.ts accepts later releases in the same major. Install pnpm 12.26.0 with a trusted package manager. The lockfile pins the TypeScript compiler API under an alias to @typescript/typescript6 6.0.2 whose runtime version is 6.0.3. The client type check uses a separate native compiler. Keep both resolutions intact.

For native dependencies supply Python 3, make, a C/C++ compiler, a linker and pkg-config. Debian hosts need development packages for X11, libxkbfile, libsecret and Kerberos. The initial host extracted verified Debian packages into a disposable sysroot and supplied its include, library and pkg-config paths to the build. Prefer a provisioned build image. Use the Windows Visual Studio C++ toolchain with an appropriate Windows SDK or Apple's command-line developer tools on macOS. Verify the platform's own build before certifying it.

```sh
node --version
pnpm --version
git --version
rustup toolchain install 1.101.0 --profile minimal --component rustfmt,clippy,rust-analyzer,llvm-tools-preview
rustup toolchain install nightly-2026-12-20 --profile minimal --component llvm-tools-preview
cargo +1.101.0 install cargo-llvm-cov --version 0.9.4 --locked
rustc -Vv
cargo --version
cargo llvm-cov --version
```

Stable Rust is the build target. The separate nightly toolchain measures branches. Keep the existing upstream cli crate and its lockfile independent. See [Build and verification](BUILD.md) for the reference and first two modules, then [local testing](TESTING.md) for the complete three-module check. The [baseline report](../migration/reports/upstream.md) identifies which commands succeeded.

## Reproduce or debug a failure

Find the test path and suite in [the registry](../migration/baseline-exceptions.json). Reproduce first in the original execution mode, then narrow the selection. Match the platform, lockfiles and worker count. Compare the same commands on the candidate. Capture errors without credential values or machine paths. If a failure vanishes in isolation, keep it open pending a controlled explanation. For Rust use the smallest relevant cargo test selector, preserve the failing input and run the independent suites again after fixes.

Cargo's built-in test harness suffices for these dependency-free units. Evaluate nextest for larger suites, cargo-mutants for automated fault injection, cargo-fuzz for parsers and a benchmark harness for performance-sensitive consumers. Run advisory and license checks on new dependency graphs before adoption. No extra testing framework, debugger, profiler or native packager was validated in this bootstrap.
