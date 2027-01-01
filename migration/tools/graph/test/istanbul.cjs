// Additional test instrumentation for Node's test runner and CLI subprocesses.
// Run via --require in test processes. Never load this hook in the application.
const fs = require('node:fs');
const path = require('node:path');
const { registerHooks } = require('node:module');
const { pathToFileURL } = require('node:url');
const { createInstrumenter } = require('istanbul-lib-instrument');
const root = path.join(__dirname, '..');
const sources = new Map(fs.readdirSync(root).filter(name => name.endsWith('.cjs')).map(name => [pathToFileURL(path.join(root, name)).href, name]));
registerHooks({
	load(url, context, next) {
		const input = next(url, context);
		if (!sources.has(url)) return input;
		const name = sources.get(url);
		const code = fs.readFileSync(path.join(root, name), 'utf8');
		const instrumenter = createInstrumenter({ esModules: false });
		return { ...input, source: instrumenter.instrumentSync(code, name) };
	}
});
process.on('exit', () => {
	if (global.__coverage__) {
		fs.writeFileSync(path.join(process.env.GRAPH_COVERAGE_DIR, process.pid + '.json'), JSON.stringify(global.__coverage__));
	}
});
