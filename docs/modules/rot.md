# MIG-000002 · Index rotation

The function rot at src/vs/base/common/numbers.ts line 28 has no free variables, imports, calls or side effects in its body. The parent module imports assert for randomChance. The oracle compiles the original numbers, assert and errors modules. No initialization logic belongs to rot. The target is rscode_base_common::numbers::rot in crates/base/common/src/numbers.rs. Only that function is in scope.

The seven static callers use the result as a position. Grid validation accepts an insertion at the end. SCM quick diff cycles between changes, SCM history cycles through colors and the SCM view cycles through repositories and resource groups. None of these UI callers has been replaced. Keep numbers.ts for its other exports and the seven consumers.

Two remainders and the intermediate addition preserve negative moduli, negative zero, nonfinite values and rounding. A positive modulo helper that skips the addition on positive input would lose precision parity. The resulting f64 must be checked before conversion into an integer position. There is no allocation, state mutation or unsafe code. No performance advantage is assumed.

The upstream numbers.test.ts covers token counts and triangles, with no direct rot case. All original tests remain. UT checks repeated wraps, fractions, overflow, rounding and special values. The rot integration target checks 4,225 valid insertion positions against the actual upstream validateIndex declaration and checks invalid inputs against the original validator. Selection tests cover both boundaries and empty results. This does not test the complete GUI. The differential target compares 256 captured boundary pairs plus 4,096 deterministic pairs to live TypeScript. Compare NaNs by category and other results bit for bit. Regenerate fixtures only after reviewing upstream drift.

Run cargo test --locked --workspace with Node 24 and the pinned TypeScript API resolvable by Node. The three JavaScript modules and grid validator run only inside tests. No JS dependency enters the application library. [Independent Linux checks](../COVERAGE.md) passed for this isolated unit. Production integration remains blocked.
