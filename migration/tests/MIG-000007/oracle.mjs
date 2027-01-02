// Probe the pinned class itself. Represent numeric values as binary64 words
// except for NaN, whose sign and payload are outside the number contract.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

assert.equal(createRequire(import.meta.url)('typescript/package.json').version, '6.0.2');
const file = new URL('../../../src/vs/base/common/numbers.ts', import.meta.url);
const text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const blob = createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest('hex');
assert.equal(blob, '423eee869140f4dcff8efd6ce2a2d30a1f30c4f9', 'expected Code - OSS 1.151.1 numbers.ts');
const { MovingAverage } = await import(file.href);

const bits = Buffer.alloc(8);
function encode(n) {
	assert.equal(typeof n, 'number');
	if (Number.isNaN(n)) { return 'NaN'; }
	bits.writeDoubleBE(n);
	return bits.toString('hex');
}

const mode = process.argv[2];
if (mode === '--precision') {
	// Private diagnostic only. Public callers cannot set the counter.
	const diagnostic = new MovingAverage();
	diagnostic._n = Number.MAX_SAFE_INTEGER;
	for (let i = 0; i < 4; i++) {
		const value = diagnostic.update(2 ** 53);
		assert.equal(diagnostic._n, 2 ** 53);
		assert.equal(value, diagnostic.value);
		console.log(encode(diagnostic._n), encode(value));
	}
} else {
	assert.ok(mode === '--characterize' || mode === '--differential');
	const means = [];
	function reset(id) {
		means[id] = new MovingAverage();
		const initial = means[id].value;
		assert.equal(initial, 0);
		console.log(id, 'reset', encode(initial));
	}
	function update(id, sample) {
		const result = means[id].update(sample);
		assert.equal(result, means[id].value);
		console.log(id, encode(sample), encode(result));
	}

	// Same delays in opposite order, interleaved across two independent owners.
	reset(0);
	reset(1);
	const delays = [76, 91, 126, 130, 149, 160];
	for (const [i, delay] of delays.entries()) {
		update(0, delay);
		update(1, delays[delays.length - i - 1]);
	}
	assert.equal(means[0].value, 122);
	assert.equal(means[1].value, 121.99999999999999);

	for (const sequence of [
		[1e16, 1, -1e16],
		[1, 0, 0, 0, 0, 0, 0],
		[-0, -0, 0],
		[Number.MIN_VALUE, 0, -Number.MIN_VALUE],
		[Number.MAX_VALUE, -Number.MAX_VALUE, 0],
		[Infinity, 1, 0], [-Infinity, -Infinity], [NaN, 0],
	]) {
		reset(0);
		for (const sample of sequence) { update(0, sample); }
	}

	if (mode === '--differential') {
		let seed = 0x841c2335;
		function next() {
			seed ^= seed << 13;
			seed ^= seed >>> 17;
			seed ^= seed << 5;
			return seed >>> 0;
		}
		// Bounded durations and values spanning arbitrary exponents. Restart
		// periodically to keep an early NaN from masking later behavior.
		for (let i = 0; i < 4096; i++) {
			if (i % 128 === 0) { reset(0); }
			if (i % 16 === 0) { reset(1); }
			update(0, next() / 2 ** 20);
			bits.writeUInt32BE(next(), 0);
			bits.writeUInt32BE(next(), 4);
			update(1, bits.readDoubleBE());
		}
	}
}
