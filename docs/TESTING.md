# Local verification

Run in a clean worktree at the proposed merge tree, with the [pinned toolchain](DEVELOPMENT.md) and locked application dependencies available. Record the base, head, tested tree, platform, commands, outcomes and independent reviewer. Use the [manual review procedure](adr/0002-reference-and-review.md) before integrating development work.

## Native library and original behavior

The command block covers all three current modules. Inspect test counts and names as well as exit codes. The reference check assumes that production source and package inputs are still unchanged. When native callers begin replacing reference files, first preserve their oracles and review the reference check in the same pull request.

```bash
set -euo pipefail
git rev-parse HEAD 'HEAD^{tree}'
git diff --exit-code 5333c1dd678257d8b3d71cbd683e0923ad2d3d0d HEAD -- src package.json pnpm-lock.yaml
cargo fmt --all -- --check
cargo clippy --workspace --locked --all-targets -- -D warnings
cargo test --workspace --locked
cargo test --workspace --locked --release
RUSTDOCFLAGS='-D warnings' cargo doc --workspace --locked --no-deps
node --test migration/tests/*/upstream.test.mjs
node --test migration/tests/MIG-000007/outline.test.mjs
```

| Unit | Contract and test evidence |
| --- | --- |
| MIG-000001 | [Integer conversions](../migration/tests/MIG-000001/README.md) preserve byte saturation and negative signed results at the unsigned limit. |
| MIG-000002 | [Rotation](modules/rot.md) preserves index cycling, intermediate rounding, signed zero and grid positions. |
| MIG-000003 | [Ranges](../migration/tests/MIG-000003/README.md) preserve clipping, anchor placement, row changes and unbounded fragments. |
| MIG-000004 | [Numeric bounds](../migration/tests/MIG-000004/README.md) cover ordered binary64 operations, real debounce sessions and notebook range contracts. |
| MIG-000005 | [Counter](../migration/tests/MIG-000005/README.md) verifies per-workspace identifiers and request routing through the upstream search handlers. |
| MIG-000006 | [Triangle membership](../migration/tests/MIG-000006/README.md) checks ordered vertices and replays native decisions through the original SafeTriangle consumer. |
| MIG-000007 | [Running mean](../migration/tests/MIG-000007/README.md) verifies both debounce defaults and the duration calculation. Run the separate outline tests with the locked Sinon dependency. |

Run the independent [native coverage checks](COVERAGE.md) separately. Compare a new regression run with the same platform, harness and original test IDs. Investigate every new or worsened failure. Keep the [baseline exceptions](../migration/baseline-exceptions.json) open until their causes are established. Isolated success cannot justify suppressing a suite failure.

## Migration tooling

Use Bash and Node 24. The complete tooling checkout includes the [inventory](../migration/inventory/README.md), [graph](../migration/tools/graph/README.md) and supervisor under `migration/tools/state`. Run after installing the locked workspace dependencies. The TypeScript API resolves from the root. The graph instrumentation uses the Istanbul libraries declared by test/unit. A separate, verified dependency prefix may supply these packages through NODE_PATH.

```bash
set -euo pipefail
export NODE_PATH="$PWD/test/unit/node_modules${NODE_PATH:+:$NODE_PATH}"
out=$(mktemp -d)
echo "Local evidence in $out"
for lane in unit integration combined; do
  for area in migration/inventory migration/tools/state; do
    files=("$area/tests/$lane.mjs")
    if [[ "$lane" == combined ]]; then
      files=("$area/tests/unit.mjs" "$area/tests/integration.mjs")
    fi
    node --test --experimental-test-coverage --test-coverage-include="$area/*.mjs" \
      --test-coverage-lines=100 --test-coverage-functions=100 --test-coverage-branches=100 \
      --test-reporter=spec --test-reporter-destination=stdout \
      --test-reporter=lcov --test-reporter-destination="$out/$(basename "$area")-$lane.lcov" "${files[@]}"
  done
  graph=migration/tools/graph/test
  files=("$graph/$lane.test.cjs")
  if [[ "$lane" == combined ]]; then
    files=("$graph"/*.test.cjs)
  fi
  export GRAPH_COVERAGE_DIR="$out/graph-$lane"
  mkdir "$GRAPH_COVERAGE_DIR"
  NODE_OPTIONS="--require=\"$PWD/$graph/istanbul.cjs\"" \
    node --test --test-concurrency=1 "${files[@]}"
  node "$graph/static-check.cjs" > "$out/graph-$lane.json"
done
```

Compare the results to the tracked evidence and rerun the graph's own V8 checks. Node's observed branch counts vary by execution path. Istanbul checks instrument the graph source before execution and include subprocesses. Archive only reviewed, sanitized summaries. Never commit caches, arbitrary process logs or private paths.

## Independent review

Check that each test would reject a plausible defect. Use disposable copies for mutation trials and preserve the reviewed tests. Report any surviving defect to its owner. Confirm the corrected implementation or stronger test on a new revision. A passing library check does not exercise application activation, browser DOM behavior, extension installations or packaging. See the [upstream report](../migration/reports/upstream.md) for unresolved stages.
