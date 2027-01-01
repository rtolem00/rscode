import child from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { classify, counts } from './inventory.mjs';

const baseline = '5333c1dd678257d8b3d71cbd683e0923ad2d3d0d';
const destination = process.argv[2];

function git(...args) {
	return child.execFileSync('git', args, {
		cwd: new URL('../../', import.meta.url),
		encoding: 'utf8',
		maxBuffer: 32 * 1024 * 1024,
	}).split('\0').slice(0, -1);
}

function matches(pattern) {
	// git grep prefixes every path with the revision and a colon.
	const files = git('grep', '--threads=2', '--full-name', '-l', '-z', '-I', '-E', pattern, baseline, '--', '*.ts', '*.tsx', '*.js');
	return new Set(files.map(file => file.slice(baseline.length + 1)));
}

const tree = git('ls-tree', '-r', '-z', '--full-tree', baseline);
const visual = matches(String.raw`(: |<|instanceof )(HTMLElement|HTMLCanvasElement)|[.]createElement[(]|^import .*[.]css['"]|from ['"][^'"]*/browser/(dom|ui/)`);
const generated = matches('^// (AUTO-?GENERATED|DO NOT EDIT -- auto-generated|THIS IS A GENERATED FILE[.]|(This )?file (is )?(automatically )?generated (by|from))');
const records = tree.map(entry => {
	const tab = entry.indexOf('\t');
	const [mode, , blob] = entry.slice(0, tab).split(' ');
	return { ...classify(entry.slice(tab + 1), visual, generated), mode, blob };
});
const json = records.map(row => JSON.stringify(row) + '\n').join('');
const summary = {
	baseline,
	files: records.length,
	sha256_uncompressed: createHash('sha256').update(json).digest('hex'),
	dispositions: counts(records.map(row => row.disposition)),
	formats: counts(records.map(row => row.format)),
	tags: counts(records.flatMap(row => row.tags)),
	mode: counts(records.map(row => row.mode)),
};
fs.writeFileSync(join(destination, 'files.ndjson.gz'), gzipSync(json, { level: 9 }));
fs.writeFileSync(join(destination, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
