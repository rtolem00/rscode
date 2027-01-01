import assert from 'node:assert/strict';
import fs from 'node:fs';
import { basename } from 'node:path';
import test from 'node:test';
import { replay } from '../state.mjs';
import { interrupt, journal, other, stages, track, unit } from './fixtures.mjs';

function run(entries) {
	const { events, files } = journal(entries);
	return replay(events, name => files.get(name));
}

test('a complete verified predecessor unlocks work and releases reservations', () => {
	const result = run([...track(), ...track(other, 'PLANNED', [unit])]);
	assert.equal(result.units[unit].state, 'MIGRATED');
	assert.equal(result.units[unit].merge, 'd'.repeat(40));
	assert.equal(result.units[other].state, 'PLANNED');
	assert.deepEqual(Object.keys(result.reservations), [other]);
	assert.throws(() => run([...track(unit, 'UNIT_VERIFIED'), ...track(other, 'ELIGIBLE', [unit])]), /dependency pending/);
	assert.throws(() => run(track(unit, 'ELIGIBLE', [other])), /dependency pending/);
});

test('every stage is mandatory and each failing check vetoes progress', () => {
	for (const to of stages.slice(1)) {
		for (const check of Object.keys(track(unit, to).at(-1).checks)) {
			const rows = track(unit, to);
			rows.at(-1).checks[check].result = 'pending';
			assert.throws(() => run(rows), /failed gate/);
		}
		const rows = track(unit, to);
		rows.splice(-2, 1);
		assert.throws(() => run(rows), /unknown or closed unit|illegal transition/);
	}
	assert.throws(() => run([...track(), interrupt('REANALYSIS_REQUIRED')]), /closed unit/);
	assert.throws(() => run([...track(unit, 'PLANNED'), interrupt('MISSING')]), /unknown stage/);
});

test('coverage must be measured by independent suites and on the implemented revision', () => {
	for (const [stage, alter, message] of [
		['UNIT_VERIFIED', r => r.coverage.lines.covered--, /incomplete/],
		['UNIT_VERIFIED', r => r.suite = 'COMBINED', /wrong suite/],
		['UNIT_VERIFIED', r => r.coverage.functions.total = 0, /unmeasured/],
		['UNIT_VERIFIED', r => r.coverage.branches.total = null, /unmeasured/],
		['INTEGRATION_VERIFIED', r => r.coverage.contracts.covered--, /incomplete/],
		['DIFFERENTIAL_VERIFIED', r => r.revision = 'e'.repeat(40), /stale/],
		['QA_REVIEW', r => r.reviewer = r.assignment.agent.toUpperCase(), /self approval/],
		['PR_READY', r => r.issue = null, /GitHub linkage/],
		['MERGED', r => r.base = 'e'.repeat(40), /base changed/],
		['MERGED', r => r.tree = 'e'.repeat(40), /untested tree/],
		['MIGRATED', r => r.merge = 'e'.repeat(40), /wrong merge/],
	]) {
		const rows = track(unit, stage);
		alter(rows.at(-1));
		assert.throws(() => run(rows), message);
	}
});

test('reservations exclude cross-platform aliases, shared interfaces and workspace churn', () => {
	const a = track(unit, 'PLANNED');
	const b = track(other, 'PLANNED');
	for (const [field, value] of [
		['agent', a.at(-1).assignment.agent], ['branch', a.at(-1).assignment.branch], ['worktree', unit],
		['paths', ['src']], ['paths', ['SRC/' + unit + '/file.rs']], ['interfaces', ['model/' + unit]]
	]) {
		const changed = structuredClone(b);
		changed.at(-1).assignment[field] = value;
		assert.throws(() => run([...a, ...changed]), /reservation conflict/);
	}
	const three = [...a, ...b, ...track('MIG-000003', 'PLANNED')];
	assert.equal(Object.keys(run(three).reservations).length, 3);
	assert.throws(() => run([...three, ...track('MIG-000004', 'PLANNED')]), /writer limit/);
	a.at(-1).assignment.paths = ['Cargo.toml'];
	b.at(-1).assignment.paths = ['Cargo.lock'];
	assert.throws(() => run([...a, ...b]), /reservation conflict/);
	b.at(-1).assignment.paths = ['src/../Cargo.lock'];
	assert.throws(() => run(b), /unsafe segment/);
});

