# MIG-000003 · Half-open numeric ranges

[Code - OSS base ranges](../../src/vs/base/common/range.ts) map to [rscode_base_common::range](../../crates/base/common/src/range.rs). The similarly named editor text range is a different contract.

| Original | Native | Contract |
| --- | --- | --- |
| IRange | Range | Mutable start and end fields, both binary64. Functions receive value copies and never modify inputs. |
| IRangedGroup | RangedGroup | A range and a binary64 size. RangeMap independently declares a structurally matching interface. |
| Range.isEmpty | Range::is_empty | Subtract start from end before comparison. Equal infinities produce a NaN difference, so the result is false. |
| Range.intersect | Range::intersect | Return positive-zero endpoints for disjoint, touching and empty intersections. Maxima prefer positive zero and minima prefer negative zero. Both propagate NaN. |
| Range.intersects | Range::intersects | Negate the emptiness of the intersection, preserving the exact early disjointness test. |
| Range.relativeComplement | Range::relative_complement | Return up to two fragments in prefix then suffix order. An interior zero-width cut splits the range. Reversed cuts can produce overlapping fragments. |

The module has no imports, mutable globals or asynchronous behavior. The only application-owned runtime calls are internal. Intersection and emptiness feed the predicate, and emptiness filters the complement. The native extrema helpers preserve the behavior of JavaScript Math.max and Math.min for all binary64 values. NaN payloads have no API meaning. Only the complement allocates storage, with no heap allocation when no fragment survives.

The focused graph and caller review identified eight importers. IconLabel clips highlights, ListView computes row updates, RangeMap clips groups, and layout2d uses both axis checks. The other files are the RangeMap and ListView tests and two type consumers in InlayHintsController and NotebookCellListView. Rendering remains deferred. Keep the shipping module until native replacements cover all consumers and the integrated list, layout, highlighting, editor and notebook checks pass. No runtime adapter was added.

See [test evidence](../../migration/tests/MIG-000003/README.md). Independent Linux review passed after the integration suite grew from 24 to 28 scenarios. The initial results file records the earlier run. See the [recheck](../COVERAGE.md) for the added NaN and infinite endpoint contracts. Production integration remains blocked. The shared binary64 helpers moved into [numbers](clamp.md) with MIG-000004. Run both modules together.
