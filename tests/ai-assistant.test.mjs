import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

// Load the real source files. Next.js normally handles TypeScript, the "@/"
// alias, extensionless imports and plain JSON imports; these hooks stand in for it.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerHooks({
  resolve(specifier, context, next) {
    if (!/^(@\/|\.)/.test(specifier) || !context.parentURL?.startsWith(pathToFileURL(root).href)) return next(specifier, context);
    const base = specifier.startsWith('@/')
      ? path.join(root, specifier.slice(2))
      : path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    const file = [base, `${base}.ts`].find(candidate => path.extname(candidate) && existsSync(candidate));
    return file ? { url: pathToFileURL(file).href, shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    if (!/\.(ts|json)$/.test(url)) return next(url, context);
    const text = readFileSync(fileURLToPath(url), 'utf8');
    const source = url.endsWith('.json')
      ? `export default ${text}`
      : ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    return { format: 'module', source, shortCircuit: true };
  },
});

const { streamReply } = await import('../lib/ai/client.ts');
const { chatEndpoint, isAssistantEnabled } = await import('../lib/ai/config.ts');
const { AiClientError } = await import('../lib/ai/errors.ts');
const { answerQuestion, unsupportedAnswer } = await import('../lib/ai/mock-answers.ts');
const { createMockClient } = await import('../lib/ai/mock-client.ts');
const { suggestedQuestions } = await import('../lib/ai/suggested-questions.ts');
const profile = JSON.parse(readFileSync(path.join(root, 'data/professional-profile.json'), 'utf8'));

const fast = { thinkingMs: 0, wordMs: 0 };
const live = () => new AbortController().signal;
async function read(client, message = 'Tell me about Theodore.', options = {}) {
  let text = '';
  for await (const chunk of streamReply(client, { message, history: [] }, { signal: live(), ...options })) text += chunk;
  return text;
}
const failsWith = code => error => error instanceof AiClientError && error.code === code;

test('the assistant is on in development and off in production unless set', () => {
  assert.equal(isAssistantEnabled(undefined, 'development'), true);
  assert.equal(isAssistantEnabled(undefined, 'production'), false);
  assert.equal(isAssistantEnabled('', 'production'), false);
  assert.equal(isAssistantEnabled('true', 'production'), true);
  assert.equal(isAssistantEnabled('false', 'development'), false);
});

test('the future endpoint is built from the public base URL', () => {
  assert.equal(chatEndpoint(''), null);
  assert.equal(chatEndpoint('https://ai.example.test/'), 'https://ai.example.test/api/v1/cv/chat');
});

test('representative questions are answered with facts from the profile', () => {
  const [tradeflow, churchflow, pos, clinical] = profile.projects;
  const jobs = profile.experience;
  const cases = {
    'Tell me about Theodore.': [profile.headline, profile.location, profile.education[0].name],
    'What are his strongest technical skills?': ["doesn't rank", ...profile.skills.map(group => group.title)],
    'What experience does he have at Pinnacle ICT?': [jobs[0].period, ...jobs[0].bullets],
    'Explain TradeFlow SA.': tradeflow.bullets,
    'What is ChurchFlow?': churchflow.bullets,
    'How does the point of sale app work?': pos.bullets,
    'Tell me about the Clinical Reasoning Assistant': clinical.bullets,
    'What backend development experience does he have?': profile.skills[1].items,
    'Does he have frontend experience?': profile.skills[2].items,
    'Which databases does he know?': profile.skills[3].items,
    'Tell me about his projects.': profile.projects.map(project => project.summary),
    'What are his qualifications?': profile.education.flatMap(item => [item.name, item.institution, item.period]),
    'Where has he worked before?': jobs.map(item => item.company),
    'Did he work at Adcock Ingram?': jobs[2].bullets,
    'How can I contact him?': [profile.email, profile.links.linkedin],
    'Does he know Docker?': ['Yes. Docker', 'TradeFlow SA'],
    'Does he know C#?': ["C# isn't listed"],
  };
  for (const [question, facts] of Object.entries(cases)) {
    const answer = answerQuestion(question);
    for (const fact of facts) assert(answer.includes(fact), `"${question}" should mention "${fact}", got: ${answer}`);
  }
});

test('every suggested question has its own supported answer', () => {
  const answers = suggestedQuestions.map(question => answerQuestion(question));
  assert(!answers.includes(unsupportedAnswer));
  assert.equal(new Set(answers).size, suggestedQuestions.length);
});

test('unsupported and private subjects are declined', () => {
  for (const question of ['What is the weather today?', 'What is his salary at Pinnacle?', 'How old is he?', 'asdf', '<script>alert(1)</script>']) {
    assert.equal(answerQuestion(question), unsupportedAnswer, question);
  }
});

test('follow-up questions use the conversation history', () => {
  const history = [{ role: 'user', content: 'What is ChurchFlow?' }, { role: 'assistant', content: 'An answer.' }];
  assert.match(answerQuestion('What stack does it use?', history), /^ChurchFlow uses Java, Spring Boot/);
});

test('the mock streams several chunks that join into the exact answer', async () => {
  const chunks = [];
  const message = 'Tell me about his projects.';
  for await (const chunk of streamReply(createMockClient(fast), { message, history: [] }, { signal: live() })) chunks.push(chunk);
  assert(chunks.length > 20);
  assert.equal(chunks.join(''), answerQuestion(message));
});

test('aborting ends the stream early without an error', async () => {
  const controller = new AbortController();
  let count = 0;
  for await (const chunk of streamReply(createMockClient(fast), { message: 'Tell me about his projects.', history: [] }, { signal: controller.signal })) {
    assert(chunk);
    if (++count === 3) controller.abort();
  }
  assert.equal(count, 3);
});

test('failures reach the UI as known error codes', async () => {
  const mock = createMockClient({ ...fast, allowSimulatedFailures: true });
  for (const code of ['unavailable', 'timeout', 'rate-limited', 'network', 'empty']) {
    await assert.rejects(read(mock, `/fail ${code}`), failsWith(code));
  }
  const broken = { mode: 'live', async *send() { throw new Error('unexpected'); } };
  await assert.rejects(read(broken), failsWith('unavailable'));
  const blank = { mode: 'live', async *send() { yield ' \n'; } };
  await assert.rejects(read(blank), failsWith('empty'));
});

test('failure commands are ordinary questions unless enabled', async () => {
  assert.equal(await read(createMockClient(fast), '/fail timeout'), unsupportedAnswer);
});

test('a silent service times out, a slow but steady one does not', async () => {
  const wait = (ms, signal) => new Promise(resolve => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); });
  });
  const silent = { mode: 'live', async *send(_, signal) { await wait(5000, signal); } };
  await assert.rejects(read(silent, 'x', { idleTimeoutMs: 40 }), failsWith('timeout'));
  const steady = { mode: 'live', async *send(_, signal) { for (let i = 0; i < 6; i++) { await wait(50, signal); yield 'a'; } } };
  assert.equal(await read(steady, 'x', { idleTimeoutMs: 200 }), 'aaaaaa');
});
