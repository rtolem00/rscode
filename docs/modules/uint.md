# MIG-000001 · Numeric limits and conversions

The pinned [source](../../src/vs/base/common/uint.ts) maps to [rscode_base_common::uint](../../crates/base/common/src/uint.rs). This single-file unit contains no imports, mutable state, external calls or platform-specific behavior. The six enum members are public constants of the same names in the Rust module. The small-integer limits use i32, the Unicode boundary uses u32 and each unsigned limit uses its corresponding width.

| Original | Native contract | Why it matters |
| --- | --- | --- |
| toUint8 | f64 → u8, truncate and saturate, NaN becomes zero | CharacterClassifier stores compact ASCII values. Minimap intensity is truncated before assignment to a clamped array. |
| toUint32 | f64 → i64, zero for negatives and NaN, signed low word in range, unsigned maximum above range | PrefixSumComputer uses the result for indices, counts, comparisons and writes. Preserve signed results until a particular operation requires unsigned storage. |

Both functions are safe, allocation-free, constant-time numeric operations. Every returned integer is exactly representable in binary64. Inputs outside the TypeScript number contract would require separate coercion by a future binding.

## Integration status

The focused static graph records 32 direct importing files including tests. Four byte calls span CharacterClassifier and two minimap modules. Six word calls are in PrefixSumComputer, with a seventh in its test helper. Other users import constants for base, editor and workbench code. This analysis covers the original base module only. The extension copy remains separate.

The [test map and reproduction commands](../../migration/tests/MIG-000001/README.md) cover Rust library behavior, selected caller contracts, differential checks and original regression cases. Node and the TS compiler are test dependencies only. The shipping TypeScript module remains in use. Remove it once all consumers have verified native replacements, the compiler graph shows no remaining imports, and the affected editor and workbench suites pass on the integrated branch. Independent Linux review passed the [isolated library checks](../COVERAGE.md). Production integration remains blocked until the callers are replaced and verified.
