// Exercise every export against the real TypeScript module at the pinned revision.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const file = new URL('../../../src/vs/base/common/range.ts', import.meta.url);
const code = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
assert.equal(createHash('sha1').update(`blob ${Buffer.byteLength(code)}\0`).update(code).digest('hex'),
	'93a1a26914daca5593a02d12bc2bacf3f97cac77');
const { Range } = await import(file.href);
assert.deepEqual(Object.keys(Range).sort(), ['intersect', 'intersects', 'isEmpty', 'relativeComplement']);

// Preserve signed zeros; JS does not promise any particular NaN payload.
const buffer = Buffer.alloc(8);
function bits(n) {
	if (Number.isNaN(n)) { return 'nan'; }
	buffer.writeDoubleBE(n);
	return buffer.toString('hex');
}
function emit(a, b, c, d) {
	const one = Object.freeze({ start: a, end: b });
	const other = Object.freeze({ start: c, end: d });
	const overlap = Range.intersect(one, other);
	const parts = Range.relativeComplement(one, other);
	console.log(...[a, b, c, d].map(bits), Range.isEmpty(one), Range.intersects(one, other),
		bits(overlap.start), bits(overlap.end), parts.length, ...parts.flatMap(r => [bits(r.start), bits(r.end)]));
}

for (const entry of [
	[0, 0, 0, 0], [0, 3, 3, 6], [3, 6, 0, 3], [1, 9, 3, 7], [1, 9, 7, 3],
	[3, 7, 1, 9], [1, 9, 5, 5], [3.5, 12, 5, 12], [-0, 3, +0, 4], [-1, -0, -2, +0],
	[-Infinity, Infinity, -2, 3], [Infinity, Infinity, 0, Infinity], [NaN, 4, 0, 8],
	[1, 3, NaN, 2], [0, 5, 1, NaN], [0, NaN, 3, 9]
]) { emit(...entry); }
if (process.argv.includes('--sample')) {
	const values = [-Infinity, -2, -0, 0, Number.MIN_VALUE, 1.75, Number.MAX_VALUE, Infinity, NaN];
	for (const a of values) for (const b of values)
		for (const c of values) for (const d of values) emit(a, b, c, d);
	let seed = 0x51a17e;
	function next() {
		seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
		return (seed | 0) / 65536;
	}
	for (let i = 0; i < 4096; i++) emit(next(), next(), next(), next());
}
