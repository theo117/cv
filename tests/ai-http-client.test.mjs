import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import './load-typescript.mjs';

const { createAiClient, streamReply } = await import('../lib/ai/client.ts');
const { AiClientError } = await import('../lib/ai/errors.ts');
const { createHttpClient } = await import('../lib/ai/http-client.ts');
const { readEvents } = await import('../lib/ai/sse.ts');

const event = (name, data) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const meta = event('meta', { request_id: 'r1' });
const delta = text => event('delta', { text });
const done = event('done', { source: 'generated', request_id: 'r1' });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

/** A real HTTP server for one test. `calls` holds the requests it received. */
async function serve(t, handler) {
  const calls = [];
  const server = http.createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    calls.push({ method: request.method, headers: request.headers, body: JSON.parse(body) });
    await handler(response, request);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return { client: createHttpClient(`http://127.0.0.1:${server.address().port}/chat`), calls };
}
const startStream = response => response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
async function read(client, { history = [], signal = new AbortController().signal, onChunk = () => {}, ...options } = {}) {
  let text = '';
  for await (const chunk of streamReply(client, { message: 'Hello?', history }, { signal, ...options })) { text += chunk; onChunk(chunk); }
  return text;
}
const failsWith = (code, retryAfter) => error => {
  assert(error instanceof AiClientError, String(error));
  assert.deepEqual([error.code, error.retryAfter], [code, retryAfter]);
  return true;
};

async function parse(chunks) {
  const events = [];
  const body = new ReadableStream({ start(controller) { chunks.forEach(chunk => controller.enqueue(chunk)); controller.close(); } });
  for await (const item of readEvents(body)) events.push(item);
  return events;
}

test('events survive every possible split, in every line ending', async () => {
  const text = `${meta}${delta('Café ☕ 👩‍💻\n- één')}: comment\n\n${event('ping', {})}${done}`;
  const expected = await parse([new TextEncoder().encode(text)]);
  assert.deepEqual(expected.map(item => item.event), ['meta', 'delta', 'ping', 'done']);
  assert.equal(JSON.parse(expected[1].data).text, 'Café ☕ 👩‍💻\n- één');
  for (const ending of ['\n', '\r\n']) {
    const bytes = new TextEncoder().encode(text.replaceAll('\n', ending));
    for (let i = 1; i < bytes.length; i++) assert.deepEqual(await parse([bytes.slice(0, i), bytes.slice(i)]), expected, `${JSON.stringify(ending)} split at ${i}`);
    assert.deepEqual(await parse(Array.from(bytes, byte => Uint8Array.of(byte))), expected);
  }
});

test('fields follow the event stream format', async () => {
  const bytes = new TextEncoder().encode('data:one\ndata: two\nid: 7\n\nevent: empty\n\ndata: x\r\rdata: unfinished\n');
  assert.deepEqual(await parse([bytes]), [{ event: 'message', data: 'one\ntwo' }, { event: 'message', data: 'x' }]);
});

test('a reply arrives piece by piece, before the stream ends', async t => {
  let finish;
  const { client, calls } = await serve(t, async response => {
    startStream(response).write(meta + delta('First. '));
    await new Promise(resolve => { finish = resolve; });
    response.end(event('ping', {}) + delta('Second.') + done);
  });
  const chunks = [];
  // The server only continues once the first piece has been shown.
  assert.equal(await read(client, { onChunk: chunk => { chunks.push(chunk); finish(); } }), 'First. Second.');
  assert.deepEqual(chunks, ['First. ', 'Second.']);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers['content-type'], 'application/json');
  assert.deepEqual(calls[0].body, { message: 'Hello?', history: [], stream: true });
});

test('history stays within the limits of the API', async t => {
  const { client, calls } = await serve(t, response => { startStream(response).end(delta('Ok') + done); });
  const history = Array.from({ length: 14 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `turn ${i}` }));
  history[13].content = '👋'.repeat(2500);
  await read(client, { history });
  const sent = calls[0].body.history;
  assert.equal(sent.length, 10);
  assert.deepEqual(sent[0], { role: 'user', content: 'turn 4' });
  assert.equal(sent[9].content, '👋'.repeat(2000));
});

