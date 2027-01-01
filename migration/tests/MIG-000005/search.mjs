// Use IDs supplied by Rust to deliver progress to the real workspace callbacks.
import { ExtHostWorkspace } from './workspace.mjs';
import assert from 'node:assert/strict';
const { CancellationToken, CancellationTokenSource } = await import('../../../src/vs/base/common/cancellation.ts');
const { NullLogService } = await import('../../../src/vs/platform/log/common/log.ts');
const { URI } = await import('../../../src/vs/base/common/uri.ts');
const { ExtensionIdentifier } = await import('../../../src/vs/platform/extensions/common/extensions.ts');

const highIds = process.argv[2] === '--precision';
const ids = process.argv.slice(highIds ? 3 : 2).map(Number);
assert.equal(ids.length, 7);
const [early, live, multiple, cancelled, failed, next, other] = ids;
const pending = [];
const progress = [];
const extension = new ExtensionIdentifier('test');
function workspace() {
	// Only the main-thread search transport is replaced. Hold each call in flight.
	const proxy = {
		$startTextSearch(query, folder, options, id) {
			const pair = Promise.withResolvers();
			pending.push({ pattern: query.pattern, id, ...pair });
			return pair.promise;
		}
	};
	return new ExtHostWorkspace({ getProxy: () => proxy }, {}, {}, new NullLogService(), {});
}
function start(ws, pattern, token) {
	return ws.findTextInFiles({ pattern }, {}, result => {
		assert.equal(result.uri.path, '/example');
		progress.push(pattern + ':' + result.text);
	}, extension, token);
}
function deliver(ws, id, text) {
	ws.$handleTextSearchResult({
		resource: URI.parse('test:/example').toJSON(),
		results: [{ text, lineNumber: 1 }]
	}, id);
}

const first = workspace();
const second = workspace();
// Warm the original service's own Counter by calling its ordinary method.
// Avoid the cost and unrelated side effects of millions of search requests.
const prior = highIds ? 2 ** 24 - 2 : 0;
for (let i = 0; i < prior; i++) first._requestIdProvider.getNext();
assert.deepEqual(await start(first, 'early', CancellationToken.Cancelled), {});
assert.equal(pending.length, 0);
assert.equal(early, prior);
const a = start(first, 'live');
const b = first.findTextInFiles2({ pattern: 'multiple' }, { include: ['**/a', '**/b'] }, extension);
const source = new CancellationTokenSource();
const c = start(first, 'cancelled', source.token);
const d = start(first, 'failed');
const e = start(second, 'other');
assert.deepEqual(pending.map(p => [p.pattern, p.id]), [
	['live', live], ['multiple', multiple], ['multiple', multiple],
	['cancelled', cancelled], ['failed', failed], ['other', other]
]);
deliver(first, 999, 'unknown');
deliver(second, other, 'workspace');
deliver(first, cancelled, 'before');
source.cancel();
deliver(first, cancelled, 'after');
deliver(first, live, 'one');
pending[4].reject(new Error('search failure'));
await assert.rejects(d, /search failure/);
deliver(first, failed, 'after-error');
const f = start(first, 'next');
assert.equal(pending[6].id, next);
deliver(first, next, 'new');
pending[6].resolve({ limitHit: false });
await f;
deliver(first, next, 'late');
deliver(first, live, 'two');
pending[2].resolve({ limitHit: true });
pending[1].resolve({ limitHit: false });
assert.deepEqual(await b.complete, { limitHit: true });
for (const i of [0, 3, 5]) pending[i].resolve({ limitHit: false });
await Promise.all([a, c, e]);
source.dispose();
deliver(first, live, 'after-success');
assert.deepEqual(progress, ['other:workspace', 'cancelled:before', 'live:one', 'next:new', 'live:two']);
console.log(progress.join(' '));
