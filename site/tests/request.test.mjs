import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { request, requireMost } from '../scripts/request.mjs';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Answers with these statuses in turn, then keeps the last. Returns the pauses taken. */
function answer(...statuses) {
  const waits = [];
  let calls = 0;
  globalThis.fetch = async () => {
    const status = statuses[Math.min(calls, statuses.length - 1)];
    calls += 1;
    return new Response('{"ok":true}', { status });
  };
  return { waits, wait: async (ms) => waits.push(ms), calls: () => calls };
}

test('a refused burst is tried again, further apart', async () => {
  const net = answer(429, 503, 200);
  const { body } = await request('https://x.dev', { retries: 3, wait: net.wait });
  assert.deepEqual(body, { ok: true });
  assert.deepEqual(net.waits, [1000, 3000]);
});

test('it gives up after the last retry, and at once on a 404', async () => {
  const refused = answer(429);
  await assert.rejects(request('https://x.dev', { retries: 2, wait: refused.wait }), /429/);
  assert.equal(refused.calls(), 3);
  const missing = answer(404);
  await assert.rejects(request('https://x.dev', { retries: 2, wait: missing.wait }), /404/);
  assert.equal(missing.calls(), 1);
});

test('a build with most numbers missing stops, one with a few missing goes on', () => {
  assert.throws(() => requireMost('npm', 3, 45), /only 3 of 45/);
  assert.throws(() => requireMost('npm', 0, 45));
  requireMost('npm', 43, 45);
  requireMost('npm', 0, 0);
});

test('the threshold is nine in ten', () => {
  requireMost('npm', 9, 10);
  assert.throws(() => requireMost('npm', 8, 10));
});

test('it waits as long as the server asks, and tries again when the network drops', async () => {
  const waits = [];
  const answers = [
    () => new Response('', { status: 403, headers: { 'retry-after': '12' } }),
    () => {
      throw new TypeError('fetch failed');
    },
    () => new Response('{}'),
  ];
  globalThis.fetch = async () => answers.shift()();
  await request('https://x.dev', { retries: 2, wait: async (ms) => waits.push(ms) });
  assert.deepEqual(waits, [12_000, 3000]);
});
