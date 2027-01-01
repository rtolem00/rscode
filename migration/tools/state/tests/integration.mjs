import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { interrupt, journal, other, track, unit } from './fixtures.mjs';

function invoke(rows, mutate = () => {}) {
	const dir = mkdtempSync(join(tmpdir(), 'RS Code replay '));
	try {
		const { events, files } = journal(rows);
		mutate(events, files);
		mkdirSync(join(dir, 'evidence'));
		for (const [hash, bytes] of files) writeFileSync(join(dir, 'evidence', hash + '.json'), bytes);
		const log = join(dir, 'journal.json');
		writeFileSync(log, JSON.stringify(events));
		return spawnSync(process.execPath, [join(import.meta.dirname, '..', 'replay.mjs'), log], { encoding: 'utf8' });
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

function load(rows) {
	const result = invoke(rows);
	assert.equal(result.status, 0, result.stderr);
	return JSON.parse(result.stdout);
}

function rejects(rows, pattern, mutate) {
	const result = invoke(rows, mutate);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, pattern);
	assert.equal(result.stdout, '');
}

test('restart reproduces merged output and disjoint work while ineligible units stay blocked', () => {
	const events = [...track(), ...track(other, 'PLANNED', [unit]), ...track('MIG-000003', 'IMPLEMENTING')];
	const snapshot = load(events);
	assert.deepEqual(load(events), snapshot);
	assert.equal(snapshot.units[unit].state, 'MIGRATED');
	assert.equal(snapshot.units[other].state, 'PLANNED');
	assert.deepEqual(Object.keys(snapshot.reservations), [other, 'MIG-000003']);
	const pending = track(other, 'ELIGIBLE', [unit]);
	rejects(pending, /dependency pending/);
	rejects([...track(unit, 'MERGED'), ...pending], /dependency pending/);
	pending.at(-1).unresolved = ['dynamic-import'];
	rejects([...track(), ...pending], /unresolved dependency/);
});

test('same path, descendant, parent, shared lock, nested worktree and capacity fail before producing a snapshot', () => {
	const a = track(unit, 'PLANNED');
	const b = track(other, 'PLANNED');
	for (const [target, value] of [
		['paths', ['SRC/' + unit]], ['paths', ['src/' + unit + '/mod.rs']], ['paths', ['src']],
		['interfaces', ['model/' + unit]], ['worktree', unit + '/other']
	]) {
		const conflict = structuredClone(b);
		conflict.at(-1).assignment[target] = value;
		rejects([...a, ...conflict], /reservation conflict/);
	}
	rejects([...a, ...b, ...track('MIG-000003', 'PLANNED'), ...track('MIG-000004', 'PLANNED')], /writer limit/);
	a.at(-1).assignment.paths = ['Cargo.lock'];
	b.at(-1).assignment.paths = ['.github/workflows/build.yml'];
	rejects([...a, ...b], /reservation conflict/);
	b.at(-1).assignment.paths = ['../Cargo.toml'];
	rejects(b, /unsafe segment/);
});

test('all interruption routes release their scopes and permit only reviewed recovery', () => {
	const failures = ['BLOCKED', 'DEFERRED_GUI', 'IMPLEMENTATION_FIX_REQUIRED', 'TEST_FIX_REQUIRED',
		'COVERAGE_FIX_REQUIRED', 'INTEGRATION_FIX_REQUIRED', 'QA_FIX_REQUIRED', 'DOCUMENTATION_FIX_REQUIRED',
		'CI_FIX_REQUIRED', 'MERGE_CONFLICT', 'LEGACY_REMOVAL_REQUIRED'];
	const events = failures.flatMap((state, index) => {
		const id = 'MIG-' + String(index + 1).padStart(6, '0');
		return [...track(id, 'PR_READY'), interrupt(state, id)];
	});
	const snapshot = load(events);
	assert.deepEqual(Object.keys(snapshot.reservations), []);
	assert.deepEqual(Object.values(snapshot.units).map(x => x.state), failures);
	assert.equal(snapshot.units[other].failures[0].owner, 'migration_planner');
	rejects([...events, track(unit, 'ANALYZED').at(-1)], /reanalysis required/);
	const restart = [...events, interrupt('REANALYSIS_REQUIRED')];
	rejects([...restart, interrupt('REANALYSIS_REQUIRED')], /invalid recovery/);
	const retried = load([...restart, ...track(unit, 'PLANNED').slice(1)]);
	assert.equal(retried.units[unit].failures.length, 1);
	assert.equal(retried.units[unit].pr, undefined);
	assert.deepEqual(Object.keys(retried.reservations), [unit]);
});

test('ledger rejects tampering, skipped stages, self approval, missing coverage and a changed merge', () => {
	const rows = track();
	rejects(rows, /changed evidence/, (events, files) => files.set(events[1].evidence, '{}'));
	rejects(rows, /foreign stage/, events => events[1].evidence = events[2].evidence);
	rejects(rows, /illegal transition/, events => events.splice(2, 1));
	rejects([...rows, interrupt('BLOCKED')], /closed unit/);
	rejects([...track(unit, 'DISCOVERED'), interrupt('CI_FIX_REQUIRED')], /unexpected interruption/);
	for (const [to, change, reason] of [
		['QA_REVIEW', r => r.reviewer = r.assignment.agent, /self approval/],
		['UNIT_VERIFIED', r => r.coverage.functions.covered = 0, /incomplete coverage/],
		['INTEGRATION_VERIFIED', r => r.coverage.branches.total = -1, /unmeasured coverage/],
		['INTEGRATION_VERIFIED', r => r.coverage.contracts.total = 0, /unmeasured coverage/],
		['PR_READY', r => r.pr = null, /GitHub linkage/],
		['CI_VERIFIED', r => r.checks.requiredChecks.result = 'fail', /failed gate/],
		['MERGED', r => r.tree = 'e'.repeat(40), /untested tree/],
		['MIGRATED', r => r.merge = 'b'.repeat(40), /wrong merge/],
	]) {
		const candidate = track(unit, to);
		change(candidate.at(-1));
		rejects(candidate, reason);
	}
});

test('GUI needs a new phase decision after invalidation and old evidence cannot be replayed', () => {
	const rows = [...track(unit, 'ANALYZED'), interrupt('REANALYSIS_REQUIRED'), ...track(unit, 'ELIGIBLE').slice(1)];
	rows.at(-2).surface = 'gui';
	rejects(rows, /GUI deferred/);
	rows.at(-1).nonvisualComplete = true;
	assert.equal(load(rows).units[unit].surface, 'gui');
	rejects(rows, /stale attempt/, events => events.at(-2).evidence = events[1].evidence);
});

test('CLI protects infrastructure inside directory scopes and releases it on interruption', () => {
	const cargo = track(unit, 'PLANNED');
	cargo.at(-1).assignment.paths = ['Cargo.toml'];
	const second = track(other, 'PLANNED');
	for (const directory of ['Docs', 'migration', '.github']) {
		second.at(-1).assignment.paths = [directory];
		rejects([...cargo, ...second], /reservation conflict/);
		rejects([...second, ...cargo], /reservation conflict/);
	}
	second.at(-1).assignment.paths = ['migration/supervisor-events.json'];
	rejects([...cargo, ...second], /reservation conflict/);
	second.at(-1).assignment.paths = ['docs/ARCHITECTURE.md'];
	rejects([...cargo, ...second], /reservation conflict/);
	second.at(-1).assignment.paths = ['.github/workflows', 'migration', 'docs'];
	const afterPause = load([...second, interrupt('BLOCKED', other), ...cargo]);
	assert.deepEqual(Object.keys(afterPause.reservations), [unit]);
	second.at(-1).assignment.paths = ['.github/workflows-archive', 'migration/tools/state/policy.json', 'docs/modules'];
	assert.deepEqual(Object.keys(load([...cargo, ...second]).reservations), [unit, other]);
});
