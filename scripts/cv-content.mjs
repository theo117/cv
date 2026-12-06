// Shared selection rules for HTML generation and PDF verification.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
export const profile = readJson('data/professional-profile.json');
export const engineeringPaths = readJson('data/project-engineering-links.json');

export function selectSkills(variant) {
  assert.equal(variant.skillOrder.length, profile.skills.length, 'Include every skill group');
  assert.equal(new Set(variant.skillOrder).size, profile.skills.length, 'Every skill group must appear once');
  return variant.skillOrder.map(id => {
    const group = profile.skills.find(group => group.id === id);
    assert(group, `Unknown skill group: ${id}`);
    const omissions = variant.skillOmissions?.[id] ?? [];
    assert(omissions.every(item => group.items.includes(item)), `Unknown skill omission in ${id}`);
    return { ...group, items: group.items.filter(item => !omissions.includes(item)) };
  });
}

export function engineeringUrl(project) {
  const path = engineeringPaths[project.id];
  assert(path, `Missing engineering route for ${project.id}`);
  const study = readJson(`data${path.slice(0, -1)}.json`);
  assert.equal(path, `/engineering/${study.projectId}/`);
  assert.equal(project.href, `https://github.com/theo117/${study.repository}`);
  assert.match(study.inspectedCommit, /^[a-f0-9]{40}$/);
  return new URL(path, profile.links.cv).href;
}

export function selectProjects(variant) {
  assert.equal(variant.projectOrder.length, profile.projects.length, 'Include every project');
  assert.equal(new Set(variant.projectOrder).size, profile.projects.length, 'Include each project once');
  return variant.projectOrder.map(id => {
    const project = profile.projects.find(project => project.id === id);
    assert(project, `Unknown project: ${id}`);
    return { ...project, bullets: variant.projectOverrides?.[id] ?? project.bullets, engineeringUrl: engineeringUrl(project) };
  });
}
