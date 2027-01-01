# Dependency and test discovery

This tool uses the TypeScript API for the pinned Code - OSS source. Run at the
Git root in a clean worktree with its locked TypeScript package available. The
upstream alias `typescript@npm:@typescript/typescript6@6.0.2` exposes API version
6.0.3. A separate tooling install can be made available through an absolute
`NODE_PATH` when the full application install is blocked. Use the upstream
package manager for repository dependencies.

```sh
node migration/tools/graph/analyze.cjs \
  src/vs/base/common/uint.ts src/vs/base/common/numbers.ts \
  src/vs/base/common/normalization.ts > "$(git rev-parse --absolute-git-dir)/focus.json"
```

Omit the paths for a syntax index alone. JSON results are on stdout. Progress
and partition cache hits are on stderr. Run one writer per worktree. Preserve
the original output during retries. A nonzero exit indicates an incomplete run.
After an interruption, use the same command. Completed syntax and symbol
checkpoints survive in the worktree's Git directory under `rscode-graph`.
Keep that directory private and outside commits. When changing platforms or
working trees, rebuild from source.

## What is indexed

* The input is the current working copy of Git-tracked JS/TS variants outside
  `migration/`. Local changes count. Source file symlinks are rejected. The
  analyzer does not run the indexed application. A full baseline replay needs
  the original line endings, paths, configuration and compiler version.
* `catalog.json` contains path, SHA-256, import sites, parse diagnostic codes
  and a reverse index. Paths supply directory and package partitions. Relative
  module imports use TypeScript NodeNext resolution against the tracked files
  and manifests. Each run re-links cached syntax so adding a previously missing
  file can create a new inbound edge. Dynamic targets, bare names, Electron,
  Node and failed relative lookups remain explicit boundaries.
* `tests.json` retains candidate registrations with path, one-based position,
  suite and title, explicit discovery status, and unverified behavior labels.
  Look up the source in `modulesByTestFile` for its candidate module associations.
  These are file import relationships. Verify the actual call path, fixture,
  assertions, platform, generated cases and eventual Rust counterpart before
  relying on them. Names such as `test` and `it` may be unrelated functions.
  Custom harnesses and non-JS tests still need inventory.
* Each requested path yields a compiler partition containing that file, direct
  dependencies, importers and importers through explicit re-export declarations.
  The checker follows aliases. Stable IDs use Git path, `#`, then qualified
  name. Local declarations are attributed to the enclosing callable. An empty
  suffix denotes module scope. Duplicate declarations need review. Branches
  contribute to complexity, and effects flag invocation, writes, async behavior,
  closures and computed access. Read, call and type edges remain distinct.
  Tarjan groups runtime SCCs within the target. For transitive queries, follow
  the requested runtime edges and analyze missing target files, with a visited
  set. Resolve any crossing SCC before planning a unit.
* The score is a local triage aid. It adds complexity, 20 per runtime target
  and 5 per effect class. Count unit-internal edges once when evaluating the
  whole group. The supervisor checks the actual closure, external boundaries,
  integration and test risk, platform/security implications and unlocked
  dependents before assigning a migration. A low score grants no eligibility.

## Scope and recovery

The syntax checkpoint key includes path, bytes, parser code and TS version.
The symbol key adds all tracked TS configuration, manifests, root/workspace
lockfiles, analyzer code and the sorted input hashes of this dependency and
consumer partition. Changing one caller invalidates its target partition.
Configuration changes conservatively invalidate every semantic partition.
The run rewrites summary catalogs in Git path order and uses atomic renames.
Use a consistent checkout throughout analysis. Cache entries are disposable
and cannot substitute for trusted source or CI artifacts.

The semantic pass deliberately bounds resolution with `noResolve` and a
fixed compiler profile. A configuration fingerprint does not imply project
compilation. The graph cannot establish runtime reflection, indirect callback
dispatch, re-export through local assignments, DI registration, computed
member selection, custom import loaders or complete closure across modules.
Only the focused file reports unresolved identifiers. Caller coverage extends
to statically resolved references in selected consumer files. Keep ambiguous
paths under review even if the target's uncertainty list is empty. Syntax
failure counts include incomplete fixtures and require classification.

## Verification

From a Git checkout, use Node 24 and a filesystem allowing symlinks. The CLI
integration checks exercise real temporary repositories, package resolution,
barrels, cycles, diagnostic propagation, cache invalidation and refusal to
read untracked or symbolic link inputs. No tests execute upstream code.
Use a separate process and report per lane.

```bash
set -eu
out=$(git rev-parse --absolute-git-dir)
for suite in unit integration combined; do
  files=(migration/tools/graph/test/"$suite".test.cjs)
  if [ "$suite" = combined ]; then files=(migration/tools/graph/test/*.test.cjs); fi
  node --test --test-concurrency=1 --experimental-test-coverage \
    --test-coverage-include='migration/tools/graph/*.cjs' \
    --test-coverage-lines=100 --test-coverage-functions=100 --test-coverage-branches=100 \
    --test-reporter=spec --test-reporter-destination=stdout \
    --test-reporter=lcov --test-reporter-destination="$out/$suite.lcov" "${files[@]}"
done
```

### Initial Linux run

The three-file pass analyzed 38 named declarations. Of 17,179 syntax inputs,
21 yielded parse errors. The test index found 77,571 candidate registrations
in 4,364 files. The compiler linked 181,758 of 196,334 import sites to tracked
modules. See [scope and call evidence](evidence/focus.json) for the remaining
boundaries, exact static call sites, errors and the full report digest. The
first syntax plus partition run took about 78 seconds during development.
A final warm replay took about 9 seconds and matched the recomputed partitions
byte for byte. These times describe analysis cost on a shared host only.

| Node 24.24.0 lane | Passed | Lines | Functions | V8 branches |
| --- | ---: | ---: | ---: | ---: |
| [Unit](evidence/unit.lcov) | 7 | 323/323 | 33/33 | 178/178 |
| [Integration](evidence/integration.lcov) | 2 | 323/323 | 33/33 | 175/175 |
| [Combined](evidence/combined.lcov) | 9 | 323/323 | 33/33 | 183/183 |

The four handwritten executable files are included. Test files are under
`test/`. Node's experimental V8 coverage reports all observed ranges covered,
but the branch denominators vary across runs. Treat consistent branch coverage
as **unverified** until a static branch inventory independently checks both
lanes. This is a tooling verification gap and blocks final acceptance.
