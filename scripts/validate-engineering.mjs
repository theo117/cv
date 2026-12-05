import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function readStudies() {
  const dir = path.join(root, 'data/engineering');
  return Promise.all((await readdir(dir)).filter(file => file.endsWith('.json')).map(async file => JSON.parse(await readFile(path.join(dir, file), 'utf8'))));
}
export function validateStudy(study) {
  assert.match(study.inspectedCommit, /^[a-f\d]{40}$/);
  const sources = new Set(study.sourceReferences.map(source => source.path));
  assert.equal(sources.size, study.sourceReferences.length, 'Source identifiers must be unique');
  assert.equal(study.lessonsLearned.length, 0, 'Unconfirmed reflections must stay private');
  for (const source of sources) assert(!/(^|\/)\.env|^docs\/private|^docs\/interview-prep/.test(source), 'Do not link private configuration/material');
  function visit(value) {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!value || typeof value !== 'object') return;
    if ('status' in value) {
      assert(['verified-implementation', 'retrospective-explanation', 'proposed-improvement'].includes(value.status), 'Unapproved evidence status');
      assert(Array.isArray(value.sources));
      for (const source of value.sources) assert(sources.has(source), `Unknown evidence source: ${source}`);
      assert(value.sources.length || /^[a-f\d]{40}$/.test(value.commit ?? ''), 'Every claim needs source evidence');
    }
    Object.values(value).forEach(visit);
  }
  visit(study);
  for (const example of study.codeExamples) {
    assert(sources.has(example.path));
    assert.equal(example.code.split('\n').length, example.endLine - example.startLine + 1, 'Source line ranges must match excerpts');
    assert(example.startLine > 0 && example.endLine >= example.startLine);
    assert(example.code.split('\n').length >= 8 && example.code.split('\n').length <= 30);
    assert(example.omittedContext, 'Omissions must be explicit');
    assert(!/(?:createUser|passwordEncoder\.encode)\([^\n]*"/.test(example.code), 'Do not reproduce fixed credentials');
  }
  for (const diagram of study.architecture) {
    const ids = new Set(diagram.nodes.map(node => node.id));
    assert.equal(ids.size, diagram.nodes.length);
    for (const edge of diagram.edges) assert(ids.has(edge.source) && ids.has(edge.target), 'Architecture connections need real nodes');
  }
  assert(!/[—–]/.test(JSON.stringify(study)), 'New public prose uses plain punctuation');
  return study;
}
export async function verifySourceExcerpts(study, evidenceRoot) {
  for (const example of study.codeExamples) {
    const text = await readFile(path.join(evidenceRoot, study.repository, example.path), 'utf8');
    assert.equal(text.split(/\r?\n/).slice(example.startLine - 1, example.endLine).join('\n'), example.code, `Excerpt differs from inspected source: ${example.path}:${example.startLine}`);
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const studies = await readStudies();
  const sourceIndex = process.argv.indexOf('--sources');
  for (const study of studies) {
    validateStudy(study);
    if (sourceIndex !== -1) await verifySourceExcerpts(study, process.argv[sourceIndex + 1]);
  }
  console.log(`Validated ${studies.length} case studies and ${studies.reduce((n, study) => n + study.codeExamples.length, 0)} source excerpts${sourceIndex === -1 ? '' : ' against inspected source snapshots'}.`);
}
