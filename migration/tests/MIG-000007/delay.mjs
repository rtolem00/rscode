// Only the arithmetic statements are executed. No service or clock is started.
import '../MIG-000003/loader.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';

const ts = createRequire(import.meta.url)('typescript');
function pinned(file, id) {
	const url = new URL('../../../src/vs/' + file, import.meta.url);
	const text = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
	const blob = createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');
	assert.equal(blob, id, file);
	return text;
}
pinned('base/common/numbers.ts', '423eee869140f4dcff8efd6ce2a2d30a1f30c4f9');
const { MovingAverage } = await import('../../../src/vs/base/common/numbers.ts');
const source = pinned('workbench/api/node/extHostTunnelService.ts', '1d30f78847caeb8e07183cfcdda838304c151d9d');
const ast = ts.createSourceFile('consumer.ts', source, ts.ScriptTarget.Latest, true);
const owner = ast.statements.find(s => ts.isClassDeclaration(s) && s.name?.text === 'NodeExtHostTunnelService');
const method = name => owner.members.find(m => ts.isMethodDeclaration(m) && m.name.getText(ast) === name).body;
const body = method('$registerCandidateFinder');
const loop = body.statements.find(ts.isWhileStatement).statement;
const guard = loop.statements.find(s => ts.isIfStatement(s) && s.expression.getText(ast).startsWith('scanCount++'));
const result = loop.statements.find(s => ts.isVariableStatement(s) && s.declarationList.declarations[0].name.getText(ast) === 'delay');
const delay = compileFunction(method('calculateDelay').getText(ast), ['movingAverage']);
const run = compileFunction(`
	let scanCount = 0;
	return samples.map(timeTaken => {
		${guard.getText(ast)}
		${result.getText(ast)}
		return delay;
	});
`, ['samples', 'movingAverage']);

const answers = process.argv[2]?.split(',').map(Number);
let index = 0;
const traces = [];
function check(samples, expected) {
	const reference = new MovingAverage();
	const updates = [];
	const proxy = {
		update(sample) {
			updates.push(sample);
			return reference.update(sample);
		},
		get value() {
			const current = reference.value;
			const supplied = answers ? answers[index] : current;
			assert.equal(supplied, current, 'mean before delay ' + index);
			index++;
			return supplied;
		}
	};
	assert.deepEqual(run.call({ calculateDelay: delay }, samples, proxy), expected);
	assert.deepEqual(updates, samples.slice(4));
	traces.push(samples.join(','));
}

check([900, 800, 700, 600, 40, 160, 101, 201],
	[2000, 2000, 2000, 2000, 2000, 2000, 2006.6666666666665, 2510]);
check([1, 5, 6, 7, 250, 0, 0], [2000, 2000, 2000, 2000, 5000, 2500, 2000]);
if (answers) {
	assert.equal(answers.length, index);
	console.log('verified', index);
} else {
	console.log(traces.join('\n'));
}
