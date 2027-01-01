# Native coverage and parity

The Linux x86-64 development check covers three modules in `rscode-base-common`. The measured code contains ten handwritten functions. The public constants have no executable counters and are checked by value. The crate root only declares modules. Each independent suite must cover every measurable production line, function and branch outcome. The combined run is supplementary.

| Suite | Tests | Lines | Functions | Branch outcomes | Regions |
| --- | ---: | ---: | ---: | ---: | ---: |
| Unit | 13 | 60/60 | 10/10 | 16/16 | 66/66 |
| Integration | 7 | 60/60 | 10/10 | 16/16 | 66/66 |
| Combined including differential | 24 | 60/60 | 10/10 | 16/16 | 66/66 |

| Module | Lines | Functions | Branch outcomes | Regions |
| --- | ---: | ---: | ---: | ---: |
| [uint](modules/uint.md) | 9/9 | 2/2 | 2/2 | 10/10 |
| [numbers](modules/clamp.md) | 15/15 | 4/4 | 4/4 | 22/22 |
| [range](modules/range.md) | 36/36 | 4/4 | 10/10 | 34/34 |

## Reproduce locally

Run the [stable tests](TESTING.md) first. Use Bash, Python 3, cargo-llvm-cov 0.9.4 and the pinned coverage toolchain. Separate clean runs prevent differential or unit execution from contributing to the integration profile. Keep the reports outside target so each clean step preserves the previous result.

```bash
set -euo pipefail
out=$(mktemp -d)
echo "Local coverage in $out"
for suite in ut it combined; do
  case "$suite" in
    ut) args=(--lib) ;;
    it) args=(--test uint --test rot --test range --test clamp) ;;
    combined) args=(--lib --tests) ;;
  esac
  cargo +nightly-2026-12-20 llvm-cov clean --workspace
  cargo +nightly-2026-12-20 llvm-cov --workspace --locked --branch "${args[@]}" \
    --json --output-path "$out/$suite.json" --ignore-filename-regex '[/\\]tests([/\\]|\.rs$)'
  python3 - "$out/$suite.json" <<'PYTHON'
import json, pathlib, sys
data = json.loads(pathlib.Path(sys.argv[1]).read_text())["data"][0]
expected = {"uint.rs": (9, 2, 2, 10), "numbers.rs": (15, 4, 4, 22), "range.rs": (36, 4, 10, 34)}
metrics = ("lines", "functions", "branches", "regions")
seen = set()
for record in data["files"]:
    path = pathlib.Path(record["filename"])
    if path.name in seen or path.name not in expected or path.parent != pathlib.Path.cwd() / "crates/base/common/src":
        raise SystemExit(f"Review unexpected source {path}")
    seen.add(path.name)
    for metric, count in zip(metrics, expected[path.name]):
        measured = record["summary"][metric]
        if measured["covered"] != count or measured["count"] != count:
            raise SystemExit(f"Review {path.name} {metric} {measured}")
if seen != set(expected):
    raise SystemExit(f"Missing modules {set(expected) - seen}")
print("All expected production counters covered", sys.argv[1])
PYTHON
done
```

The source filter covers the current dedicated test paths under tests/ and the modules' tests.rs files. Review every new file and the test list before changing expected denominators. A missing source, renamed test or unmeasured metric must be investigated. Doctests run on stable outside the coverage profile. New executable tooling requires its own [test reports](TESTING.md).

## Integration and regression evidence

| Unit | Integrated contract | Negative or boundary evidence |
| --- | --- | --- |
| MIG-000001 | Real classifier receives converted bytes | Overflow, negatives, NaN and reset |
| MIG-000001 | Signed indices and unsigned writes round-trip through JavaScript typed arrays | Out-of-range indices and sign-bit transitions |
| MIG-000002 | Original grid validator across 4,225 insertion positions | Invalid indices on both sides of the range |
| MIG-000002 | Public rotation result selects an item from a Rust slice | Empty collection and NaN |
| MIG-000003 | Group clipping compared with 16 original consumer executions | Empty, reversed, infinite and NaN endpoints |
| MIG-000003 | Four placements from the original layout function | Touching and overlapping intervals |
| MIG-000003 | Six visible-row transitions on native storage | Nested and disjoint ranges, reversed insertion order |
| MIG-000003 | Two unbounded cuts checked against the original complement function | Equal infinities retain each fragment and its position |
| MIG-000004 | 24 debounce sessions against the original service | Negative durations, reversed bounds and nonfinite inputs |
| MIG-000004 | Notebook selection on a native slice compared with seven numeric ranges | Inverted or clipped ranges, plus two upstream nullish checks |

The shared minimum and maximum helpers moved to numbers.rs with the same branch logic. Rotation itself still has no instrumented branch. The changed denominators reflect this move and the added clamp function. See [the numeric contract](modules/clamp.md).

The independent integration run requires all seven test names. The range integration test exercises four boundaries through 28 scenarios. Its row checks exercise the ordering of list operations. Browser DOM behavior remains unverified. The 28,696 differential inputs, 86 original regression tests and five doctests are additional evidence. Production callers still execute TypeScript. A passing coverage gate cannot establish production integration, performance parity or final migration status.

For each reviewed revision, record the platform, exact tree, test counts, denominators, missing lines and contract evidence alongside earlier results. Review material changes per module. The measurements above refer only to the isolated development library on Linux.
