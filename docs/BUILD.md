# Build and verification

Prepare each worktree as described in [Development](DEVELOPMENT.md). The original application remains the reference. The native workspace builds a library. There is no distributable RS Code editor yet.

## Reference build

Run these shell commands at the root of a clean pinned reference on a provisioned host. Set the environment variable as well as the flag because the outer pnpm flag alone does not propagate to the separate build and remote installs in build/npm/postinstall.ts.

```sh
export PNPM_CONFIG_FROZEN_LOCKFILE=true
pnpm install --frozen-lockfile
git diff --exit-code -- pnpm-lock.yaml build/pnpm-lock.yaml remote/pnpm-lock.yaml
pnpm run transpile-client
pnpm run test-node --workers 1
```

Stop on errors in a release verification run. The [initial report](../migration/reports/upstream.md) records what could run with a partially provisioned checkout. For a full client and Copilot compile use `pnpm run compile`. For a separate no-emit check use `pnpm run typecheck-client`. Transpilation alone cannot verify types. On a host with the desktop runtime and display available, run the upstream suites and launch check.

```sh
pnpm run electron
scripts/test.sh
scripts/test-integration.sh
pnpm run test-browser
pnpm run smoketest
scripts/code.sh
```

Use the corresponding .bat launchers on Windows. Retain sandboxing, context isolation and the upstream test assertions. Run platform packaging and performance checks separately. Never publish the reference build as RS Code.

## Native library

Run on the candidate worktree with Node 24 and the locked TypeScript API resolvable there. Use the full frozen installation above when possible. An isolated test dependency prefix with that exact compiler package on NODE_PATH also works for the initial native tests. Node executes reference code inside tests only.

```sh
cargo build --workspace --locked
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked --lib
cargo test --workspace --locked --test uint --test rot --test range --test clamp --test counter --test triangle --test moving_average
cargo test --workspace --locked --test uint_differential --test rot_differential --test range_differential --test clamp_differential --test counter_differential --test triangle_differential --test moving_average_differential
cargo test --workspace --locked --doc
cargo test --workspace --locked --release
RUSTDOCFLAGS='-D warnings' cargo doc --workspace --locked --no-deps
node --test migration/tests/MIG-000001/upstream.test.mjs
node --test migration/tests/MIG-000003/upstream.test.mjs
node --test migration/tests/MIG-000004/upstream.test.mjs
```

The named test targets assume all seven initial units are present. Use the corresponding targets on each separate task branch. Measure unit and integration coverage on clean, independent profiles. A passing library build cannot certify production callers.
