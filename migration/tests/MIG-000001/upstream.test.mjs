// Focused regression lane for the unmodified Code - OSS suites. Use the repository's TS compiler.
import { createRequire, registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, suite, test } from 'node:test';

const ts = createRequire(import.meta.url)('typescript');
registerHooks({
	resolve(specifier, context, next) {
		if (specifier.startsWith('.') && specifier.endsWith('.js')) {
			return next(specifier.slice(0, -3) + '.ts', context);
		}
		return next(specifier, context);
	},
	load(url, context, next) {
		if (!url.endsWith('.ts')) {
			return next(url, context);
		}
		const { outputText } = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
			compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2024, experimentalDecorators: true }
		});
		return { format: 'module', source: outputText, shortCircuit: true };
	}
});

// These suites use only Mocha's synchronous TDD setup, teardown, suite and test hooks.
// Keep all assertions and disposable leak checks active.
Object.assign(globalThis, { suite, test, setup: beforeEach, teardown: afterEach });
await import('../../../src/vs/editor/test/common/core/characterClassifier.test.ts');
await import('../../../src/vs/editor/test/common/viewModel/prefixSumComputer.test.ts');
await import('../../../src/vs/editor/test/browser/view/minimapCharRenderer.test.ts');
