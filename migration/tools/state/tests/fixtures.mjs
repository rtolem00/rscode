// Synthetic receipts exercise validation. No fixture represents a real migration.
import { createHash } from 'node:crypto';
import policy from '../policy.json' with { type: 'json' };

export const stages = [
	'DISCOVERED', 'ANALYZED', 'ELIGIBLE', 'PLANNED', 'CHARACTERIZED', 'TESTS_PREPARED',
	'IMPLEMENTING', 'IMPLEMENTED', 'UNIT_VERIFIED', 'INTEGRATING', 'INTEGRATION_VERIFIED',
	'DIFFERENTIAL_VERIFIED', 'QA_REVIEW', 'DOCUMENTED', 'PR_READY', 'CI_VERIFIED', 'MERGED', 'MIGRATED'
];
export const unit = 'MIG-000001';
export const other = 'MIG-000002';

export function track(id = unit, stop = 'MIGRATED', dependencies = []) {
	const assignment = { agent: 'rust-' + id, branch: 'migration/' + id, worktree: id, paths: ['src/' + id], interfaces: ['model/' + id] };
	return stages.slice(0, stages.indexOf(stop) + 1).map(to => ({
		id, to, surface: 'nonvisual', source: 'src/vs/example.ts', dependencies, unresolved: [], assignment,
		revision: 'a'.repeat(40), base: 'b'.repeat(40), testedTree: 'c'.repeat(40), tree: 'c'.repeat(40), merge: 'd'.repeat(40),
		pr: 42, issue: 11, reviewer: 'qa', suite: to.split('_')[0],
		coverage: { lines: { total: 5, covered: 5 }, functions: { total: 1, covered: 1 }, branches: { total: 0, covered: 0 }, contracts: { total: 2, covered: 2 } },
		checks: Object.fromEntries(policy.pipeline[to].map(name => [name, { result: 'pass', artifact: 'fixture/' + name }])),
	}));
}

export function interrupt(to, id = unit) {
	return { id, to, reason: 'fixture mismatch', cause: 'rebuild and recompute closure', artifact: 'fixture/evidence' };
}

export function journal(records) {
	const files = new Map();
	const attempts = new Map();
	const events = records.map(report => {
		const { id, to, source } = report;
		if (to === 'DISCOVERED') return { id, to, source };
		const attempt = attempts.get(id) ?? 0;
		if (to === 'REANALYSIS_REQUIRED') attempts.set(id, attempt + 1);
		const bytes = Buffer.from(JSON.stringify({ attempt, ...report }));
		const evidence = createHash('sha256').update(bytes).digest('hex');
		files.set(evidence, bytes);
		return { id, to, evidence };
	});
	return { events, files };
}
