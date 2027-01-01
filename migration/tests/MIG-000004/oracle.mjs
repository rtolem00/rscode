// Test only. Load the unchanged TypeScript modules with the Node 24 test hook.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
assert.equal(require('typescript/package.json').version, '6.0.2');
const ts = require('typescript');
function original(path, digest) {
	const source = readFileSync(new URL('../../../src/vs/' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
	assert.equal(createHash('sha256').update(source).digest('hex'), digest, path);
	return source;
}
original('base/common/numbers.ts', '2598d701b60fe02af4e6c9b44c2d71cd084ebcf3a2097b4ce7e30b56daef7fe7');
const { clamp } = await import('../../../src/vs/base/common/numbers.ts');
const buffer = Buffer.alloc(8);
function bits(value) {
	assert.equal(typeof value, 'number');
	buffer.writeDoubleBE(value);
	return Number.isNaN(value) ? '7ff8000000000000' : buffer.toString('hex');
}

const tiny = Number.MIN_VALUE;
const cases = [
	[-11, 0, 9], [12, 0, 9], [0.25, 0, 9], [-0, 0, 1], [0, -0, 1],
	[0, -1, -0], [-0, -1, 0], [-0, -0, -0], [-0, 0, -0], [5, 9, 3],
	[NaN, 1, 2], [-Infinity, NaN, 0], [Infinity, 0, NaN], [-Infinity, -2, 1],
	[Infinity, -1, Infinity], [tiny, -1, 1], [-tiny, -1, 1]
];

async function debounce() {
	original('editor/common/services/languageFeatureDebounce.ts', '535d2b150fbe8c1b74c3474bfef97fae854ce2f3f2168370cba253d0c687df54');
	const { LanguageFeatureDebounceService } = await import('../../../src/vs/editor/common/services/languageFeatureDebounce.ts');
	const { LanguageFeatureRegistry } = await import('../../../src/vs/editor/common/languageFeatureRegistry.ts');
	const { URI } = await import('../../../src/vs/base/common/uri.ts');
	const { NullLogService } = await import('../../../src/vs/platform/log/common/log.ts');
	const model = { id: 'test', uri: URI.parse('file:///example.js'), getLanguageId: () => 'javascript' };
	for (const [sample, min, max] of [...cases, [-0, -0, 0], [0, 0, 0], [-tiny, 0, 1], [-tiny, -1, 0], [120, 25, 80], [0, 25, 80], [42, 25, 80]]) {
		const service = new LanguageFeatureDebounceService(new NullLogService(), { isBuilt: true });
		const info = service.for(new LanguageFeatureRegistry(), 'completion', { min, max });
		const cold = info.get(model);
		assert.equal(cold, info.default());
		const measured = info.update(model, sample);
		assert.equal(info.get(model), measured);
		// A second zero sample halves a negative subnormal to negative zero.
		const second = info.update(model, 0);
		assert.equal(info.get(model), second);
		console.log([sample, min, max, cold, measured, second].map(bits).join(' '));
	}
}

function notebook() {
	// Isolate the original method from browser-only CSS and renderer initialization.
	const path = 'workbench/contrib/notebook/browser/viewModel/notebookViewModelImpl.ts';
	const source = original(path, '7b7457ac612a6a7984fbd96fc54ebcab40e621f96f37dd79a21acefce3fda970');
	const file = ts.createSourceFile(path, source, ts.ScriptTarget.ES2024);
	const model = file.statements.find(s => ts.isClassDeclaration(s) && s.name?.text === 'NotebookViewModel');
	const method = model.members.find(m => ts.isMethodDeclaration(m) && m.name.text === 'validateRange');
	const js = ts.transpileModule('class Model { ' + method.getText(file) + ' }', {
		compilerOptions: { target: ts.ScriptTarget.ES2024 }
	}).outputText;
	const validate = new Function('clamp', js + '\nreturn Model.prototype.validateRange;')(clamp).bind({ length: 2 });
	// NotebookCellList focus/selection > notebook validate range (notebookSelection.test.ts).
	assert.equal(validate(null), null);
	assert.equal(validate(undefined), null);
	for (const [start, end, lo, hi] of [
		[0, 0, 0, 0], [0, 2, 0, 2], [0, 3, 0, 2], [-1, 3, 0, 2],
		[-1, 1, 0, 1], [2, 1, 1, 2], [2, -1, 0, 2]
	]) {
		const range = validate({ start, end });
		assert.deepEqual(range, { start: lo, end: hi });
		console.log(start, end, range.start, range.end);
	}
}

function emit(value, min, max) {
	console.log([value, min, max, clamp(value, min, max)].map(bits).join(' '));
}
switch (process.argv[2]) {
	case '--debounce': await debounce(); break;
	case '--notebook': notebook(); break;
	case '--boundaries': for (const row of cases) emit(...row); break;
	case '--differential': {
		for (const row of cases) emit(...row);
		const edges = [-Infinity, -Number.MAX_VALUE, -1, -tiny, -0, 0, tiny, 1, Number.MAX_VALUE, Infinity, NaN];
		for (const x of edges) for (const lo of edges) for (const hi of edges) emit(x, lo, hi);
		let seed = 1973;
		const word = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
		function next() {
			buffer.writeUInt32BE(word(), 0);
			buffer.writeUInt32BE(word(), 4);
			return buffer.readDoubleBE();
		}
		for (let i = 0; i < 4096; i++) emit(next(), next(), next());
		break;
	}
	default: throw new Error('Choose --boundaries, --differential, --notebook or --debounce');
}
