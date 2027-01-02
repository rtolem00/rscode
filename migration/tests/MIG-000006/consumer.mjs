// Isolated contract test. Replay SafeTriangle's original calls with Rust answers.
// Only the two verified declarations run here. No DOM or application is started.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';

const ts = createRequire(import.meta.url)('typescript');
function source(file, expected) {
	const url = new URL('../../../src/vs/base/' + file, import.meta.url);
	const text = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
	const blob = createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');
	assert.equal(blob, expected, 'unexpected source for ' + file);
	return text;
}
source('common/numbers.ts', '423eee869140f4dcff8efd6ce2a2d30a1f30c4f9');
const { isPointWithinTriangle } = await import('../../../src/vs/base/common/numbers.ts');
const dom = source('browser/dom.ts', 'b046e0442869a87b512b85a60fdbca6c66e7f95b');
const cases = source('test/browser/dom.test.ts', '753f3c4d5febe066cf56e5e9e158c87aaec32f56');
const ast = ts.createSourceFile('dom.ts', dom, ts.ScriptTarget.Latest, true);
const declarations = ast.statements.filter(node => ts.isClassDeclaration(node) && node.name?.text === 'SafeTriangle');
assert.equal(declarations.length, 1);
const suiteStart = cases.indexOf("suite('SafeTriangle',");
const suiteEnd = cases.indexOf("suite('AnimationFrameScheduler',", suiteStart);
assert.ok(suiteStart >= 0 && suiteEnd > suiteStart);
const code = declarations[0].getText(ast).replace(/^export /, '') + '\n' + cases.slice(suiteStart, suiteEnd);
const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2024 } }).outputText;
const run = compileFunction(js + '\nreturn SafeTriangle;', ['isPointWithinTriangle', 'assert', 'suite', 'test']);

const answers = process.argv[2];
const calls = [];
function compare(...args) {
	const expected = isPointWithinTriangle(...args);
	const index = calls.length;
	calls.push(args);
	if (answers === undefined) {
		return expected;
	}
	const answer = answers[index];
	assert.equal(answer, expected ? '1' : '0', 'native answer for call ' + index + ' with ' + args);
	return answer === '1';
}

const completed = [];
const SafeTriangle = run(compare, assert, (name, fn) => fn(), (name, fn) => {
	fn();
	completed.push(name);
});
assert.deepEqual(completed, ['works', 'other dirations']);

function check(bounds, point, expected) {
	const [left, right, top, bottom] = bounds;
	const target = { getBoundingClientRect: () => ({ left, right, top, bottom }) };
	const triangle = new SafeTriangle(0, 0, target);
	const start = calls.length;
	assert.equal(triangle.contains(...point), expected);
	return calls.slice(start).map(args => args.slice(4));
}
// The first hit stops traversal. A miss reaches the bottom-right to top-left pair.
const wrapped = [65546.75, 65556.25, 65546.75, 65556.25];
assert.deepEqual(check(wrapped, [5, 5], true), [[10, 10, 20, 10]]);
assert.deepEqual(check(wrapped, [25, 25], false), [
	[10, 10, 20, 10], [20, 10, 10, 20], [10, 20, 20, 20], [20, 20, 10, 10]
]);
assert.deepEqual(check([65516, 65526, 65516, 65526], [-5, -5], true)[0], [-20, -20, -10, -20]);
// At this midpoint, reciprocal multiplication and direct division disagree.
check([0, 2, 0, 14], [1, 7], true);
check([0, 2, 0, 14], [NaN, 7], false);
check([10, 20, 10, 20], [0, 0], true);
// The first pair rejects its corner, but a later pair contains that point.
assert.equal(check([10, 20, 10, 20], [10, 10], true).length, 2);
check([10, 20, 10, 20], [10, 20], false);

// Moving one binary64 step can cross a strict edge or move a hit to a
// different pair. A tolerance would also swallow the two exterior points.
const unitBox = [0, 1, 1, 2];
const step = 2 ** -53;
assert.equal(check(unitBox, [-step, 0.5], false).length, 4);
assert.equal(check(unitBox, [0, 0.5], true).length, 1);
assert.equal(check(unitBox, [0.5, 0.5 - step], false).length, 4);
assert.equal(check(unitBox, [0.5, 0.5], true).length, 1);
assert.equal(check(unitBox, [0.5, 1 - step], true).length, 1);
assert.equal(check(unitBox, [0.5, 1], true).length, 2);

// Both signed zeros compare equal to zero. Each sign reaches a different
// barycentric coordinate through the original first corner pair.
for (const x of [0, -0]) {
	assert.equal(check([-1, 0, -1, 0], [x, 0], true).length, 1);
}

if (answers !== undefined) {
	assert.equal(answers.length, calls.length);
	console.log('verified', calls.length);
} else {
	for (const args of calls) {
		const bytes = Buffer.alloc(64);
		args.forEach((value, i) => bytes.writeDoubleBE(value, i * 8));
		console.log(bytes.toString('hex'));
	}
}
