// MIT. Run at the Git root. JSON to stdout, operational progress to stderr.
const fs = require('node:fs');
const { join } = require('node:path');
const ts = require('typescript');
const { execFileSync } = require('node:child_process');
const { checkpoint, hash, index } = require('./index.cjs');
const { link, neighborhood } = require('./modules.cjs');
const { partition } = require('./symbols.cjs');

function analyze(paths, notify) {
	const { records, cache, manifests, fingerprint } = index(process.cwd(), notify);
	const tracked = new Set(execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0'));
	const { reverse, unresolved, nonSource } = link(records, manifests, tracked);
	const scripts = ['modules.cjs', 'symbols.cjs', 'analyze.cjs'].map(p => hash(fs.readFileSync(join(__dirname, p))));
	const compiler = hash(JSON.stringify([fingerprint, scripts]));
	const modules = [];
	const tests = [];
	const modulesByTestFile = new Map();
	let invalid = 0, fixtureParseFailures = 0;
	for (const [file, { digest, imports, syntaxErrors, tests: cases }] of records) {
		modules.push({ file, digest, imports, syntaxErrors });
		if (syntaxErrors.length) {
			invalid++;
			if (/(^|\/)(?:colorize-)?fixtures\//.test(file)) fixtureParseFailures++;
		}
		if (cases.length) modulesByTestFile.set(file, imports.map(e => e.to).filter(Boolean));
		for (const t of cases) {
			tests.push({ ...t, source: file,
				status: 'DISCOVERED', target: null, behavior: t.scope.join(' / '),
				compatibility: 'preserve original assertions, harness and fixtures', verified: false });
		}
	}
	const partitions = [];
	for (const file of [...new Set(paths)].sort()) {
		if (!records.has(file)) throw Error('Expected tracked source path: ' + file);
		const files = neighborhood(file, records, reverse);
		const inputs = files.map(path => [path, records.get(path).digest]);
		const key = hash(JSON.stringify([compiler, file, inputs]));
		const dest = join(cache, 'partition-' + key + '.json');
		const hit = fs.existsSync(dest);
		if (!hit) checkpoint(dest, partition(file, files));
		const graph = JSON.parse(fs.readFileSync(dest, 'utf8'));
		const blockers = files.filter(p => records.get(p).syntaxErrors.length);
		partitions.push({
			file, key, inputs, imports: records.get(file).imports,
			consumers: reverse.get(file) || [], syntaxFailures: blockers,
			testCandidates: tests.filter(t => modulesByTestFile.get(t.source).includes(file)),
			...graph
		});
		notify({ file, hit, symbols: graph.nodes.length });
	}
	const stats = { sources: records.size, testCandidates: tests.length, parseFailures: invalid, fixtureParseFailures, nonSource, externalOrUnresolved: unresolved };
	checkpoint(join(cache, 'catalog.json'), { compiler, stats, modules, reverse: [...reverse] });
	checkpoint(join(cache, 'tests.json'), { tests, modulesByTestFile: [...modulesByTestFile] });
	return { compiler, tsVersion: ts.version, scope: 'partial-static', stats, partitions };
}

if (require.main === module) {
	const report = analyze(process.argv.slice(2), progress => console.error(JSON.stringify(progress)));
	console.log(JSON.stringify(report, null, 2));
}
module.exports = { analyze };
