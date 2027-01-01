# Code - OSS file inventory

The reference object is `5333c1dd678257d8b3d71cbd683e0923ad2d3d0d` (1.151.1). The inventory records all **22,589** tracked entries, including a symbolic link and executable modes. It excludes untracked output and directories. It remains a snapshot of the original release after native code lands. Keep migration and removal status in the migration manifest.

## Reading the data

[summary.json](summary.json) groups the entries by disposition, format, Git mode and responsibility. [files.ndjson.gz](files.ndjson.gz) contains one UTF-8 JSON object per path in Git tree order. Each record includes the original path, blob ID and mode, a source-area owner, a format, zero or more overlapping tags and one disposition. The checksum in the summary covers decompressed bytes, allowing different gzip implementations.

From the repository root, use Node 24 to inspect a single file or list all deferred visual sources.

```sh
node -e "const z = require('node:zlib'), fs = require('node:fs'); for (const line of z.gunzipSync(fs.readFileSync('migration/inventory/files.ndjson.gz')).toString().trim().split('\n')) { const row = JSON.parse(line); if (row.path === process.argv[1] || row.disposition === process.argv[1]) console.log(line) }" src/vs/base/common/strings.ts
gzip -dc migration/inventory/files.ndjson.gz | grep '"disposition":"DEFER_TO_GUI_PHASE"'
```

## Classification and limits

These are **provisional file dispositions**. The planner must resolve each executable symbol's dependencies, callers, tests, behavior and ownership before scheduling it. The generator reads paths, modes and content markers directly from the pinned Git object. It never executes upstream source. Its path patterns and text markers are deliberately separate from the symbol graph.

- Preserve legal notices and component governance manifests, including those under fixture and vendored directories. Test workspaces, recordings, captures, golden files and source examples stay available for replay.
- Keep declarations and existing Rust available for compatibility review. Preserve shell integration and completions where the shell itself must source the files. Revisit each such contract before removing a legacy runtime.
- Record visually coupled code through known widget, GPU and rendering paths, CSS and HTML, DOM and canvas references, and styling imports. A browser service can remain an earlier nonvisual candidate. Inspect mixed files at symbol level. Executable test harnesses keep their tooling disposition even when exercising graphics.
- Regenerate known derived protocol and metadata files. Two build files contain generation markers inside templates, so they remain handwritten tooling. The generated tag, regular expressions and folder names cannot prove provenance or justify a coverage exclusion.
- The nine blocked files comprise two build executables, two V8 headers, the Visual C++ runtime DLL and four PSReadLine DLLs. Review their remaining consumers, permissions, provenance and platform requirements before replacing or removing them.
- Tags for security, vendoring, test tiers and dependencies support follow-up review. They are hints. Test counts require individual test IDs, and transitive third-party dependencies require lockfile and license analysis. Asset retention conveys no distribution authorization.

## Regeneration and verification

Use Git with the baseline commit and blobs available. The generator overwrites the two reports in the given existing output directory. The integration suite generates a fresh pair in a temporary directory, compares the uncompressed bytes and summary, checks each Git path, blob and mode, and verifies that a missing repository fails without publishing output. A Git path containing both accented and Han characters exposed a quoted path in the initial independent cross-check. That cross-check now requests unquoted non-ASCII paths and retains the strict whole-tree comparison.

```sh
node migration/inventory/generate.mjs migration/inventory

for suite in unit integration combined
do
    files="migration/inventory/tests/$suite.mjs"
    if [ "$suite" = combined ]; then files='migration/inventory/tests/*.mjs'; fi
    node --experimental-test-coverage --test-coverage-include='migration/inventory/*.mjs' \
        --test-coverage-lines=100 --test-coverage-functions=100 --test-coverage-branches=100 \
        --test-reporter=spec --test-reporter-destination=stdout \
        --test-reporter=lcov --test-reporter-destination="$suite.lcov" --test $files || exit 1
done
```

Both production modules are in scope. Tests live in `tests/`. Unit tests isolate Git and the filesystem at their I/O boundaries. Integration tests run the real CLI, Git and filesystem in a temporary directory. [Verification evidence](verification.json) records the local run. Node reports V8 branch ranges, which do not cover all possible regular expression matches. Cross-platform validation and independent review remain open.
