// Run the original numbers suite, including its leak checks, alongside clamp.
import { suite, test, beforeEach, afterEach } from 'node:test';
import '../MIG-000003/loader.mjs';
Object.assign(globalThis, { suite, test, setup: beforeEach, teardown: afterEach });
await import('../../../src/vs/base/test/common/numbers.test.ts');
