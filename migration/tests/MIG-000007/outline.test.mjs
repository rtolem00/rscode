// Run the original document-symbol suite with its real debounce service.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { after, afterEach, before, beforeEach, suite, test } from 'node:test';

const sinon = import.meta.resolve('sinon');
await import('../MIG-000003/loader.mjs');
registerHooks({
	resolve(id, context, next) {
		if (id === 'sinon') {
			return { url: sinon, shortCircuit: true };
		}
		// The upstream test graph also contains real JavaScript files.
		if (id.startsWith('.') && id.endsWith('.js') && context.parentURL?.startsWith('file:')) {
			const script = new URL(id, context.parentURL);
			if (existsSync(script)) {
				return { url: script.href, shortCircuit: true };
			}
		}
		return next(id, context);
	}
});
Object.assign(globalThis, { suite, test, setup: beforeEach, teardown: afterEach, suiteSetup: before, suiteTeardown: after });
await import('../../../src/vs/editor/contrib/documentSymbols/test/browser/outlineModel.test.ts');
