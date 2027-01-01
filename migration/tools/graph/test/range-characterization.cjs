// Run original, pinned test bodies and additional boundary checks in Node.
// This is an isolated characterization lane, separate from the browser suite.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');

const revision = '5333c1dd678257d8b3d71cbd683e0923ad2d3d0d';
function original(path, blob) {
	const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
	assert.equal(git('rev-parse', revision + ':' + path).trim(), blob);
	return git('cat-file', 'blob', blob);
}
const code = original('src/vs/base/common/range.ts', '93a1a26914daca5593a02d12bc2bacf3f97cac77');
const list = original('src/vs/base/browser/ui/list/rangeMap.ts', '2fe2b6457cc87221e855ac539878c3c9f5b7bfe5');
const cases = original('src/vs/base/test/browser/ui/list/rangeMap.test.ts', '5ae5e6cd4d7df021ad5b4857ec731e8273198328');

function compile(source) {
	const result = ts.transpileModule(source, {
		compilerOptions: { target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.CommonJS }, reportDiagnostics: true
	});
	assert.deepEqual(result.diagnostics, []);
	return result.outputText;
}
const sourceExports = {};
new Function('exports', 'require', compile(code))(sourceExports, assert.fail);
const { Range } = sourceExports;
const mapExports = {};
new Function('exports', 'require', compile(list))(mapExports, name => {
	assert.equal(name, '../../../common/range.js');
	return sourceExports;
});
const ast = ts.createSourceFile('rangeMap.test.ts', cases, ts.ScriptTarget.Latest, true);
assert.deepEqual(ast.parseDiagnostics, []);
const selected = new Map();
function register(n) {
	if (ts.isCallExpression(n) && n.expression.getText() === 'test' &&
		['intersection', 'multiIntersect'].includes(n.arguments[0].text)) {
		selected.set(n.arguments[0].text, n.arguments[1].getText());
	}
	ts.forEachChild(n, register);
}
register(ast);
assert.deepEqual([...selected.keys()], ['intersection', 'multiIntersect']);
for (const [name, body] of selected) {
	test('upstream RangeMap / ' + name, () => {
		const exec = new Function('assert', 'Range', 'groupIntersect', compile('(' + body + ')();'));
		exec(assert, Range, mapExports.groupIntersect);
	});
}

test('Range.isEmpty retains binary64 subtraction and comparison, including nonfinite inputs', () => {
	for (const [start, end, empty] of [
		[0,0,true], [-0,0,true], [2,-3,true], [-4,-2,false], [0,Number.MIN_VALUE,false],
		[-Number.MAX_VALUE,Number.MAX_VALUE,false], [Number.MAX_VALUE,-Number.MAX_VALUE,true],
		[0,Infinity,false], [0,-Infinity,true], [NaN,0,false], [0,NaN,false],
		[Infinity,Infinity,false], [-Infinity,-Infinity,false]
	]) {
		assert.equal(Range.isEmpty(Object.freeze({start, end})), empty, String([start,end]));
	}
});

test('Range.intersect retains sentinels, signed zero, fractions and NaN propagation', () => {
	for (const [lo, hi, from, to, start, end] of [
		[1,3,3,5,0,0], [4,1,-8,6,0,0], [-0,8,+0,5,+0,5],
		[-1,-0,-2,+0,-1,-0], [0.2,0.8,0.4,0.6,0.4,0.6],
		[NaN,5,0,4,NaN,4], [0,5,1,NaN,1,NaN], [-Infinity,Infinity,-2,4,-2,4]
	]) {
		const one = Object.freeze({start:lo, end:hi});
		const other = Object.freeze({start:from, end:to});
		assert.deepEqual(Range.intersect(one,other), {start,end});
		assert.deepEqual(Range.intersect(other,one), {start,end});
	}
});
