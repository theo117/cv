import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { readStudies, root, validateStudy } from '../scripts/validate-engineering.mjs';
const studies = await readStudies();

test('every featured project has a source-pinned case study', async () => {
  const profile = JSON.parse(await readFile(path.join(root, 'data/professional-profile.json'), 'utf8'));
  assert.equal(studies.length, profile.projects.length);
  for (const project of profile.projects) {
    const study = studies.find(study => project.href.endsWith(`/${study.repository}`));
    assert(study, `${project.name} needs engineering content`);
    validateStudy(study);
  }
});
test('unverified, personal draft and sourceless claims cannot be published', () => {
  for (const status of ['unverified', 'author-confirmed-experience', 'draft', undefined]) {
    const study = structuredClone(studies[0]); study.security[0].status = status;
    assert.throws(() => validateStudy(study));
  }
  const study = structuredClone(studies[0]); study.security[0].sources = ['uninspected-file.ts'];
  assert.throws(() => validateStudy(study));
});
test('future work remains explicitly proposed and studies contain all required sections', () => {
  for (const study of studies) {
    for (const section of ['architecture', 'workflows', 'codeExamples', 'technicalDecisions', 'engineeringChallenges', 'testing', 'security', 'developmentHistory', 'futureImprovements']) assert(study[section].length, `${study.projectId} missing ${section}`);
    assert(study.futureImprovements.every(item => item.status === 'proposed-improvement'));
    assert(study.technicalDecisions.every(item => item.status === 'retrospective-explanation'));
  }
});
test('each private guide includes twenty questions, answer keys and practical study material', async () => {
  for (const study of studies) {
    const text = await readFile(path.join(root, 'docs/interview-prep', `${study.projectId}.md`), 'utf8');
    const questions = text.split('## Twenty interview questions')[1].split('## Answer keys')[0];
    assert.equal((questions.match(/^\d+\. /gm) ?? []).length, 20);
    assert.equal((text.match(/^### \d+\. /gm) ?? []).length, 20);
    for (const section of ['Code-reading exercises', 'Practical debugging scenarios', 'Concepts requiring further study', 'Learning points for author review']) assert(text.includes(`## ${section}`));
    assert(text.includes(study.inspectedCommit));
  }
});