test('failures release reservations, route owners and force a new analysis before retry', () => {
	const interrupted = [...track(unit, 'PR_READY'), interrupt('CI_FIX_REQUIRED')];
	assert.equal(run(interrupted).units[unit].failures[0].owner, 'github_engineer');
	assert.throws(() => run([...interrupted, track(unit, 'CI_VERIFIED').at(-1)]), /reanalysis required/);
	const recovery = [...interrupted, interrupt('REANALYSIS_REQUIRED'), ...track(unit, 'ANALYZED').slice(1)];
	const state = run(recovery);
	assert.equal(state.units[unit].state, 'ANALYZED');
	assert.equal(state.units[unit].pr, undefined);
	assert.deepEqual(Object.keys(state.reservations), []);
	const invalidate = [...track(unit, 'PLANNED'), interrupt('REANALYSIS_REQUIRED')];
	assert.deepEqual(Object.keys(run(invalidate).reservations), []);
	assert.throws(() => run([...invalidate, interrupt('REANALYSIS_REQUIRED')]), /invalid recovery/);
	assert.throws(() => run([...track(unit, 'DISCOVERED'), interrupt('QA_FIX_REQUIRED')]), /unexpected interruption/);
});

test('CLI resolves reports by digest relative to the journal', async t => {
	const { events, files } = journal(track(unit, 'ANALYZED'));
	const previous = process.argv;
	process.argv = [...previous.slice(0, 2), 'sample.json'];
	const originalRead = fs.readFileSync;
	t.mock.method(fs, 'readFileSync', (path, ...args) => {
		if (path === 'sample.json') return JSON.stringify(events);
		if (typeof path === 'string' && path.endsWith('.json')) return files.get(basename(path, '.json'));
		return originalRead(path, ...args);
	});
	const print = t.mock.method(console, 'log', () => {});
	try {
		await import('../replay.mjs');
	} finally {
		process.argv = previous;
	}
	assert.equal(JSON.parse(print.mock.calls[0].arguments[0]).units[unit].state, 'ANALYZED');
});

test('a deferred graphic cannot reuse an old analysis or start before nonvisual completion', () => {
	const rows = [...track(unit, 'ANALYZED'), interrupt('DEFERRED_GUI'), interrupt('REANALYSIS_REQUIRED'), ...track(unit, 'ELIGIBLE').slice(1)];
	rows.at(-2).surface = 'gui';
	assert.throws(() => run(rows), /GUI deferred/);
	rows.at(-1).nonvisualComplete = true;
	assert.equal(run(rows).units[unit].attempt, 1);
	rows.at(-2).attempt = 0;
	assert.throws(() => run(rows), /stale attempt/);
});

test('a containing directory reserves the shared infrastructure writer in either order', () => {
	const cargo = track(unit, 'PLANNED');
	cargo.at(-1).assignment.paths = ['Cargo.toml'];
	const second = track(other, 'PLANNED');
	for (const scope of ['docs', 'MIGRATION', '.GitHub', '.github/workflows', '.github/workflows/nested/check.yml',
		'docs/ARCHITECTURE.md', 'migration/migration-manifest.json', 'rust-toolchain.toml']) {
		second.at(-1).assignment.paths = ['src/extra', scope];
		assert.throws(() => run([...cargo, ...second]), /reservation conflict/, scope);
		assert.throws(() => run([...second, ...cargo]), /reservation conflict/, scope);
	}
	second.at(-1).assignment.paths = ['docs/modules', 'migration/tests/example.json', '.github/workflows-archive'];
	const result = run([...cargo, ...second]);
	assert.deepEqual(Object.keys(result.reservations), [unit, other]);
	assert.ok(!result.reservations[other].resources.includes('shared/infrastructure'));
});
