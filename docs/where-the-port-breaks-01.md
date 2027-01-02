# Which test catches request ID 16,777,217?

**Where the Port Breaks · 01 · 2 January 2027**
RS Code project lead [Ricardo Toledo](https://github.com/rtolem00) · AI agents implemented and tested the port. A separate agent challenged it. [Pinned experiment](https://github.com/rtolem00/rscode/tree/9198aefe9c5fb4883668f7f41fd7db2e584ea33d)

A workspace search starts. Another starts before it finishes. Each needs an ID so the extension host can route progress to the right callback. What if an apparently harmless change in numeric precision made the counter return the same ID twice?

Try this arithmetic illustration in Node.

```sh
node -p "[2**24+1, Math.fround(2**24+1)]"
```

The result is `[ 16777217, 16777216 ]`. The first value uses JavaScript's normal double precision. The second rounds that same value to single precision. At this magnitude the nearest representable single-precision integers are two apart. The tie rounds back to 16,777,216.

**We deliberately introduced this fault in a disposable test copy.** The illustration shows the rounding mechanism. Neither the reference editor nor the checked-in Rust implementation uses that faulty arithmetic. No user incident is claimed.

## What full coverage missed

The [Rust counter](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/crates/base/common/src/numbers.rs) returns the current value, then advances it by one. Short sequences exercised every instrumented line. They never got close to this boundary.

In the isolated Linux library, unit and integration tests separately reached 68/68 lines, 12/12 functions and 16/16 measured branch outcomes. Independent review then asked a different question. If we deliberately break the counter in eight ways, how many defects does each suite detect?

| Suite | First pass | After testing higher IDs through the public API |
| --- | ---: | ---: |
| Unit, with access to private state | 8 of 8 | 8 of 8 |
| Integration with original workspace handlers | 6 of 8 | 7 of 8 |
| Differential comparison with live TypeScript | 6 of 8 | 7 of 8 |

Both public suites now advance a fresh counter 16,777,214 times and inspect the next six IDs. The integration test checks how search callbacks are routed. The differential test compares the returned bits. Both catch the repeated ID. The Rust implementation stayed the same. The tests changed.

A second injected fault wraps the counter early at the safe-integer limit. Walking a public counter up to 2⁵³ is impractical. The [unit test](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/crates/base/common/src/numbers/tests/counter.rs) seeds private state near the limit. The two public suites still miss that fault.

## Replay the original counter

Use a clean copy of [revision 9198aef](https://github.com/rtolem00/rscode/tree/9198aefe9c5fb4883668f7f41fd7db2e584ea33d). From its root, paste this block into Bash with Node 24.24.0. No package installation is needed. The hook resolves two local imports to their TypeScript sources. Node may print an experimental feature warning.

```sh
node --experimental-transform-types --input-type=module <<'JS'
import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
registerHooks({
  resolve(id, context, next) {
    return next(['./assert.js', './errors.js'].includes(id) ? id.slice(0, -3) + '.ts' : id, context)
  }
})
const { Counter } = await import('./src/vs/base/common/numbers.ts')
const ids = new Counter()
for (let i = 0; i < 2 ** 24 - 2; i++) ids.getNext()
const observed = Array.from({ length: 6 }, () => ids.getNext())
console.log(observed)
assert.deepEqual(observed, [16777214, 16777215, 16777216, 16777217, 16777218, 16777219])
JS
```

This checks the six original values only. To compare Rust with TypeScript, follow the [full test setup](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/migration/tests/MIG-000005/README.md) and run both test binaries.

```sh
cargo test --locked -p rscode-base-common --test counter --test counter_differential
```

**Challenge** — In a disposable copy only, replace `self.next += 1.0;` inside `Counter::get_next` with `self.next = f64::from(self.next as f32 + 1.0);`. Run each test binary separately so a failure in one cannot stop the other. Expect each high-ID test to fail. Keep the unmodified run for comparison. Can you catch this mistake with fewer public calls and no seed?

[Report the run or a counterexample in #26](https://github.com/rtolem00/rscode/issues/26). Include the revision, environment, command, any injected change and the first difference. Please omit sensitive details.

## Limits and evidence

The production editor still assigns IDs in TypeScript. The tests control the search transport. Five isolated Rust units had Linux evidence at this revision, with zero production replacements. The original Code - OSS work belongs to Microsoft and upstream contributors. [License and attribution](../LICENSE.txt).

[Independent fault record](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/migration/reports/qa.json) · [Coverage profiles](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/migration/reports/coverage/2027-01-02-linux-x86_64-counter.json) · [Original search contracts](https://github.com/rtolem00/rscode/blob/9198aefe9c5fb4883668f7f41fd7db2e584ea33d/migration/reports/counter-contracts.json) · [Development PR #24](https://github.com/rtolem00/rscode/pull/24)

**Next prediction** — Put a point at (0.5, 0.5) on the triangle A(0, 0), B(1, 0), C(0, 1). Does the helper return the same answer for A-B-C and B-C-A? [Explore the arithmetic in #25](https://github.com/rtolem00/rscode/issues/25). [Roadmap](../ROADMAP.md)
