// ExtHostWorkspace loads real vendored JavaScript as well as TypeScript modules.
import { verifySource } from './counter.mjs';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

verifySource('workbench/api/common/extHostWorkspace.ts', '4ba7b146fc46a35a444b57f02111995f25e5e56e2ae2d0fcee959e6993650fc7');
registerHooks({
	resolve(specifier, context, next) {
		if (specifier.startsWith('.') && specifier.endsWith('.js')) {
			const url = new URL(specifier, context.parentURL);
			if (existsSync(url)) { return { url: url.href, shortCircuit: true }; }
		}
		return next(specifier, context);
	}
});
export const { ExtHostWorkspace } = await import('../../../src/vs/workbench/api/common/extHostWorkspace.ts');
