// MIT. The syntax index is independent of module resolution. All paths are Git paths.
const ts = require('typescript');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { join } = require('node:path');

const hash = data => createHash('sha256').update(data).digest('hex');
const site = (source, node) => {
	const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source));
	return [line + 1, character + 1];
};

function syntax(path, text) {
	const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
	const imports = [], tests = [];
	function visit(n, scope = []) {
		const named = ts.isImportDeclaration(n) || ts.isExportDeclaration(n);
		const callee = ts.isCallExpression(n) && n.expression.getText(source);
		const dynamic = callee === 'import' || callee === 'require';
		if ((named && n.moduleSpecifier) || dynamic) {
			const spec = named ? n.moduleSpecifier : n.arguments[0];
			imports.push({
				at: site(source, n),
				name: spec && ts.isStringLiteralLike(spec) ? spec.text : null,
				typeOnly: !!(n.isTypeOnly || n.importClause?.isTypeOnly),
				kind: named ? ts.isExportDeclaration(n) ? 'export' : 'import' : callee
			});
		}
		if (callee && /^(suite|describe|test|it)(\.(skip|only|todo|each))*$/.test(callee)) {
			const title = n.arguments[0];
			const literal = !!title && ts.isStringLiteralLike(title);
			scope = [...scope, literal ? title.text : '<dynamic>'];
			if (/^(it|test)\b/.test(callee)) {
				const at = site(source, n);
				tests.push({ id: path + ':' + at.join(':'), at, callee, scope, literal });
			}
		}
		ts.forEachChild(n, child => visit(child, scope));
	}
	visit(source);
	return { imports, tests, syntaxErrors: source.parseDiagnostics.map(d => d.code) };
}

// Checkpoint immutable records with rename. An interruption cannot corrupt a prior entry.
function checkpoint(path, record) {
	const temp = path + '.' + process.pid;
	fs.writeFileSync(temp, JSON.stringify(record));
	fs.renameSync(temp, path);
}

function index(root, notify) {
	const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
	const files = git('ls-files', '-z').split('\0').filter(p => p && !p.startsWith('migration/')).sort();
	const cache = join(git('rev-parse', '--absolute-git-dir').trim(), 'rscode-graph');
	fs.mkdirSync(cache, { recursive: true });
	const records = new Map();
	const syntaxVersion = hash(fs.readFileSync(__filename)) + ':' + ts.version;
	const configs = [];
	const manifests = new Map();
	let parsed = 0;
	for (const path of files) {
		const config = /(^|\/)(tsconfig[^/]*\.json|package\.json|pnpm-lock\.yaml)$/.test(path);
		if (!config && !/\.[cm]?[jt]sx?$/.test(path)) continue;
		const file = join(root, path);
		if (fs.lstatSync(file).isSymbolicLink()) throw Error('Review symlink before indexing ' + path);
		const raw = fs.readFileSync(file);
		const digest = hash(raw);
		if (config) {
			configs.push([path, digest]);
			if (path.endsWith('package.json')) manifests.set('/' + path, raw.toString('utf8'));
			continue;
		}
		const cached = join(cache, hash([syntaxVersion, path, digest].join('\0')) + '.json');
		let record;
		if (fs.existsSync(cached)) {
			record = JSON.parse(fs.readFileSync(cached, 'utf8'));
		} else {
			record = syntax(path, raw.toString('utf8'));
			checkpoint(cached, record);
			parsed++;
		}
		records.set(path, { digest, ...record });
		if (records.size % 1000 === 0) notify({ indexed: records.size, parsed });
	}
	notify({ indexed: records.size, parsed });
	return { records, cache, manifests, fingerprint: hash(JSON.stringify([syntaxVersion, configs])) };
}

module.exports = { hash, site, syntax, checkpoint, index };
