const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const cli = join(__dirname, '..', 'analyze.cjs');

function repo(t, files) {
	const root = mkdtempSync(join(tmpdir(), 'rscode-index-'));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
	git('init', '-q');
	for (const [file, text] of Object.entries(files)) writeFileSync(join(root, file), text);
	git('add', '.');
	return { root, cache: join(git('rev-parse', '--absolute-git-dir').trim(), 'rscode-graph'), git };
}

function changeRoot(t, path) {
	const cwd = process.cwd();
	process.chdir(path);
	t.after(() => process.chdir(cwd));
}
module.exports = { cli, repo, changeRoot };
