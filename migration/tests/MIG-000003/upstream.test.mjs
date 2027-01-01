// Run original RangeMap and layout cases with the existing leak checks enabled.
import { suite, test, beforeEach, afterEach } from 'node:test';
import './loader.mjs';
Object.assign(globalThis, { suite, test, setup: beforeEach, teardown: afterEach });
await import('../../../src/vs/base/test/browser/ui/list/rangeMap.test.ts');
await import('../../../src/vs/base/test/common/layout.test.ts');
