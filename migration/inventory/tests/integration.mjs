import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';

const baseline = '5333c1dd678257d8b3d71cbd683e0923ad2d3d0d';
const inventory = join(import.meta.dirname, '..');
const cli = join(inventory, 'generate.mjs');

function temporary(t) {
	const dir = mkdtempSync(join(tmpdir(), 'RS Code inventory '));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	return dir;
}

test('unavailable Git objects fail closed before any report is emitted', t => {
	const dir = temporary(t);
	const result = spawnSync(process.execPath, [cli, dir], { cwd: dir, env: { ...process.env, GIT_DIR: join(dir, 'absent') } });
	assert.notEqual(result.status, 0);
	assert.match(result.stderr.toString(), /fatal:.*absent|not a git repository/i);
	assert.deepEqual(readdirSync(dir), []);
});

test('an independent checkout read reproduces both reports and every indexed object', t => {
	const dir = temporary(t);
	execFileSync(process.execPath, [cli, dir], { cwd: dir });
	const output = gunzipSync(readFileSync(join(dir, 'files.ndjson.gz')));
	assert.deepEqual(output, gunzipSync(readFileSync(join(inventory, 'files.ndjson.gz'))));
	const summary = JSON.parse(readFileSync(join(dir, 'summary.json')));
	assert.deepEqual(summary, JSON.parse(readFileSync(join(inventory, 'summary.json'))));
	assert.equal(summary.baseline, baseline);
	assert.equal(summary.sha256_uncompressed, createHash('sha256').update(output).digest('hex'));
	const records = output.toString().trimEnd().split('\n').map(JSON.parse);
	const index = new Map(records.map(row => [row.path, row]));
	assert.equal(index.size, 22589);
	assert.equal(index.size, records.length);
	assert.equal(records.length, summary.files);
	const actual = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-tree', '--full-tree', '-r', '-z', '--format=%(objectname) %(objectmode) %(path)', baseline], {
		cwd: inventory, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
	});
	assert.equal(records.map(row => row.blob + ' ' + row.mode + ' ' + row.path + '\0').join('') === actual, true, 'path, mode or hash differs from Git');
	const totals = {};
	for (const { disposition } of records) {
		totals[disposition] = (totals[disposition] || 0) + 1;
	}
	assert.deepEqual(totals, summary.dispositions);
	assert.equal(index.get('src/vs/base/common/strings.ts').disposition, 'MIGRATE_TO_RUST');
	assert.equal(index.get('src/vs/editor/common/model/textModel.ts').disposition, 'MIGRATE_TO_RUST');
	assert.equal(index.get('src/vs/editor/browser/config/charWidthReader.ts').disposition, 'DEFER_TO_GUI_PHASE');
	assert.equal(index.get('src/vs/editor/browser/gpu/gpu.ts').disposition, 'DEFER_TO_GUI_PHASE');
	assert.equal(index.get('src/vs/base/common/codiconsLibrary.ts').disposition, 'REGENERATE');
	assert.equal(index.get('build/agentHost/generateCopilotMetadata.ts').disposition, 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING');
	assert.equal(index.get('src/vs/base/browser/dompurify/dompurify.js').disposition, 'REPLACE_WITH_NATIVE_EQUIVALENT');
	assert.equal(index.get('src/vs/base/common/marked/marked.license.txt').disposition, 'PRESERVE_LICENSE_OR_ATTRIBUTION');
	assert.equal(index.get('extensions/vscode-colorize-tests/producticons/mit_license.txt').disposition, 'PRESERVE_LICENSE_OR_ATTRIBUTION');
	assert.equal(index.get('src/vscode-dts/vscode.d.ts').disposition, 'PRESERVE_FOR_COMPATIBILITY');
	assert.equal(index.get('build/win32/vcruntime140.dll').disposition, 'BLOCKED');
	assert.equal(index.get('resources/linux/code.png').disposition, 'PRESERVE_AS_ASSET');
	assert.equal(index.get('extensions/git/package.nls.json').disposition, 'PRESERVE_AS_DATA');
	assert.ok(index.get('extensions/git/package.nls.json').tags.includes('localization'));
	const link = index.get('extensions/terminal-suggest/src/test/fixtures/symlink-test/symlink-executable.sh');
	assert.equal(link.disposition, 'PRESERVE_AS_TEST_FIXTURE');
	assert.equal(link.mode, '120000');
});
