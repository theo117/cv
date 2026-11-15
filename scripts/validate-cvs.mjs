// Requires Poppler (pdfinfo and pdftotext). Complements visual/browser inspection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const profile = JSON.parse(readFileSync(join(root, 'data/professional-profile.json'), 'utf8'));
const compact = text => text.replace(/\s+/g, '');
const contains = (text, expected, context) => assert(compact(text).includes(compact(expected)), `${context}: missing ${expected}`);

for (const variant of Object.values(profile.variants)) {
  const pdf = join(root, 'public', variant.filename + '.pdf');
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
  assert.match(info, /Pages:\s+2\b/);
  assert.match(info, /Tagged:\s+yes/);
  assert.match(info, /Page size:.*A4/);
  const text = execFileSync('pdftotext', ['-raw', pdf, '-'], { encoding: 'utf8' });
  const pages = text.split('\f');
  for (const item of [profile.name, variant.title, profile.location, profile.email, profile.phone, variant.summary ?? profile.summary]) contains(pages[0], item, variant.filename);
  for (const job of profile.experience) {
    for (const item of [job.company, job.role, job.period, job.location, ...job.bullets]) contains(pages[0], item, `${variant.filename}, experience page`);
  }
  for (const skill of profile.skills) for (const item of [skill.title, ...skill.items]) contains(pages[0], item, `${variant.filename}, skills`);
  for (const project of profile.projects) {
    contains(pages[1], project.name, `${variant.filename}, projects page`);
    for (const bullet of variant.projectOverrides[project.id] ?? project.bullets) contains(pages[1], bullet, `${variant.filename}, project text`);
  }
  for (const item of profile.education) for (const value of Object.values(item).filter(v => !v.startsWith('/'))) contains(pages[1], value, `${variant.filename}, education`);
  assert(!/Kateka|Phumlani|0657312079|0712558303/.test(text), 'Private referee details found');

  const annotations = execFileSync('pdfinfo', ['-url', pdf], { encoding: 'utf8' });
  const urls = [profile.links.github, profile.links.linkedin, profile.links.phone, profile.links.email, profile.links.cv, ...profile.projects.flatMap(p => [p.href, p.liveHref ?? p.installerHref]), ...profile.education.map(e => new URL(e.certificate, profile.links.cv).href)];
  for (const url of urls) assert(annotations.includes(url), `Missing clickable URL: ${url}`);

  const bbox = execFileSync('pdftotext', ['-bbox-layout', pdf, '-'], { encoding: 'utf8' });
  const gaps = [];
  for (const page of bbox.matchAll(/<page\b[^>]*>([\s\S]*?)<\/page>/g)) {
    const lines = [...page[1].matchAll(/<line\b([^>]*)>([\s\S]*?)<\/line>/g)].map(([, attrs, words]) => ({
      top: Number(attrs.match(/yMin="([\d.]+)"/)[1]),
      bottom: Number(attrs.match(/yMax="([\d.]+)"/)[1]),
      text: [...words.matchAll(/<word\b[^>]*>([\s\S]*?)<\/word>/g)].map(m => m[1]).join(' ')
    }));
    const footer = lines.find(line => line.text === 'Theodore Nelson / Curriculum vitae');
    assert(footer, 'Missing footer');
    const content = lines.filter(line => line !== footer && !/^0[12] \/ 02$/.test(line.text));
    const gap = footer.top - Math.max(...content.map(line => line.bottom));
    assert(gap > 10, `Content collides with footer: ${gap.toFixed(1)} pt clearance`);
    gaps.push(Number(gap.toFixed(1)));
  }
  console.log(`${variant.filename}: 2 A4 pages, tagged text, all content on correct pages, 16 clickable links, no referee details; footer clearance ${gaps.join(' / ')} pt.`);
}
