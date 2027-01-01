// Characterization only. Load the real module without installing its workspace.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const upstream = new URL('../../../src/vs/base/common/uint.ts', import.meta.url);
const source = readFileSync(upstream, 'utf8').replaceAll('\r\n', '\n');
const blob = createHash('sha1').update(`blob ${Buffer.byteLength(source)}\0`).update(source).digest('hex');
assert.equal(blob, '347af57eec20d0dbaf6380784408a32dca65a327', 'uint.ts is no longer the pinned 1.151.1 source');
const { Constants, toUint8, toUint32 } = await import(upstream.href);

console.log([
	Constants.MAX_SAFE_SMALL_INTEGER, Constants.MIN_SAFE_SMALL_INTEGER,
	Constants.MAX_UINT_8, Constants.MAX_UINT_16, Constants.MAX_UINT_32,
	Constants.UNICODE_SUPPLEMENTARY_PLANE_BEGIN
].join(' '));

// Use raw binary64 bits to preserve adjacent floats, signed zero, NaN and infinity.
const bits = Buffer.alloc(8);
function capture(value) {
	bits.writeDoubleBE(value);
	console.log(bits.toString('hex'), toUint8(value), toUint32(value));
}
for (const value of [-Infinity, -1, -0.01, -Number.MIN_VALUE, -0, 0, Number.MIN_VALUE, 0.999,
	1, 2.75, 254.999, 255, 255.01, 256, 65535, 65536, 2147483647, 2147483648, 2147483649,
	4294967294, 4294967295, 4294967295.001, 4294967296, Number.MAX_SAFE_INTEGER, Number.MAX_VALUE,
	Infinity, NaN]) {
	capture(value);
}

if (process.argv.includes('--sample')) {
	for (const pivot of [1, 255, 2 ** 31, 2 ** 32 - 1]) {
		bits.writeDoubleBE(pivot);
		const center = bits.readBigUInt64BE();
		for (const delta of [-1n, 1n]) {
			bits.writeBigUInt64BE(center + delta);
			capture(bits.readDoubleBE());
		}
	}

	// Cover fractions throughout the full 32-bit interval and arbitrary IEEE-754 exponents.
	let state = 0xa54ff53a;
	function next() {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		return state >>> 0;
	}
	for (let i = 0; i < 4096; i++) {
		capture(next() + next() / 2 ** 32);
		bits.writeUInt32BE(next(), 0);
		bits.writeUInt32BE(next(), 4);
		capture(bits.readDoubleBE());
	}
}
