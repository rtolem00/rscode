// MIT. Build a checker for a bounded partition, never execute the target program.
const ts = require('typescript');
const { site } = require('./index.cjs');
const { options, components } = require('./modules.cjs');
const K = ts.SyntaxKind;
const kinds = new Map([
	[K.FunctionDeclaration, 'function'], [K.MethodDeclaration, 'method'], [K.ClassDeclaration, 'class'],
	[K.EnumDeclaration, 'enum'], [K.EnumMember, 'constant'], [K.VariableDeclaration, 'variable'],
	[K.InterfaceDeclaration, 'interface'], [K.TypeAliasDeclaration, 'type'], [K.PropertyDeclaration, 'field'],
	[K.Constructor, 'constructor'], [K.GetAccessor, 'getter'], [K.SetAccessor, 'setter'], [K.ModuleDeclaration, 'namespace']
]);
const branches = new Set([K.IfStatement, K.ConditionalExpression, K.CaseClause, K.CatchClause, K.ForStatement,
	K.ForOfStatement, K.ForInStatement, K.WhileStatement, K.DoStatement, K.AmpersandAmpersandToken,
	K.BarBarToken, K.QuestionQuestionToken]);

const named = n => kinds.has(n.kind) && (n.name || ts.isConstructorDeclaration(n));
const boundary = n => ts.isFunctionLike(n) || ts.isVariableDeclaration(n);

function mutableBinding(decl) {
	return ts.isVariableDeclaration(decl) && ts.isVariableDeclarationList(decl.parent)
		&& !(decl.parent.flags & ts.NodeFlags.Const);
}

function owner(n) {
	const path = n.getSourceFile().fileName;
	const names = [];
	while (n.parent) {
		if (named(n)) {
			// Local declarations belong to the enclosing callable in every partition.
			if (boundary(n)) names.length = 0;
			names.unshift(n.name ? n.name.getText() : 'constructor');
		}
		n = n.parent;
	}
	return path + '#' + names.join('.');
}

function partition(file, files) {
	const program = ts.createProgram(files, options);
	const checker = program.getTypeChecker();
	const source = program.getSourceFile(file);
	const nodes = [], edges = [], uncertain = [];
	const seen = new Set();
	function inspect(n, current, isType = false) {
		const sf = n.getSourceFile();
		const local = sf === source;
		if (local && named(n) && !current?.body) {
			const id = owner(n);
			if (seen.has(id)) uncertain.push({ id, reason: 'overload-or-duplicate', at: site(sf, n) });
			seen.add(id);
			const kind = kinds.get(n.kind);
			const data = { id, kind, at: site(sf, n), complexity: 1, effects: [] };
			nodes.push(data);
			current = { data, body: boundary(n), declaration: n };
		}
		const data = current?.data;
		if (data) {
			if (branches.has(n.kind)) data.complexity++;
			if (mutableBinding(n) && n === current.declaration) data.effects.push('mutable-binding');
			if (ts.isFunctionDeclaration(n) && n !== current.declaration) data.effects.push('closure');
			if (ts.isFunctionExpression(n) || ts.isArrowFunction(n)) data.effects.push('closure');
			if (ts.isAwaitExpression(n) || n.kind === K.AsyncKeyword) data.effects.push('async');
			if (ts.isNewExpression(n) || ts.isCallExpression(n)) data.effects.push('invoke');
			if (ts.isElementAccessExpression(n)) data.effects.push('computed');
			if (ts.isPostfixUnaryExpression(n) || ts.isPrefixUnaryExpression(n) && [K.PlusPlusToken, K.MinusMinusToken].includes(n.operator)
				|| ts.isBinaryExpression(n) && ts.isAssignmentOperator(n.operatorToken.kind)) data.effects.push('write');
		}
		if (ts.isIdentifier(n) && (!ts.isDeclarationName(n) || ts.isShorthandPropertyAssignment(n.parent))) {
			let symbol = ts.isShorthandPropertyAssignment(n.parent) ? checker.getShorthandAssignmentValueSymbol(n.parent) : checker.getSymbolAtLocation(n);
			if (symbol && (symbol.flags & ts.SymbolFlags.Alias)) symbol = checker.getAliasedSymbol(symbol);
			const decl = symbol?.valueDeclaration || symbol?.declarations?.[0];
			if (decl && (local || decl.getSourceFile() === source)) {
				const to = owner(decl);
				const from = data?.id || owner(n.parent);
				const expr = ts.isPropertyAccessExpression(n.parent) && n.parent.name === n ? n.parent : n;
				const call = (ts.isCallExpression(expr.parent) || ts.isNewExpression(expr.parent)) && expr.parent.expression === expr;
				const builtin = program.isSourceFileDefaultLibrary(decl.getSourceFile());
				const structural = ts.isPropertySignature(decl) || ts.isMethodSignature(decl);
				if (data && !builtin && !isType && mutableBinding(decl) && to !== from) data.effects.push('shared-mutable');
				if (data && !builtin && call && (ts.isParameter(decl) || structural)) data.effects.push('indirect-call');
				if (!builtin && !ts.isParameter(decl) && (to !== from || call)) {
					edges.push({ from, to, kind: isType || structural ? 'type' : call ? 'call' : 'read', at: site(sf, n) });
				}
			} else if (local && !decl) {
				uncertain.push({ id: data?.id || owner(n), at: site(sf, n), reason: 'unresolved', name: n.text });
			}
		}
		const runtimeBase = ts.isExpressionWithTypeArguments(n) && n.parent.token === K.ExtendsKeyword && ts.isClassLike(n.parent.parent);
		ts.forEachChild(n, child => inspect(child, current, isType || ts.isTypeNode(n) && !runtimeBase));
	}
	for (const path of files) inspect(program.getSourceFile(path));
	for (const node of nodes) {
		node.effects = [...new Set(node.effects)].sort();
		node.runtime = [...new Set(edges.filter(e => e.from === node.id && e.kind !== 'type').map(e => e.to))].sort();
		node.review = uncertain.some(u => u.id === node.id) || node.effects.length > 0;
		node.score = 20 * node.runtime.length + 5 * node.effects.length + node.complexity;
	}
	return { nodes, edges, uncertain, groups: components(nodes, edges) };
}

module.exports = { partition };
