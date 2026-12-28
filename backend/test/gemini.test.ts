import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { generatePlanJson } from '../src/services/gemini.ts';

process.env.GEMINI_API_KEY = 'test';

const answer = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));

/** Replaces fetch; returns the list of models that get called. */
function mockModels(t: TestContext, reply: (model: string, signal: AbortSignal) => Response | Promise<Response>) {
  const called: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const model = /models\/(.+):/.exec(url)![1]!;
    called.push(model);
    return reply(model, init.signal!);
  });
  return called;
}

test('plan uses Hydrogen alone when it answers', async (t) => {
  const called = mockModels(t, answer);
  assert.deepEqual(await generatePlanJson('p', {}), { ok: true });
  assert.deepEqual(called, ['gemini-4-hydrogen']);
});

test('plan falls over on a limit, then on overload', async (t) => {
  const called = mockModels(t, (m) =>
    m === 'gemini-4-hydrogen' ? new Response('quota', { status: 429 })
      : m === 'gemini-3.8-flash' ? new Response('busy', { status: 503 }) : answer());
  assert.deepEqual(await generatePlanJson('p', {}), { ok: true });
  assert.deepEqual(called, ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.6-flash']);
});

test('plan falls over when a model is too slow, even mid-body', async (t) => {
  const called = mockModels(t, (m, signal) => m !== 'gemini-4-hydrogen' ? answer() : new Response(new ReadableStream({
    start(c) { signal.addEventListener('abort', () => c.error(signal.reason)); },
  })));
  const alive = setInterval(() => {}, 1000); // AbortSignal.timeout alone does not keep the process running
  try {
    assert.deepEqual(await generatePlanJson('p', {}, 20), { ok: true });
  } finally { clearInterval(alive); }
  assert.deepEqual(called, ['gemini-4-hydrogen', 'gemini-3.8-flash']);
});

test('plan reports a retryable error when every model is unavailable, and stops on a bad request', async (t) => {
  const called = mockModels(t, () => new Response('busy', { status: 503 }));
  await assert.rejects(generatePlanJson('p', {}), { retryable: true });
  assert.equal(called.length, 3);
  t.mock.restoreAll();
  const bad = mockModels(t, () => new Response('bad', { status: 400 }));
  await assert.rejects(generatePlanJson('p', {}), { retryable: false });
  assert.equal(bad.length, 1);
});
