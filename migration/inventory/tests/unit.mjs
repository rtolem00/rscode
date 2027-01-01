import assert from 'node:assert/strict';
import child from 'node:child_process';
import fs from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { classify, counts } from '../inventory.mjs';

const plain = path => classify(path, new Set(), new Set());

test('declarations, native code and existing shell contracts remain usable', () => {
	for (const path of ['src/vscode-dts/vscode.d.ts', 'cli/src/main.rs', 'resources/completions/bash/code']) {
		assert.equal(plain(path).disposition, 'PRESERVE_FOR_COMPATIBILITY');
	}
	assert.equal(plain('src/vs/base/node/terminateProcess.sh').disposition, 'MIGRATE_TO_RUST');
	assert.equal(plain('scripts/test.sh').disposition, 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING');
});

test('test code, recorded examples and source-looking fixtures carry distinct obligations', () => {
	const extensionTest = plain('extensions/vscode-api-tests/src/workspace-tests/window.test.ts');
	assert.equal(extensionTest.owner, 'extensions/vscode-api-tests');
	assert.deepEqual(extensionTest.tags, ['test', 'integration', 'extension']);
	assert.equal(extensionTest.disposition, 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING');
	const smoke = plain('test/smoke/src/terminal.test.ts');
	assert.deepEqual(smoke.tags, ['test', 'e2e']);
	const utility = plain('src/vs/base/test/common/path.test.ts');
	assert.deepEqual(utility.tags, ['test', 'unit', 'application']);
	for (const input of ['src/vs/base/test/node/fixtures/win.exe', 'extensions/example/testWorkspace/sample.test.ts', 'test/e2e/captures/request.yaml']) {
		assert.equal(plain(input).disposition, 'PRESERVE_AS_TEST_FIXTURE');
	}
	assert.equal(plain('extensions/example/test/fixtures/LICENSE').disposition, 'PRESERVE_LICENSE_OR_ATTRIBUTION');
});

test('vendor metadata, bundled executables and attribution survive replacement planning', () => {
	assert.equal(plain('src/vs/base/common/marked/marked.js').disposition, 'REPLACE_WITH_NATIVE_EQUIVALENT');
	assert.equal(plain('src/vs/base/common/marked/marked.license.txt').disposition, 'PRESERVE_LICENSE_OR_ATTRIBUTION');
	assert.equal(plain('build/win32/inno_updater.exe').disposition, 'BLOCKED');
	assert.equal(plain('extensions/example/icon.svg').disposition, 'PRESERVE_AS_ASSET');
	assert.deepEqual(plain('README.md'), { path: 'README.md', owner: 'root', format: 'documentation', tags: [], disposition: 'PRESERVE_AS_DATA' });
	assert.equal(plain('pnpm-lock.yaml').disposition, 'PRESERVE_AS_DATA');
	assert.equal(plain('.gitignore').format, 'data');
});

test('generation markers leave the generator and its template tests handwritten', () => {
	const files = ['src/vs/base/common/codiconsLibrary.ts', 'src/vs/platform/agentHost/node/codex/protocol/generated/Foo.ts', 'build/lib/test/apiProposalNames.test.ts'];
	const markers = new Set(files);
	const rows = files.map(path => classify(path, new Set(), markers));
	assert.deepEqual(rows.map(row => row.disposition), ['REGENERATE', 'REGENERATE', 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING']);
	assert.equal(rows[1].tags.filter(tag => tag === 'generated').length, 1);
	assert.ok(rows[2].tags.includes('generation-marker'));
});

test('browser helpers are independent of presentation unless they render', () => {
	const files = ['src/vs/editor/browser/widget/editor.ts', 'src/vs/editor/browser/decorations.ts'];
	const visual = new Set(files);
	for (const path of files) {
		const row = classify(path, visual, new Set());
		assert.equal(row.disposition, 'DEFER_TO_GUI_PHASE');
		assert.equal(row.tags.filter(t => t === 'visual').length, 1);
	}
	assert.equal(plain('src/vs/editor/browser/services/editorWorkerService.ts').disposition, 'MIGRATE_TO_RUST');
	assert.equal(plain('src/vs/workbench/contrib/test.css').disposition, 'DEFER_TO_GUI_PHASE');
	assert.equal(plain('src/vs/editor/common/model/textModel.ts').owner, 'src/vs/editor');
	assert.deepEqual(counts(['B', 'A', 'B']), { A: 1, B: 2 });
});

test('generator reads the fixed object, retains tab and Unicode paths and writes a matching pair', async t => {
	const sha = '5333c1dd678257d8b3d71cbd683e0923ad2d3d0d';
	const paths = ['src/vs/base/common/測試\tpage.ts', 'src/vs/base/common/generated.ts'];
	const blob = '0123456789abcdef0123456789abcdef01234567';
	const tree = paths.map(path => '100644 blob ' + blob + '\t' + path + '\0').join('');
	const outputs = new Map();
	t.mock.method(child, 'execFileSync', (command, args) => {
		assert.equal(command, 'git');
		assert.ok(args.includes(sha) && args.includes('-z'));
		if (args[0] === 'ls-tree') {
			assert.ok(args.includes('-r'));
			return tree;
		}
		assert.equal(args[0], 'grep');
		return sha + ':' + paths[Number(args.some(arg => arg.includes('GENERATED')))] + '\0';
	});
	t.mock.method(fs, 'writeFileSync', (file, data) => outputs.set(file, data));
	const original = process.argv;
	process.argv = [...original.slice(0, 2), 'sample-output'];
	try {
		await import('../generate.mjs');
	} finally {
		process.argv = original;
	}
	const rows = gunzipSync(outputs.get(join('sample-output', 'files.ndjson.gz'))).toString().trimEnd().split('\n').map(JSON.parse);
	assert.deepEqual(rows.map(r => r.path), paths);
	assert.deepEqual(rows.map(r => r.disposition), ['DEFER_TO_GUI_PHASE', 'REGENERATE']);
	assert.deepEqual(rows.map(r => r.blob), [blob, blob]);
	const summary = JSON.parse(outputs.get(join('sample-output', 'summary.json')));
	assert.equal(summary.files, 2);
	assert.deepEqual(summary.mode, { '100644': 2 });
	assert.deepEqual(summary.dispositions, { DEFER_TO_GUI_PHASE: 1, REGENERATE: 1 });
});

test('public extension APIs, executable host code and build metadata retain their separate roles', () => {
	const host = plain('src/vs/workbench/api/common/extHostWorkspace.ts');
	assert.deepEqual(host.tags, ['application', 'extension-api', 'extension-host']);
	assert.equal(host.owner, 'src/vs/workbench/api');
	assert.equal(host.disposition, 'MIGRATE_TO_RUST');
	const metadata = plain('extensions/git/package.json');
	assert.deepEqual(metadata.tags, ['extension', 'dependencies']);
	assert.equal(metadata.disposition, 'PRESERVE_AS_DATA');
	assert.equal(plain('extensions/git/esbuild.mts').disposition, 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING');
	assert.equal(plain('extensions/git/src/git.ts').disposition, 'MIGRATE_TO_RUST');
	assert.equal(plain('src/vs/editor/browser/gpu/atlas/atlas.ts').disposition, 'DEFER_TO_GUI_PHASE');
});
