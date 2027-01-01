// Load the original release in memory with the existing Node test hook.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

assert.equal(createRequire(import.meta.url)('typescript/package.json').version, '6.0.2');
export function verifySource(path, digest) {
	const url = new URL('../../../src/vs/' + path, import.meta.url);
	const source = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
	assert.equal(createHash('sha256').update(source).digest('hex'), digest, path);
}
verifySource('base/common/numbers.ts', '2598d701b60fe02af4e6c9b44c2d71cd084ebcf3a2097b4ce7e30b56daef7fe7');
export const { Counter } = await import('../../../src/vs/base/common/numbers.ts');
