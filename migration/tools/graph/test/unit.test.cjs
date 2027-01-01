const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { symlinkSync, mkdirSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { repo, cli, changeRoot } = require('./fixtures.cjs');
const { syntax, index } = require('../index.cjs');
const { link, neighborhood, components } = require('../modules.cjs');
const { partition } = require('../symbols.cjs');
const { analyze } = require('../analyze.cjs');

test('retain literal, dynamic, missing and type-only imports, and source test identities', () => {
	const data = syntax('suite.ts', `
		import type { T } from './types';
		export * from './foo';
		const bad = require();
		import(dynamicPath);
		suite('effect', () => { test.skip('x', f); it(computed, g); it(); });`);
	assert.deepEqual(data.imports.map(e => [e.kind, e.typeOnly, e.name]), [
		['import', true, './types'], ['export', false, './foo'], ['require', false, null], ['import', false, null]
	]);
	assert.deepEqual(data.tests.map(t => [t.callee, t.scope, t.literal]), [
		['test.skip', ['effect', 'x'], true], ['it', ['effect', '<dynamic>'], false], ['it', ['effect', '<dynamic>'], false]
	]);
	assert.equal(new Set(data.tests.map(t => t.id)).size, 3);
	assert.ok(syntax('bad.ts', 'function {').syntaxErrors.length);
});

test('relink aliases through a barrel, preserving uncertain package and platform edges', () => {
	const records = new Map(Object.entries({
		'a.ts': "import './b.js'; import 'electron'; import 'node:fs'; import 'dep'; require(dynamic); import './gone'; import './package'; import './style.css'; import '../a.ts'",
		'b.ts': 'export const x = 0;',
		'barrel.ts': "export * from './a.js'",
		'user.ts': "import './barrel.js'; import './a.js'",
		'leaf.ts': '', 'package/start.ts': ''
	}).map(([file, src]) => [file, syntax(file, src)]));
	const { reverse, unresolved } = link(records, new Map([['/package/package.json','{"main":"start.js"}']]), new Set(['style.css']));
	assert.deepEqual(neighborhood('a.ts', records, reverse), ['a.ts', 'b.ts', 'barrel.ts', 'package/start.ts', 'user.ts']);
	assert.deepEqual(neighborhood('leaf.ts', records, reverse), ['leaf.ts']);
	assert.equal(unresolved, 6);
	assert.equal(reverse.get('a.ts').length, 2);
	assert.equal(records.get('a.ts').imports[7].nonSource, 'style.css');
	assert.deepEqual(records.get('a.ts').imports.map(e => e.boundary),
		[undefined, 'electron', 'node', 'package-or-alias', 'computed', 'missing', undefined, undefined, 'missing']);
});

test('SCCs distinguish mutually dependent group, repeated edges, type and external edges', () => {
	const edges = [['a', 'b'], ['b', 'a'], ['a', 'z'], ['z', 'b', 'type'], ['e', 'z'],
		['b', 'x'], ['f', 'a'], ['a', 'b']].map(([from,to,kind]) => ({ from, to, kind }));
	assert.deepEqual(components(['a','b','z','f'].map(id => ({ id })), edges), [['z'], ['a','b'], ['f']]);
});

test('cache reuse and partial catalog survive interrupted analysis', t => {
	const files = Object.fromEntries(Array.from({ length: 1000 }, (_, n) => [n+'.ts', 'export {};']));
	const { root } = repo(t, { ...files, 'tsconfig.json': '{}', 'package.json': '{}', 'README.md': '#' });
	const p = [];
	const first = index(root, x => p.push(x));
	const second = index(root, x => p.push(x));
	assert.equal(first.fingerprint, second.fingerprint);
	assert.deepEqual(first.records, second.records);
	assert.deepEqual(p[0], { indexed: 1000, parsed: 1000 });
	assert.deepEqual(p.at(-1), { indexed: 1000, parsed: 0 });
});

test('index refuses symlinked source', t => {
	const { root, git } = repo(t, { 'a.ts': 'export {}' });
	symlinkSync('a.ts', join(root, 'b.ts'));
	git('add', 'b.ts');
	assert.throws(() => index(root, () => {}), /symlink/);
});

test('checker retains aliases, ambiguity, captured values, global calls, assignments, async and types', t => {
	const { root } = repo(t, {
		'a.ts': `export interface Item { id: number }
			export function f(x: number): number;
			export function f(x: number) { return x ? g(x-1) : 1; }
			export function g(v: number) { return f(v); }
			export const n = 3;
			export class Consumer { constructor() { const value = f(2); } }
			export const work = async (p: Item[]) => { let i=0; i++; i=n; await call(p[i]); return Math.abs(i); };
			missingGlobal();`,
		'b.ts': "import { f as run } from './a.js'; export const result = run(4);"
	});
	changeRoot(t, root);
	const graph = partition('a.ts', ['a.ts','b.ts']);
	assert.ok(graph.groups.some(block => block.join(',') === 'a.ts#f,a.ts#g'));
	assert.ok(graph.edges.some(edge => edge.from === 'b.ts#result' && edge.to === 'a.ts#f' && edge.kind === 'call'));
	assert.ok(graph.edges.some(edge => edge.kind === 'type' && edge.to === 'a.ts#Item'));
	assert.ok(graph.edges.some(e => e.from === 'a.ts#Consumer.constructor' && e.to === 'a.ts#f'));
	assert.ok(graph.uncertain.some(u => u.name === 'missingGlobal'));
	assert.ok(graph.uncertain.some(u => u.reason === 'overload-or-duplicate'));
	assert.deepEqual(graph.nodes.find(n => n.id === 'a.ts#work').effects, ['async','closure','computed','invoke','write']);
});

test('query enforces scope, identifies malformed sources and records selected direct tests', t => {
	const { root, git } = repo(t, {
		'a.ts': 'export const x=1;', 'bad.ts': 'let x = ;',
		't.ts': "import { x } from './a.js'; test('positive', () => x);"
	});
	mkdirSync(join(root, 'colorize-fixtures'));
	writeFileSync(join(root, 'colorize-fixtures', 'snippet.ts'), 'const x = ;');
	git('add', 'colorize-fixtures');
	changeRoot(t, root);
	const p = [];
	const run = () => analyze(['a.ts', 'bad.ts'], o => p.push(o));
	const first = run();
	assert.deepEqual(run(), first);
	assert.equal(p.at(-1).hit, true);
	assert.equal(first.partitions[0].testCandidates[0].behavior, 'positive');
	assert.deepEqual(first.partitions[1].syntaxFailures, ['bad.ts']);
	assert.equal(first.stats.parseFailures, 2);
	assert.equal(first.stats.fixtureParseFailures, 1);
	assert.throws(() => analyze(['unknown.ts'], () => {}), /tracked/);
	const child = spawnSync(process.execPath, [cli, 'bad.ts'], { cwd: root, encoding: 'utf8' });
	assert.equal(child.status, 0, child.stderr);
	assert.equal(JSON.parse(child.stdout).stats.parseFailures, 2);
});

test('separate structural and runtime references, preserve closures and mutable captures', t => {
	const { root } = repo(t, {
		'lib.ts': `export interface Shape { n: number; read(): number }
			export let globalCount = 0;
			export function query(x: Shape) { return x.n; }
			export function bind(x: Shape, cb: () => number) {
				function read() { return ++globalCount + cb() + x.read(); }
				return { read, globalCount };
			}
			export class Base {}
			export class Sub extends Base {}
			export interface Named extends Shape { name: string }`
	});
	changeRoot(t, root);
	const graph = partition('lib.ts', ['lib.ts']);
	const byName = name => graph.nodes.find(n => n.id === 'lib.ts#' + name);
	assert.deepEqual(byName('query').runtime, []);
	assert.deepEqual(byName('globalCount').effects, ['mutable-binding']);
	assert.deepEqual(byName('bind').effects, ['closure','indirect-call','invoke','shared-mutable','write']);
	assert.equal(graph.edges.filter(e => e.from === 'lib.ts#bind' && e.to === 'lib.ts#globalCount').length, 2);
	assert.deepEqual(byName('Sub').runtime, ['lib.ts#Base']);
	assert.deepEqual(byName('Named').runtime, []);
});
