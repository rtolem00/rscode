// Compile the unmodified upstream modules, including imports used only for types.
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
const ts = createRequire(import.meta.url)('typescript');
registerHooks({
	resolve(specifier, context, next) {
		return next(specifier.startsWith('.') ? specifier.replace(/\.js$/, '.ts') : specifier, context);
	},
	load(url, context, next) {
		if (!url.endsWith('.ts')) { return next(url, context); }
		const { outputText } = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
			compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2024, experimentalDecorators: true }
		});
		return { format: 'module', source: outputText, shortCircuit: true };
	}
});
