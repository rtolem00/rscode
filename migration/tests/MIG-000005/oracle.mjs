// Each output row names the instance acted on and the returned binary64 bits.
import assert from 'node:assert/strict';
import { Counter } from './counter.mjs';

const counters = [new Counter(), new Counter(), new Counter()];
const buffer = Buffer.alloc(8);
function emit(index, counter) {
	const result = counter.getNext();
	buffer.writeDoubleBE(result);
	console.log(index, buffer.toString('hex'));
	return result;
}
const mode = process.argv[2];
if (mode !== '--precision') {
	const prefix = [0, 0, 1, 0, 1];
	assert.deepEqual(prefix.map(i => emit(i, counters[i])), [0, 1, 0, 2, 1]);
}
if (mode === '--precision') {
	const counter = new Counter();
	const start = 2 ** 24 - 2;
	for (let i = 0; i < start; i++) counter.getNext();
	for (let i = 0; i < 6; i++) assert.equal(emit(0, counter), start + i);
} else if (mode === '--characterize') {
	// Diagnostic seed only. Never add a constructor or setter for this in Rust.
	const diagnostic = new Counter();
	diagnostic._next = Number.MAX_SAFE_INTEGER - 1;
	const high = 2 ** 53;
	assert.deepEqual(Array.from({ length: 5 }, () => emit('seeded', diagnostic)),
		[high - 2, high - 1, high, high, high]);
} else {
	assert.equal(mode, '--differential');
	let seed = 1973;
	for (let i = 0; i < 8192; i++) {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		const index = seed % counters.length;
		if (i % 257 === 0) {
			counters[index] = new Counter();
			console.log('reset', index);
		}
		emit(index, counters[index]);
	}
}
