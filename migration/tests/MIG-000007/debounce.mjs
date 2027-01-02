// Capture the unchanged debounce service, then drive it with Rust answers in a
// second test process. Nothing in the application imports this test adapter.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { buffer } from 'node:stream/consumers';

function pinned(path, digest) {
	const url = new URL('../../../src/vs/' + path, import.meta.url);
	const text = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
	assert.equal(createHash('sha256').update(text).digest('hex'), digest, path);
	return url.href;
}
const numbers = pinned('base/common/numbers.ts', '2598d701b60fe02af4e6c9b44c2d71cd084ebcf3a2097b4ce7e30b56daef7fe7');
const service = pinned('editor/common/services/languageFeatureDebounce.ts', '535d2b150fbe8c1b74c3474bfef97fae854ce2f3f2168370cba253d0c687df54');
const { MovingAverage } = await import(numbers);
const { LanguageFeatureRegistry } = await import('../../../src/vs/editor/common/languageFeatureRegistry.ts');
const { NullLogService } = await import('../../../src/vs/platform/log/common/log.ts');
const { URI } = await import('../../../src/vs/base/common/uri.ts');

assert.ok(process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--replay'));
const replies = process.argv[2] ? await buffer(process.stdin) : undefined;
const calls = [];
let instances = 0;

// Big-endian instance ID, operation (0 = read, 1 = update) and binary64 input.
// Each reply echoes the full request followed by one binary64 result.
function compare(id, operation, input, expected) {
	const request = Buffer.alloc(13);
	request.writeUInt32BE(id);
	request[4] = operation;
	request.writeDoubleBE(input, 5);
	const index = calls.length;
	calls.push(request);
	if (!replies) {
		return expected;
	}
	const offset = index * 21;
	assert.ok(offset + 21 <= replies.length, 'missing reply at call ' + index);
	assert.deepEqual(replies.subarray(offset, offset + 13), request, 'request mismatch at call ' + index);
	const native = replies.readDoubleBE(offset + 13);
	// Strict equality here uses Object.is, preserving signed zero and treating
	// all NaNs alike. JavaScript makes no contract about their payload bits.
	assert.equal(native, expected, 'mean mismatch at call ' + index);
	return native;
}

class ObservedMean {
	#id = instances++;
	#original = new MovingAverage();

	update(sample) {
		return compare(this.#id, 1, sample, this.#original.update(sample));
	}

	get value() {
		return compare(this.#id, 0, 0, this.#original.value);
	}
}

// Only redirect the service's own import. Keep its cache, window, clamp,
// registry and model lookup logic intact. Remove the hook after linking.
async function loadService() {
	const wrapper = 'data:text/javascript,' + encodeURIComponent(
		`export * from ${JSON.stringify(numbers)}; export const MovingAverage = globalThis.rscodeObservedMean;`
	);
	globalThis.rscodeObservedMean = ObservedMean;
	const hook = registerHooks({
		resolve(specifier, context, next) {
			if (context.parentURL === service && specifier === '../../../base/common/numbers.js') {
				return { url: wrapper, shortCircuit: true };
			}
			return next(specifier, context);
		}
	});
	try {
		return await import(service);
	} finally {
		hook.deregister();
		delete globalThis.rscodeObservedMean;
	}
}

const { LanguageFeatureDebounceService } = await loadService();
function freshService() {
	return new LanguageFeatureDebounceService(new NullLogService(), { isBuilt: true, isExtensionDevelopment: false });
}
function feature(owner) {
	return owner.for(new LanguageFeatureRegistry(), 'completion');
}
function model(id) {
	return { id: String(id), uri: URI.parse(`file:///model-${id}.js`), getLanguageId: () => 'javascript' };
}

// The exact mean is 122 in either order. Reverse accumulation lands one
// binary64 step below it, and the service truncates before choosing a delay.
const samples = [76, 91, 126, 130, 149, 160];
// With the four other samples a rounded reciprocal would change 114 to 113.
for (const [values, expected] of [
	[samples, 122], [samples.toReversed(), 121], [[103, 70, 233, 50], 114]
]) {
	const oneFeature = feature(freshService());
	const manyFeatures = freshService();
	assert.equal(oneFeature.default(), 75);
	for (const [id, sample] of values.entries()) {
		assert.equal(oneFeature.update(model(id), sample), sample);
		assert.equal(feature(manyFeatures).update(model(id), sample), sample);
	}
	assert.equal(oneFeature.default(), expected);
	assert.equal(oneFeature.get(model('unseen')), expected);
	assert.equal(feature(manyFeatures).default(), expected);
}

// Feature defaults are truncated separately before averaging across features.
const owner = freshService();
const first = feature(owner);
first.update(model('a'), 60);
first.update(model('b'), 103);
assert.equal(first.default(), 81);
const second = feature(owner);
assert.equal(second.default(), 81);
second.update(model('c'), 122.75);
assert.equal(feature(owner).default(), 101);

// Exceptional arithmetic affects later reads. Preserve the raw values in the
// trace even when the public integer fallback produces the same default.
for (const values of [
	[Number.MIN_VALUE, 0, -Number.MIN_VALUE],
	[Number.MAX_VALUE, -Number.MAX_VALUE, 0],
	[Infinity, 1, 0], [1e16, 1, -1e16]
]) {
	const info = feature(freshService());
	for (const [id, sample] of values.entries()) {
		info.update(model(id), sample);
	}
	assert.equal(info.default(), 75);
}

// Coerce the raw window average to int32 before fallback and clamping.
for (const [value, expected] of [
	[0, 75], [0.9, 75], [-100, 50], [6000, 2500], [NaN, 75], [Infinity, 75], [2 ** 32 + 73, 73]
]) {
	const info = feature(freshService());
	info.update(model('edge'), value);
	assert.equal(info.default(), expected);
}

assert.ok(instances > 0, 'service did not use the observed mean');
if (replies) {
	assert.equal(replies.length, calls.length * 21, 'surplus replies');
	console.log('verified', instances, calls.length);
} else {
	process.stdout.write(Buffer.concat(calls));
}
