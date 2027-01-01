// Exercise the original list and layout modules with their actual range dependency.
import './loader.mjs';
import assert from 'node:assert/strict';
const { groupIntersect } = await import('../../../src/vs/base/browser/ui/list/rangeMap.ts');
const { layout2d } = await import('../../../src/vs/base/common/layout.ts');
const { Range } = await import('../../../src/vs/base/common/range.ts');

const groups = [1, 5, 10].map((size, i) => ({ range: { start: 10 * i, end: 10 * i + 10 }, size }));
for (const [start, end, length] of [
	[0, 0, 1], [10, 20, 1], [2, 8, 1], [2, 8, 2], [12, 18, 2], [2, 18, 2], [2, 28, 3],
	[0, 10, 2], [8, 5, 1], [-Infinity, Infinity, 3], [NaN, 7, 1], [1, NaN, 1],
	[-0, 10, 1], [0, -0, 1],
	// A finite bound can rule out a group even when the opposite bound is NaN.
	[11, NaN, 2], [NaN, -1, 2]
]) {
	const clipped = groupIntersect({ start, end }, groups.slice(0, length));
	const numbers = [start, end, length, ...clipped.flatMap(g => [g.range.start, g.range.end, g.size])];
	console.log('clip', ...numbers.map(x => Object.is(x, -0) ? '-0' : String(x)));
}

// With a 100px viewport and a 20px anchor at y=40, larger views must
// avoid the anchor horizontally if they cannot fit above or below it.
for (const height of [10, 40, 50, 100]) {
	const view = { width: 10, height };
	const anchor = { top: 40, left: 20, width: 5, height: 20 };
	const { top, left } = layout2d({ top: 0, left: 0, width: 100, height: 100 }, view, anchor);
	assert.equal(left, height <= 40 ? 20 : 25);
	console.log('anchor', top, top + height, anchor.top, anchor.top + anchor.height, left);
}

// Replay the range calculations used by ListView.render, including reversed insertion.
for (const [start, end, from, to] of [[2, 6, 3, 4], [3, 4, 2, 6], [1, 7, 0, 4], [0, 4, 1, 7], [0, 2, 6, 8], [0, 8, 0, 8]]) {
	const before = { start, end };
	const after = { start: from, end: to };
	const remove = Range.relativeComplement(before, after);
	const insert = Range.relativeComplement(after, before).reverse();
	const encode = ranges => ranges.flatMap(r => [r.start, r.end]);
	console.log('rows', start, end, from, to, remove.length, ...encode(remove), ...encode(insert));
}

// Unbounded cuts exercise fragment ordering without treating infinities as row indices.
for (const [start, end, from, to] of [[-Infinity, 8, -Infinity, 3], [0, Infinity, 3, Infinity]]) {
	const parts = Range.relativeComplement({ start, end }, { start: from, end: to });
	assert.equal(parts.length, 2);
	console.log('fragments', start, end, from, to, ...parts.flatMap(r => [r.start, r.end]));
}
