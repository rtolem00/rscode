# MIG-000004 clamp tests

Before Rust implementation, Node 24.22.3 ran Code - OSS 1.151.1 at commit `5333c1dd678257d8b3d71cbd683e0923ad2d3d0d` with the locked `@typescript/typescript6` package 6.0.2. The test hook from MIG-000003 loads the original modules. The oracle validates upstream source hashes and normalizes CRLF for Windows checkouts. Use the repository dependencies or set NODE_PATH to an isolated node_modules containing the locked package as typescript.

| Original behavior | Verification |
| --- | --- |
| src/vs/base/common/numbers.ts, clamp | The upstream numbers.test.ts has no dedicated clamp test. Three new tests in src/numbers/tests.rs cover ordered bounds, reversed bounds, subnormals, infinities, NaN in each position and zero ties. |
| src/vs/editor/common/services/languageFeatureDebounce.ts, FeatureDebounceInformation.default, update and get | tests/clamp.rs compares 24 fresh service instances, each with a default and two cached updates. Cases include negative durations, invalid bounds and a negative subnormal averaged with zero. The oracle executes the original service, feature registry, cache and averaging implementation with a minimal model. |
| src/vs/workbench/contrib/notebook/test/browser/notebookSelection.test.ts, NotebookCellList focus/selection, notebook validate range | The oracle runs all nine original assertions on the original NotebookViewModel.validateRange method extracted via TypeScript AST. Null and undefined bypass clamp. The seven numeric inputs exercise clipping, inversion and selection on a two-cell native slice in tests/clamp.rs. The browser suite remains in place and its UI setup is outside this isolated test. |
| Original binary64 results | tests/clamp_differential.rs compares 17 captured rows, 1,331 Cartesian triples and 4,096 deterministic bit-pattern triples to the live implementation. Each boundaries.txt row encodes value, minimum, maximum and result in hexadecimal. Only NaN payload and sign are canonicalized. |

Run from the repository root. The Rust tests require the implementation commit.

```sh
node migration/tests/MIG-000004/oracle.mjs --boundaries
node migration/tests/MIG-000004/oracle.mjs --debounce
node migration/tests/MIG-000004/oracle.mjs --notebook
node migration/tests/MIG-000004/oracle.mjs --differential
cargo test --locked --lib numbers::tests::clamp
cargo test --locked --test clamp
cargo test --locked --test clamp_differential
```

The tests retain TypeScript as the reference. Production callers still use the original implementation.
