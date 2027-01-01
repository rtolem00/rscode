import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import policy from './policy.json' with { type: 'json' };

const { pipeline, interruptions, maxWriters } = policy;
const stages = Object.keys(pipeline);
const at = state => stages.indexOf(state);
const unitId = /^MIG-[0-9]{6,}$/;
const sha = /^(?!0{40}$)[a-f0-9]{40}$/;
const positive = value => Number.isSafeInteger(value) && value > 0;

function text(value) {
	assert(typeof value === 'string' && value.trim(), 'expected nonempty text');
	return value;
}

// Reserve portable repository-relative names, including parent/child overlaps.
// Worktree keys refer to siblings under one supervisor-owned directory.
function key(path) {
	assert(/^[\w.@+-]+(?:\/[\w.@+-]+)*$/.test(text(path)), 'invalid resource');
	assert(path.split('/').every(part => !part.endsWith('.')), 'unsafe segment');
	return path.toLowerCase();
}

function overlaps(a, b) {
	return a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
}

const sharedPaths = ['file/cargo.toml', 'file/cargo.lock', 'file/rust-toolchain.toml',
	'file/docs/architecture.md', 'file/.github/workflows'];

function coversInfrastructure(resource) {
	// Direct migration/*.json manifests share a lock with their containing directory.
	return sharedPaths.some(path => overlaps(resource, path))
		|| /^file\/migration(?:\/[^/]+\.json(?:\/.*)?)?$/.test(resource);
}

function reserve(reservations, id, assignment) {
	const { agent, branch, worktree, paths, interfaces } = assignment;
	assert(Array.isArray(paths) && paths.length && Array.isArray(interfaces), 'missing scopes');
	assert(Object.keys(reservations).length < maxWriters, 'writer limit');
	assert.notEqual(key(branch), 'main', 'task branch required');
	const keys = ['agent/' + key(agent), 'branch/' + key(branch), 'worktree/' + key(worktree),
		...paths.map(path => 'file/' + key(path)), ...interfaces.map(name => 'api/' + key(name))];
	if (keys.some(coversInfrastructure)) {
		keys.push('shared/infrastructure');
	}
	for (const { resources } of Object.values(reservations)) {
		for (const a of resources) {
			assert(!keys.some(b => overlaps(a, b)), 'reservation conflict');
		}
	}
	reservations[id] = { agent, branch, worktree, resources: keys };
}

function checkCoverage(report, stage) {
	const metrics = ['lines', 'functions', 'branches'];
	if (stage === 'INTEGRATION_VERIFIED') metrics.push('contracts');
	assert.equal(report.suite, stage.split('_')[0], 'wrong suite');
	for (const metric of metrics) {
		const { total, covered } = report.coverage[metric];
		assert(positive(total) || (metric === 'branches' && total === 0), 'unmeasured coverage');
		assert.equal(covered, total, 'incomplete coverage');
	}
}

function evidence(event, read) {
	assert.match(event.evidence, /^[a-f0-9]{64}$/, 'invalid evidence digest');
	const bytes = read(event.evidence);
	assert.equal(createHash('sha256').update(bytes).digest('hex'), event.evidence, 'changed evidence');
	const report = JSON.parse(bytes);
	assert.equal(report.id, event.id, 'foreign unit');
	assert.equal(report.to, event.to, 'foreign stage');
	return report;
}

function verify(unit, report, units, reservations) {
	const { id, to } = report;
	assert.equal(at(to), at(unit.state) + 1, 'illegal transition');
	for (const name of pipeline[to]) {
		const check = report.checks[name];
		assert.equal(check.result, 'pass', 'failed gate');
		text(check.artifact);
	}
	if (to === 'ANALYZED') {
		assert(Array.isArray(report.dependencies), 'missing dependencies');
		for (const dep of report.dependencies) assert.match(dep, unitId);
		unit.dependencies = report.dependencies;
		assert(['nonvisual', 'gui'].includes(report.surface), 'missing surface');
		unit.surface = report.surface;
	}
	if (to === 'ELIGIBLE') {
		assert.deepEqual(report.unresolved, [], 'unresolved dependency');
		if (unit.surface === 'gui') assert.equal(report.nonvisualComplete, true, 'GUI deferred');
		for (const dep of unit.dependencies) assert.equal(units[dep]?.state, 'MIGRATED', 'dependency pending');
	}
	if (to === 'PLANNED') reserve(reservations, id, report.assignment);
	if (to === 'IMPLEMENTED') {
		assert.match(report.revision, sha);
		unit.revision = report.revision;
	}
	if (at(to) > at('IMPLEMENTED')) assert.equal(report.revision, unit.revision, 'stale revision');
	if (to === 'UNIT_VERIFIED' || to === 'INTEGRATION_VERIFIED') checkCoverage(report, to);
	if (to === 'QA_REVIEW') assert.notEqual(key(report.reviewer), key(reservations[id].agent), 'self approval');
	if (to === 'PR_READY') {
		assert(positive(report.pr) && positive(report.issue), 'missing GitHub linkage');
		unit.pr = report.pr;
		unit.issue = report.issue;
	}
	if (to === 'CI_VERIFIED') {
		assert.match(report.base, sha);
		assert.match(report.testedTree, sha);
		assert.equal(report.pr, unit.pr, 'wrong PR');
		unit.base = report.base;
		unit.testedTree = report.testedTree;
	}
	if (to === 'MERGED' || to === 'MIGRATED') {
		assert.equal(report.pr, unit.pr, 'wrong PR');
		assert.equal(report.base, unit.base, 'base changed');
		assert.equal(report.tree, unit.testedTree, 'untested tree');
		assert.match(report.merge, sha);
		if (to === 'MERGED') unit.merge = report.merge;
		assert.equal(report.merge, unit.merge, 'wrong merge');
		delete reservations[id];
	}
	unit.state = to;
}

// Replaying the journal from its first record avoids trusting a hand-edited status.
export function replay(events, read) {
	const units = Object.create(null);
	const reservations = Object.create(null);
	assert(Array.isArray(events), 'journal must be an array');
	for (const event of events) {
		const { id, to } = event;
		assert.match(id, unitId);
		if (to === 'DISCOVERED') {
			assert(!units[id], 'duplicate discovery');
			units[id] = { state: to, source: text(event.source), attempt: 0, failures: [] };
			continue;
		}
		const unit = units[id];
		assert(unit && unit.state !== 'MIGRATED', 'unknown or closed unit');
		const report = evidence(event, read);
		assert.equal(report.attempt, unit.attempt, 'stale attempt');
		if (to === 'REANALYSIS_REQUIRED') {
			assert(unit.state !== to && unit.state !== 'MERGED', 'invalid recovery');
			text(report.cause);
			text(report.artifact);
			units[id] = { state: to, source: unit.source, attempt: unit.attempt + 1, failures: unit.failures };
			delete reservations[id];
		} else if (Object.hasOwn(interruptions, to)) {
			const [minimum, owner] = interruptions[to];
			assert(at(unit.state) >= at(minimum) && unit.state !== 'MERGED', 'unexpected interruption');
			unit.failures.push({ attempt: unit.attempt, from: unit.state, to, owner, reason: text(report.reason), artifact: text(report.artifact) });
			unit.state = to;
			delete reservations[id];
		} else {
			assert(Object.hasOwn(pipeline, to), 'unknown stage');
			assert(!Object.hasOwn(interruptions, unit.state), 'reanalysis required');
			if (unit.state === 'REANALYSIS_REQUIRED') unit.state = 'DISCOVERED';
			verify(unit, report, units, reservations);
		}
	}
	return { units, reservations };
}
