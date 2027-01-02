# MIG-000007 · Online mean

The [Code - OSS class](../../src/vs/base/common/numbers.ts#L40) maps to [MovingAverage](../../crates/base/common/src/numbers.rs) in rscode-base-common. [Issue 28](https://github.com/rtolem00/rscode/issues/28) stays open for the native consumers. The [test map](../../migration/tests/MIG-000007/README.md) covers both consumers and the isolated library.

## A one-millisecond difference

The [debounce service](../../src/vs/editor/common/services/languageFeatureDebounce.ts#L100) uses the mean to choose a default interval. These observations use supplied inputs, with one duration per model or per feature. The result is a calculated interval. No benchmark was run.

| Duration samples in ms | Final binary64 mean | Default interval |
| --- | ---: | ---: |
| 76, 91, 126, 130, 149, 160 | 122 | 122 ms |
| 160, 149, 130, 126, 91, 76 | 121.99999999999999 | 121 ms |
| 103, 70, 233, 50 | 114 | 114 ms |

The mathematical average in the first two rows is identical. In the second row the accumulated value is one representable number below 122. The service converts to a signed 32-bit integer before fallback and clamping. The last row catches a different mistake. Replacing division by multiplication by a rounded reciprocal gives 113.99999999999999 and the consumer would select 113 ms.

## State and callers

Each stream starts at positive zero with a divisor of one. The update adds the difference divided by the current divisor, then increments that divisor. It returns the same value as a subsequent read. Keep both fields in binary64. At 2^53 the next increment no longer changes the divisor. Overflow, subnormals and nonfinite results follow the original operations. No compensated sum, reset on overflow or public state injection is part of the contract. One stream needs two numbers and no per-sample allocation.

The feature service first averages cached model values. Its second aggregation averages the defaults of other features, which have already undergone integer conversion. In the [duration loop](../../src/vs/workbench/api/node/extHostTunnelService.ts#L217) the first four samples are skipped. Each delay is the greater of 2,000 ms and twenty times the mean. These caller policies stay outside the Rust type.

The TypeScript implementations still run in production. Retire the old class only when both service paths and the duration loop have moved to verified native callers, the shared exports have been rechecked and platform and application checks pass. Test adapters are confined to isolated processes. They introduce no application dependency.
