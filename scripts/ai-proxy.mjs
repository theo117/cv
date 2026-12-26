// Development only: lets the site on localhost:3000 reach the live AI backend.
//
//   browser -> 127.0.0.1:18001 (this) -> 127.0.0.1:18000 (SSH tunnel) -> VPS
//
// The backend accepts browsers only from the public site. Instead of loosening
// that, this proxy checks the local origin itself and sends a plain request.
// Nothing imports this file, so it is never part of the exported site.
import http from 'node:http';
import net from 'node:net';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';

const HOST = '127.0.0.1';
const PORT = 18001;
const BACKEND_PORT = 18000;
const CHAT_PATH = '/api/v1/cv/chat';
const ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];
const MAX_BODY_BYTES = 64 * 1024; // The backend's own limit.
const TUNNEL_HINT = `No answer from the backend on ${HOST}:${BACKEND_PORT}. Is the SSH tunnel open on that port?`;

function sendError(response, status, code, message, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  response.end(JSON.stringify({ error: { code, message } }));
}

/** The body as text, or null once it is over the limit. */
async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Only the documented fields, or null if the text is not a JSON object. */
function pickFields(text) {
  try {
    const { message, history, stream } = JSON.parse(text);
    return JSON.stringify({ message, history, stream });
  } catch {
    return null;
  }
}

function forward(body, response, backendPort, log) {
  const started = Date.now();
  const upstream = http.request({
    host: HOST,
    port: backendPort,
    path: CHAT_PATH,
    method: 'POST',
    // Written from scratch: no header from the browser is passed on.
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    agent: false, // A reused connection could belong to a tunnel that has since closed.
  });
  // The visitor pressed Stop or left: hang up, so the server stops the model.
  response.on('close', () => upstream.destroy());

  upstream.on('response', reply => {
    const headers = { 'Cache-Control': 'no-store' };
    for (const name of ['content-type', 'retry-after', 'x-request-id']) {
      if (reply.headers[name]) headers[name] = reply.headers[name];
    }
    response.writeHead(reply.statusCode, headers);
    response.flushHeaders();
    // Passes each piece on as it arrives. If the tunnel drops part-way, this breaks
    // the browser's connection too, so a cut-off reply cannot look complete.
    pipeline(reply, response, error => {
      log(`${reply.statusCode} ${error ? 'ended early' : 'complete'} after ${Date.now() - started} ms`);
    });
  });
  upstream.on('error', error => {
    if (response.headersSent || response.destroyed) return;
    log(`502 ${error.code ?? error.message}. ${TUNNEL_HINT}`);
    sendError(response, 502, 'backend_unreachable', 'The AI backend could not be reached.');
  });
  upstream.end(body);
}

/** Options exist for the tests; `npm run ai:proxy` always uses the fixed backend. */
export function createProxy({ backendPort = BACKEND_PORT, log = () => {} } = {}) {
  return http.createServer(async (request, response) => {
    const { origin } = request.headers;
    response.setHeader('Vary', 'Origin');
    if (!ORIGINS.includes(origin)) return sendError(response, 403, 'origin_not_allowed', 'This origin is not allowed.');
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Access-Control-Expose-Headers', 'Retry-After, X-Request-ID');
    if (request.url !== CHAT_PATH) return sendError(response, 404, 'not_found', 'Not found.');

    if (request.method === 'OPTIONS') {
      response.writeHead(204, {
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
      });
      return response.end();
    }
    if (request.method !== 'POST') return sendError(response, 405, 'method_not_allowed', 'Method not allowed.', { Allow: 'POST, OPTIONS' });
    if (!/^application\/json\s*(;|$)/i.test(request.headers['content-type'] ?? '')) {
      return sendError(response, 415, 'unsupported_media_type', 'Send the request as application/json.');
    }

    try {
      const text = await readBody(request);
      if (text === null) return sendError(response, 413, 'request_too_large', 'The request is too large.', { Connection: 'close' });
      const body = pickFields(text);
      if (!body) return sendError(response, 422, 'invalid_request', 'The request is not valid.');
      forward(body, response, backendPort, log);
    } catch {
      response.destroy(); // The browser went away while sending.
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.NODE_ENV === 'production') {
    console.error('The AI proxy is for local development only.');
    process.exit(1);
  }
  // Logs status and timing only, never questions or answers.
  const log = text => console.log(`${new Date().toLocaleTimeString()}  ${text}`);
  const server = createProxy({ log });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the proxy already running?` : error.message);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    console.log(`AI proxy: http://${HOST}:${PORT} -> http://${HOST}:${BACKEND_PORT}${CHAT_PATH}`);
    const probe = net.connect(BACKEND_PORT, HOST, () => probe.destroy());
    probe.on('error', () => console.warn(`Warning: ${TUNNEL_HINT}`));
  });
}
