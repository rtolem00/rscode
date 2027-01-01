// MIT. Re-link cached syntax on each run so additions, deletions and new index files invalidate stale edges.
const ts = require('typescript');
const { posix } = require('node:path');
const { isBuiltin } = require('node:module');

const options = {
	allowJs: true, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext,
	target: ts.ScriptTarget.ES2024, experimentalDecorators: true, types: [], noResolve: true
};

function link(records, manifests, tracked) {
	const reverse = new Map();
	// Only Git-backed paths are visible. Directory imports may consult tracked package manifests.
	const host = {
		fileExists: f => records.has(f.slice(1)) || manifests.has(f),
		readFile: f => manifests.get(f)
	};
	let unresolved = 0, nonSource = 0;
	for (const [file, record] of records) {
		for (const edge of record.imports) {
			const spec = edge.name;
			if (spec && spec.startsWith('.')) {
				const target = posix.join(posix.dirname(file), spec);
				if (tracked.has(target) && !records.has(target)) {
					edge.nonSource = target;
					nonSource++;
					continue;
				}
				const resolved = !target.startsWith('../') && ts.resolveModuleName(spec, '/' + file, options, host).resolvedModule;
				if (resolved) {
					edge.to = resolved.resolvedFileName.slice(1);
					if (!reverse.has(edge.to)) reverse.set(edge.to, []);
					reverse.get(edge.to).push({ file, at: edge.at, kind: edge.kind });
					continue;
				}
			}
			edge.boundary = !spec ? 'computed' : spec.startsWith('.') ? 'missing'
				: isBuiltin(spec) ? 'node' : spec === 'electron' ? 'electron' : 'package-or-alias';
			unresolved++;
		}
	}
	return { reverse, unresolved, nonSource };
}

// Resolve direct consumers plus consumers of re-exports, including alias chains.
function neighborhood(file, records, reverse) {
	const files = new Set([file]);
	const exposed = new Set([file]);
	for (const source of exposed) {
		for (const { file: importer, kind } of reverse.get(source) || []) {
			files.add(importer);
			if (kind === 'export') exposed.add(importer);
		}
	}
	for (const edge of records.get(file).imports) if (edge.to) files.add(edge.to);
	return [...files].sort();
}

// Tarjan on a bounded symbol partition. Exclude type-only edges from runtime SCCs.
function components(nodes, edges) {
	const arcs = new Map(nodes.map(n => [n.id, new Set()]));
	for (const { from, to, kind } of edges) {
		if (kind !== 'type' && arcs.has(from) && arcs.has(to)) arcs.get(from).add(to);
	}
	const rank = new Map(), low = new Map(), active = new Set(), stack = [], groups = [];
	function visit(v) {
		low.set(v, rank.size);
		rank.set(v, rank.size);
		stack.push(v);
		active.add(v);
		for (const w of arcs.get(v)) {
			if (!rank.has(w)) {
				visit(w);
				low.set(v, Math.min(low.get(v), low.get(w)));
			} else if (active.has(w)) {
				low.set(v, Math.min(low.get(v), rank.get(w)));
			}
		}
		if (rank.get(v) === low.get(v)) {
			const group = [];
			let w;
			do {
				w = stack.pop();
				active.delete(w);
				group.push(w);
			} while (w !== v);
			groups.push(group.sort());
		}
	}
	for (const id of arcs.keys()) if (!rank.has(id)) visit(id);
	return groups;
}

module.exports = { options, link, neighborhood, components };
