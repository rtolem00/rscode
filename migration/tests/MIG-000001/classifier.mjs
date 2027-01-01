// Load the unmodified editor consumer and resolve its emitted .js import to the TS source.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
	resolve(specifier, context, next) {
		return next(specifier === '../../../base/common/uint.js' ? '../../../base/common/uint.ts' : specifier, context);
	}
});
const { CharacterClassifier } = await import('../../../src/vs/editor/common/core/characterClassifier.ts');

const raw = [-2, 0, 1.9, 254.99, 255, 256, NaN, Infinity];
const native = process.argv.slice(2).map(Number);
assert.equal(native.length, raw.length);
const original = new CharacterClassifier(raw[5]);
const prepared = new CharacterClassifier(native[5]);
for (const base of [65, 1024]) {
	for (const [offset, value] of raw.entries()) {
		original.set(base + offset, value);
		prepared.set(base + offset, native[offset]);
		assert.equal(prepared.get(base + offset), original.get(base + offset));
	}
	original.clear();
	prepared.clear();
	assert.equal(prepared.get(base), 255);
	assert.equal(original.get(base), 255);
}
console.log('classifier matched');