test('HTTP errors become known error codes', async t => {
  const cases = [
    [429, 'rate_limited', '12', 'rate-limited', 12],
    [503, 'at_capacity', '30', 'busy', 30],
    [503, 'not_ready', undefined, 'unavailable', undefined],
    [504, 'inference_timeout', undefined, 'timeout', undefined],
    [422, 'invalid_request', undefined, 'rejected', undefined],
    [403, 'origin_not_allowed', undefined, 'unavailable', undefined],
    [502, 'backend_unreachable', undefined, 'unavailable', undefined],
  ];
  for (const [status, code, retryAfter, expected, wait] of cases) {
    const { client } = await serve(t, response => {
      response.writeHead(status, { 'Content-Type': 'application/json', ...(retryAfter && { 'Retry-After': retryAfter }) });
      response.end(JSON.stringify({ error: { code, message: 'x' }, request_id: 'r' }));
    });
    await assert.rejects(read(client), failsWith(expected, wait), `${status} ${code}`);
  }
  const { client } = await serve(t, response => { response.writeHead(500).end('<h1>Broken</h1>'); });
  await assert.rejects(read(client), failsWith('unavailable'));
});

test('an error event after some text keeps the text and fails', async t => {
  const { client } = await serve(t, response => {
    startStream(response).end(meta + delta('Partly. ') + event('error', { code: 'at_capacity', message: 'x', status: 503, retry_after: 30 }));
  });
  const chunks = [];
  await assert.rejects(read(client, { onChunk: chunk => chunks.push(chunk) }), failsWith('busy', 30));
  assert.deepEqual(chunks, ['Partly. ']);
});

test('a cut-off stream is a network failure, never a finished reply', async t => {
  const clean = await serve(t, response => { startStream(response).end(meta + delta('Half')); });
  await assert.rejects(read(clean.client), failsWith('network'));
  const broken = await serve(t, async response => { startStream(response).write(meta + delta('Half')); await pause(30); response.destroy(); });
  await assert.rejects(read(broken.client), failsWith('network'));
});

test('unexpected formats fail instead of being shown', async t => {
  const html = await serve(t, response => { response.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>Hi</p>'); });
  await assert.rejects(read(html.client), failsWith('unavailable'));
  for (const bad of ['event: delta\ndata: {oops\n\n', 'event: delta\ndata: null\n\n', event('delta', { text: 5 })]) {
    const { client } = await serve(t, response => { startStream(response).end(bad + done); });
    await assert.rejects(read(client), failsWith('unavailable'), bad);
  }
  const future = await serve(t, response => { startStream(response).end(event('new_kind', {}) + delta('Fine') + done); });
  assert.equal(await read(future.client), 'Fine');
  const silent = await serve(t, response => { startStream(response).end(meta + done); });
  await assert.rejects(read(silent.client), failsWith('empty'));
});

test('pings keep a slow reply alive, silence does not', async t => {
  const slow = await serve(t, async response => {
    startStream(response).write(meta);
    for (let i = 0; i < 5; i++) { await pause(100); response.write(event('ping', {})); }
    response.end(delta('Worth it') + done);
  });
  assert.equal(await read(slow.client, { idleTimeoutMs: 300 }), 'Worth it');
  const silent = await serve(t, response => { startStream(response).write(meta); });
  await assert.rejects(read(silent.client, { idleTimeoutMs: 100 }), failsWith('timeout'));
});

test('stopping closes the connection, before and during the reply', async t => {
  for (const withText of [false, true]) {
    let closed;
    const disconnected = new Promise(resolve => { closed = resolve; });
    const { client } = await serve(t, response => {
      response.on('close', closed);
      if (withText) startStream(response).write(meta + delta('Some'));
    });
    const controller = new AbortController();
    if (!withText) setTimeout(() => controller.abort(), 50);
    assert.equal(await read(client, { signal: controller.signal, onChunk: () => controller.abort() }), withText ? 'Some' : '');
    await disconnected;
  }
});

test('live mode never falls back to demo answers', async t => {
  t.after(() => { delete process.env.NEXT_PUBLIC_AI_MODE; delete process.env.NEXT_PUBLIC_AI_API_BASE_URL; });
  assert.equal(createAiClient().mode, 'demo');
  process.env.NEXT_PUBLIC_AI_MODE = 'live';
  assert.equal(createAiClient().mode, 'live');
  await assert.rejects(read(createAiClient()), failsWith('unavailable')); // No address set.
  process.env.NEXT_PUBLIC_AI_API_BASE_URL = 'http://127.0.0.1:1'; // Nothing listens there.
  await assert.rejects(read(createAiClient()), failsWith('network'));
});
