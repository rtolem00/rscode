// Run the unmodified Code - OSS helper. Each row is eight binary64 words
// (point, A, B, C, in x/y order) followed by the membership bit.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

assert.equal(createRequire(import.meta.url)('typescript/package.json').version, '6.0.2');
const source = new URL('../../../src/vs/base/common/numbers.ts', import.meta.url);
const text = readFileSync(source, 'utf8').replaceAll('\r\n', '\n');
const blob = createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex');
assert.equal(blob, '423eee869140f4dcff8efd6ce2a2d30a1f30c4f9', 'expected Code - OSS 1.151.1 numbers.ts');
const { isPointWithinTriangle } = await import(source.href);
const mode = process.argv[2];
assert.ok(mode === '--characterize' || mode === '--differential');

const bits = Buffer.alloc(8);
function encode(n) {
	bits.writeDoubleBE(n);
	return bits.toString('hex');
}
function capture(values, expected) {
	assert.equal(values.length, 8);
	const hit = isPointWithinTriangle(...values);
	if (expected !== undefined) {
		assert.equal(hit, expected);
	}
	console.log(values.map(encode).join(' '), Number(hit));
}

const a = [0, 0], b = [1, 0], c = [0, 1];
const abc = [...a, ...b, ...c];
// Original assertions in src/vs/base/test/common/numbers.test.ts.
capture([0.25, 0.25, ...abc], true);
capture([2, 2, ...abc], false);
capture([0.5, 0, ...abc], true);
for (const corners of [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
	capture([0.5, 0.5, ...corners.flat()]);
}
for (const point of [a, b, c, [-0, 0.5], [-Number.MIN_VALUE, 0], [0, -Number.MIN_VALUE],
	[0.5, 0.5 - 2 ** -54], [0.5, 0.5 - 2 ** -53], [0.5, 0.5 + 2 ** -53],
	[NaN, 0], [Infinity, 0], [0, -Infinity]]) {
	capture([...point, ...abc]);
}
// Two products of 392 * (1 / 784) sum to less than 1. Dividing each
// numerator directly by 784 would reject this exact geometric midpoint.
capture([1, 7, 0, 0, 2, 0, 0, 14], true);
capture([1, 1, 0, 0, 1, 1, 2, 2]);
capture([0.5, 0.5, 0, 0, 0, 0, 1, 1]);
capture([0, 0, 0, 0, 1, 0, 0, Infinity]);
for (const scale of [2 ** -270, 2 ** -256, 2 ** -255, 2 ** 255, 2 ** 256, Number.MAX_VALUE]) {
	capture([scale / 4, scale / 4, 0, 0, scale, 0, 0, scale]);
}

if (mode === '--differential') {
	let seed = 0x4c3198a5;
	function next() {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		return seed >>> 0;
	}
	function arbitrary() {
		bits.writeUInt32BE(next(), 0);
		bits.writeUInt32BE(next(), 4);
		return bits.readDoubleBE();
	}
	for (let i = 0; i < 4096; i++) {
		capture(Array.from({ length: 8 }, () => next() / 65536 - 32768));
		capture(Array.from({ length: 8 }, arbitrary));
	}
}
