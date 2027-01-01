// Verify the two distinct uses of the word result by PrefixSumComputer.
import assert from 'node:assert/strict';
import { toUint32 } from '../../../src/vs/base/common/uint.ts';

const raw = [-1, NaN, 1.99, 2147483648, 4294967295, Infinity];
const words = process.argv.slice(2).map(Number);
const original = raw.map(toUint32);
assert.deepEqual(words, original);
const values = Uint32Array.of(12, 34, 56);
assert.deepEqual(words.map(index => values[index]), [12, 12, 34, undefined, undefined, undefined]);
const nativeWrites = Uint32Array.from(words);
assert.deepEqual(nativeWrites, Uint32Array.from(original));
console.log(nativeWrites.join(' '));
