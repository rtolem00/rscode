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
  src/vs/base/common/normalization.ts src/vs/base/common/range.ts > "$(git rev-parse --absolute-git-dir)/focus.json"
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
  file can create a new inbound edge. Exact tracked non-source paths such as
  stylesheets are retained as `nonSource` edges outside JS/TS partitions.
  Dynamic targets, bare names, Electron,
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
  closures, shared mutable bindings, indirect calls and computed access. A
  structural interface member contributes a type edge. Dynamic argument or
  interface method dispatch still triggers review. Class inheritance retains
  a runtime edge. Read, call and type edges remain distinct.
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
failure counts include incomplete fixtures. The separate fixture count is a
path classification. Every parse failure in a focused partition remains a
blocker. Mutation detection tracks mutable bindings and writes. Mutation of
objects held in constants and variable aliases still needs review.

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

### Static branch inventory

Node V8 exposes different numbers of observed branches in each lane. Use
Istanbul's static branch map as the independent gate. The test hook applies
only to direct CJS files in this tool directory. The test checker starts from
a zero-hit map of **every** production file before merging runner and CLI
subprocess reports. Missing files remain uncovered and cause failure.
Use the upstream locked `test/unit` packages `istanbul-lib-instrument` 6.0.3
and `istanbul-lib-coverage` 3.2.2. In Bash, from the repository root:

```bash
set -eu
out=$(git rev-parse --absolute-git-dir)
export NODE_PATH="$PWD/test/unit/node_modules${NODE_PATH:+:$NODE_PATH}"
for suite in unit integration combined; do
  files=(migration/tools/graph/test/"$suite".test.cjs)
  if [ "$suite" = combined ]; then files=(migration/tools/graph/test/*.test.cjs); fi
  export GRAPH_COVERAGE_DIR=$(mktemp -d "$out/${suite}XXXXXX")
  NODE_OPTIONS="--require=\"$PWD/migration/tools/graph/test/istanbul.cjs\"" \
    node --test --test-concurrency=1 "${files[@]}"
  node migration/tools/graph/test/static-check.cjs > "$out/$suite.static.json"
done
```

### Linux verification at 1.151.1

The four partitions cover 45 named declarations. Of 17,179 syntax inputs,
21 yielded parse errors, all under fixture directories and none in the
focused neighborhoods. The test index found 77,571 potential registrations
in 4,364 files. The resolver linked 181,741 of 196,334 imports to JS/TS and
1,229 more to other tracked files. The remaining 13,364 include 450 unresolved
relative targets. See [scope and call evidence](evidence/focus.json) for the
full breakdown, errors and report digest. Recomputing four symbol partitions
with cached syntax took about 22 seconds on a shared host. A warm replay took
about 8 seconds and produced byte-identical output.

| Node 24.24.0 lane | Passed | Istanbul lines | Functions | Statements | Branches | V8 branches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Unit](evidence/unit.static.json) | 8 | 236/236 | 34/34 | 290/290 | 233/233 | [211/211](evidence/unit.lcov) |
| [Integration](evidence/integration.static.json) | 3 | 236/236 | 34/34 | 290/290 | 233/233 | [205/205](evidence/integration.lcov) |
| [Combined](evidence/combined.static.json) | 11 | 236/236 | 34/34 | 290/290 | 233/233 | [216/216](evidence/combined.lcov) |

The four handwritten analyzer files are included. The test directory holds
the generated-repository fixtures, unit/integration suites and instrumentation
tests. The earlier V8-only check missed a branch in reverse edge accumulation
and fixture classification. The added tests verify both outcomes against
real repository inputs. Independent QA and platform checks remain separate.

### Next nonvisual candidates

Run `node --test migration/tools/graph/test/range-characterization.cjs` to
check the pinned source directly. This separate test lane reads three verified
Git blobs, transpiles the two original modules and executes two original
RangeMap test bodies with Node assertions. Additional checks exercise special
floating-point values, boundary cases and input immutability. It isolates the
behavior from the browser runner. [Candidate evidence](evidence/range.json)
links the exact tests and explains the shared `IRange` dependency.
