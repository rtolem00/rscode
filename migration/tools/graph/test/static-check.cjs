// Static instrumentation test for one unit, integration or combined run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createCoverageMap } = require('istanbul-lib-coverage');
const { createInstrumenter } = require('istanbul-lib-instrument');
const dir = process.env.GRAPH_COVERAGE_DIR;
const report = createCoverageMap({});
const root = path.join(__dirname, '..');
for (const name of fs.readdirSync(root).filter(name => name.endsWith('.cjs'))) {
	const instrumenter = createInstrumenter({ esModules: false });
	instrumenter.instrumentSync(fs.readFileSync(path.join(root,name), 'utf8'), name);
	report.addFileCoverage(instrumenter.lastFileCoverage());
}
for (const file of fs.readdirSync(dir).filter(name => /^\d+\.json$/.test(name))) {
	report.merge(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')));
}
const summary = {};
for (const file of report.files()) {
	const data = report.fileCoverageFor(file);
	summary[file] = data.toSummary().toJSON();
	for (const [id, counts] of Object.entries(data.b)) {
		for (const [index,count] of counts.entries()) {
			if (count === 0) console.error('missed branch',file,data.branchMap[id].locations[index]);
		}
	}
}
summary.total = report.getCoverageSummary().toJSON();
console.log(JSON.stringify(summary, null, 2));
for (const metric of ['statements','functions','lines','branches']) {
	assert.equal(summary.total[metric].covered, summary.total[metric].total, metric);
}
