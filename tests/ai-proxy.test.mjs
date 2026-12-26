import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createProxy } from '../scripts/ai-proxy.mjs';

const ORIGIN = 'http://localhost:3000';
const PATH = '/api/v1/cv/chat';
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

/** The proxy in front of a stand-in backend. `calls` holds what reached that backend. */
async function setUp(t, handler = response => { response.end('{}'); }) {
  const calls = [];
  const backend = http.createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    calls.push({ method: request.method, url: request.url, headers: request.headers, body });
    handler(response);
  });
  const proxy = createProxy({ backendPort: await listen(backend) });
  const port = await listen(proxy);
  t.after(() => { for (const server of [proxy, backend]) { server.closeAllConnections(); server.close(); } });
  return { calls, backend, port };
}
/** Uses node:http because fetch does not allow setting Origin or Cookie. */
function send(port, { method = 'POST', path = PATH, headers = {}, body = '{"message":"Hi","history":[],"stream":true}' } = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request({ host: '127.0.0.1', port, method, path, agent: false, headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers } }, resolve);
    request.on('error', reject);
    request.end(method === 'POST' ? body : undefined);
  });
}
async function text(response) {
  let result = '';
  for await (const chunk of response) result += chunk;
  return result;
}

test('only the two local origins, the chat route and POST get through', async t => {
  const { calls, port } = await setUp(t);
  const status = async options => { const response = await send(port, options); response.resume(); return response.statusCode; };
  for (const Origin of ['https://evil.example', 'http://localhost:3001', 'https://localhost:3000', 'http://localhost:3000.evil.example', 'null', '']) {
    const response = await send(port, { headers: { Origin } });
    assert.equal(response.statusCode, 403, Origin);
    assert.equal(response.headers['access-control-allow-origin'], undefined);
    response.resume();
  }
  for (const path of ['/', '/ready', `${PATH}/`, `${PATH}?x=1`, `/x/..${PATH}`, `http://example.com${PATH}`]) assert.equal(await status({ path }), 404, path);
  for (const method of ['GET', 'PUT', 'DELETE']) assert.equal(await status({ method }), 405, method);
  assert.equal(await status({ headers: { 'Content-Type': 'text/plain' } }), 415);
  assert.equal(await status({ body: 'not json' }), 422);
  assert.equal(await status({ body: JSON.stringify({ message: 'x'.repeat(70_000) }) }), 413);
  assert.equal(calls.length, 0);
  assert.equal(await status({ headers: { Origin: 'http://127.0.0.1:3000' } }), 200);
  assert.equal(calls.length, 1);
});

test('the preflight is answered here, not by the backend', async t => {
  const { calls, port } = await setUp(t);
  const response = await send(port, { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST' } });
  response.resume();
  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['access-control-allow-origin'], ORIGIN);
  assert.equal(response.headers['access-control-allow-methods'], 'POST');
  assert.equal(response.headers['access-control-allow-headers'], 'Content-Type');
  assert.equal(response.headers['access-control-allow-credentials'], undefined);
  assert.equal(calls.length, 0);
});

test('the backend sees only the documented JSON fields and no browser headers', async t => {
  const { calls, port } = await setUp(t);
  const headers = { Cookie: 'a=1', Authorization: 'Bearer x', 'X-Forwarded-For': '1.2.3.4', Forwarded: 'for=1.2.3.4', 'X-Real-IP': '1.2.3.4', Referer: ORIGIN, 'User-Agent': 'Browser' };
  const history = [{ role: 'user', content: 'Één ☕' }];
  await text(await send(port, { headers, body: JSON.stringify({ message: 'Hi', history, stream: true, model: 'other' }) }));
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, PATH);
  assert.deepEqual(JSON.parse(calls[0].body), { message: 'Hi', history, stream: true });
  assert.deepEqual(Object.keys(calls[0].headers).sort(), ['connection', 'content-length', 'content-type', 'host']);
});

test('status, Content-Type and Retry-After are preserved', async t => {
  const { port } = await setUp(t, response => {
    response.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': '17', 'X-Request-ID': 'r1', 'Set-Cookie': 'a=1' });
    response.end('{"error":{"code":"rate_limited"}}');
  });
  const response = await send(port);
  assert.equal(response.statusCode, 429);
  assert.equal(response.headers['content-type'], 'application/json');
  assert.equal(response.headers['retry-after'], '17');
  assert.equal(response.headers['set-cookie'], undefined);
  assert.match(response.headers['access-control-expose-headers'], /Retry-After/);
  assert.equal(await text(response), '{"error":{"code":"rate_limited"}}');
});

test('pieces are passed on as they arrive', async t => {
  let backendReply;
  const { port } = await setUp(t, response => {
    backendReply = response;
    response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' }).write('one');
  });
  const response = await send(port);
  assert.equal(response.headers['content-type'], 'text/event-stream; charset=utf-8');
  const pieces = [];
  // The backend sends each next piece only after the previous one got through.
  for await (const chunk of response) {
    pieces.push(String(chunk));
    if (pieces.length === 1) backendReply.write('two'); else backendReply.end();
  }
  assert.deepEqual(pieces, ['one', 'two']);
});

test('a client that leaves cancels the backend request, before and during the reply', async t => {
  for (const started of [false, true]) {
    let closed, reached;
    const cancelled = new Promise(resolve => { closed = resolve; });
    const arrived = new Promise(resolve => { reached = resolve; });
    const { port } = await setUp(t, response => {
      response.on('close', closed);
      if (started) response.write('one');
      reached();
    });
    const request = http.request({ host: '127.0.0.1', port, method: 'POST', path: PATH, headers: { Origin: ORIGIN, 'Content-Type': 'application/json' } });
    request.on('error', () => {});
    request.end('{"message":"Hi"}');
    await arrived;
    if (started) await new Promise(resolve => request.on('response', response => response.on('error', () => {}).once('data', resolve)));
    request.destroy();
    await cancelled;
  }
});

test('a lost backend gives 502 before the reply and a broken connection during it', async t => {
  const dropped = await setUp(t, response => { response.write('one'); setTimeout(() => response.destroy(), 30); });
  await assert.rejects(send(dropped.port).then(text));
  const resets = await setUp(t, response => { response.destroy(); });
  assert.equal((await send(resets.port)).statusCode, 502);

  const { backend, port } = await setUp(t);
  await new Promise(resolve => backend.close(resolve));
  const response = await send(port);
  assert.equal(response.statusCode, 502);
  assert.equal(response.headers['access-control-allow-origin'], ORIGIN);
  assert.equal(JSON.parse(await text(response)).error.code, 'backend_unreachable');
});
