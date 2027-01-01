const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { writeFileSync, readFileSync, symlinkSync, mkdirSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { repo, cli, changeRoot } = require('./fixtures.cjs');
const { analyze } = require('../analyze.cjs');

function query(root, ...files) {
	const child = spawnSync(process.execPath, [cli, ...files], { cwd: root, encoding: 'utf8' });
	assert.equal(child.status, 0, child.stderr);
	return { data: JSON.parse(child.stdout), log: child.stderr.trim().split('\n').map(l => JSON.parse(l)) };
}

test('Git + CLI + compiler preserve qualified references through re-exports and update callers', t => {
	const { root, cache, git } = repo(t, {
		'tsconfig.json': '{}',
		'package.json': '{"type":"module"}',
		'README.md': 'ignore',
		'core.ts': `import type { T } from './types.js';
			export function odd(x: number): boolean;
			export function odd(x: number) { return x ? even(x - 1) : false; }
			export function even(v: number) { return !odd(v); }
			export class Box { constructor(y: number) { const use = odd(y); } }
			export const dispatch = async (jobs: T[]) => {
				let i = 0; i++; i = 0; await processJob(jobs[i]); return Math.abs(i);
			};
			unknownBoot();
			import('node:net');
			import(name);
			require();
			import './pkg';
			import 'electron'; import 'other'; import './missing.js';`,
		'types.ts': 'export interface T { id: number }',
		'api.ts': "export { even as safe } from './core.js';",
		'user.ts': "import { safe } from './api.js'; export const res = safe(3);",
		'suite.ts': `import { odd } from './core.js';
			describe('calc', () => { test('odd', () => odd(3)); it.skip(title(), fn); it(); });`,
		'corrupt.ts': 'let a = ;',
		...Object.fromEntries(Array.from({ length: 1000 }, (_, n) => [n+'.js', '// unrelated module']))
	});
	mkdirSync(join(root,'pkg'));
	writeFileSync(join(root,'pkg','package.json'), '{"main":"entry.js"}');
	writeFileSync(join(root,'pkg','entry.ts'), 'export const k=0;');
	git('add','pkg');
	const { data, log } = query(root, 'corrupt.ts','core.ts','core.ts');
	assert.equal(log[0].indexed, 1000);
	assert.equal(data.stats.sources, 1007);
	assert.equal(data.partitions.length, 2);
	const [first, other] = data.partitions;
	assert.equal(first.file, 'core.ts');
	assert.deepEqual(first.imports.map(e => e.to || e.boundary),
		['types.ts','node','computed','computed','pkg/entry.ts','electron','package-or-alias','missing']);
	assert.deepEqual(other.syntaxFailures, ['corrupt.ts']);
	assert.ok(first.edges.some(e => e.from === 'user.ts#res' && e.to === 'core.ts#even' && e.kind === 'call'));
	assert.ok(first.edges.some(e => e.from === 'core.ts#dispatch' && e.to === 'types.ts#T' && e.kind === 'type'));
	assert.ok(first.groups.some(g => g.join(',') === 'core.ts#even,core.ts#odd'));
	assert.deepEqual(first.nodes.find(n => n.id === 'core.ts#dispatch').effects, ['async','closure','computed','invoke','write']);
	assert.ok(first.edges.some(e => e.from === 'core.ts#Box.constructor' && e.to === 'core.ts#odd'));
	assert.ok(first.uncertain.some(e => e.reason === 'overload-or-duplicate'));
	assert.ok(first.uncertain.some(e => e.name === 'unknownBoot'));
	const tests = JSON.parse(readFileSync(join(cache, 'tests.json')));
	assert.deepEqual(first.testCandidates, tests.tests);
	assert.equal(tests.tests.length, 3);
	assert.deepEqual(tests.tests[0].scope, ['calc','odd']);
	assert.deepEqual(tests.modulesByTestFile, [['suite.ts',['core.ts']]]);
	const repeat = query(root, 'core.ts','corrupt.ts');
	assert.deepEqual(repeat.data, data);
	assert.equal(repeat.log.at(-1).hit, true);
	writeFileSync(join(root,'user.ts'), "import { safe } from './api.js'; export const copy = safe;");
	changeRoot(t, root);
	const progress = [];
	const modified = analyze(['core.ts','corrupt.ts'], o => progress.push(o));
	assert.equal(progress.at(-2).hit, false);
	assert.equal(progress.at(-1).hit, true);
	assert.notEqual(modified.partitions[0].key, first.key);
	assert.ok(modified.partitions[0].edges.some(e => e.kind === 'read' && e.from === 'user.ts#copy'));
	assert.deepEqual(modified.partitions[1], other);
	writeFileSync(join(root, 'tsconfig.json'), '{"compilerOptions":{"strict":true}}');
	const changed = analyze(['corrupt.ts'], () => {});
	assert.notEqual(changed.compiler, data.compiler);
	assert.notEqual(changed.partitions[0].key, other.key);
});

test('reject untracked inputs and tracked symbolic links before consuming their contents', t => {
	const { root, git } = repo(t, { 'a.ts': 'export {}' });
	writeFileSync(join(root,'private.ts'), 'export const outside = true');
	const child = spawnSync(process.execPath, [cli,'private.ts'], { cwd: root, encoding: 'utf8' });
	assert.notEqual(child.status, 0);
	assert.match(child.stderr, /Expected tracked source path/);
	symlinkSync('private.ts', join(root, 'link.ts'));
	git('add','link.ts');
	const linked = spawnSync(process.execPath, [cli,'a.ts'], { cwd: root, encoding: 'utf8' });
	assert.notEqual(linked.status, 0);
	assert.match(linked.stderr, /Review symlink/);
});

test('track non-source imports, fixture diagnostics and mutable captures without inventing runtime interfaces', t => {
	const { root, git } = repo(t, {
		'entry.ts': `import './theme.css'; import '../entry.ts';
			export let state = 0;
			interface Config { value: number; load(): void }
			export function pure(c: Config) { return c.value; }
			export function use(c: Config, cb: () => void) {
				function capture() { ++state; c.load(); cb(); }
				return { state, capture };
			}
			class Service {}
			export class Child extends Service {}
			export interface Metadata extends Config { path: string }`,
		'theme.css': 'body { color: red; }',
		'broken.ts': 'let broken = ;'
	});
	mkdirSync(join(root, 'fixtures'));
	writeFileSync(join(root, 'fixtures', 'sample.ts'), 'export const x = ;');
	git('add', 'fixtures');
	const { data } = query(root, 'entry.ts', 'fixtures/sample.ts');
	assert.equal(data.stats.parseFailures, 2);
	assert.equal(data.stats.fixtureParseFailures, 1);
	assert.equal(data.stats.nonSource, 1);
	assert.equal(data.stats.externalOrUnresolved, 1);
	const [file, fixture] = data.partitions;
	assert.equal(file.imports[0].nonSource, 'theme.css');
	assert.equal(file.imports[1].boundary, 'missing');
	assert.deepEqual(fixture.syntaxFailures, ['fixtures/sample.ts']);
	const byName = name => file.nodes.find(n => n.id === 'entry.ts#' + name);
	assert.deepEqual(byName('pure').runtime, []);
	assert.deepEqual(byName('state').effects, ['mutable-binding']);
	assert.deepEqual(byName('use').effects, ['closure','indirect-call','invoke','shared-mutable','write']);
	assert.deepEqual(byName('use').runtime, ['entry.ts#state']);
	assert.deepEqual(byName('Child').runtime, ['entry.ts#Service']);
	assert.deepEqual(byName('Metadata').runtime, []);
});
