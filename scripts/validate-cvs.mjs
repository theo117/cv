// Requires Poppler (pdfinfo and pdftotext). Complements visual/browser inspection.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { root, profile, selectSkills, selectProjects } from './cv-content.mjs';

const compact = text => text.replace(/\s+/g, '');
function inOrder(text, values, context) {
  const normalized = compact(text);
  let cursor = 0;
  for (const value of values) {
    const needle = compact(value);
    const index = normalized.indexOf(needle, cursor);
    assert(index >= 0, `${context}: missing or out-of-order text: ${value}`);
    cursor = index + needle.length;
  }
}
const canonicalUrl = url => new URL(url).href;

for (const variant of Object.values(profile.variants)) {
  const skills = selectSkills(variant);
  const projects = selectProjects(variant);
  const summary = variant.summary ?? profile.summary;
  const words = summary.trim().split(/\s+/).length;
  assert(words >= 45 && words <= 65, 'Summary must contain 45–65 words');
  const pdf = join(root, 'public', variant.filename + '.pdf');
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
  assert.match(info, /Pages:\s+2\b/);
  assert.match(info, /Tagged:\s+yes/);
  assert.match(info, /Page size:.*A4/);
  const text = execFileSync('pdftotext', ['-raw', pdf, '-'], { encoding: 'utf8' });
  const expectedFirst = [
    profile.name, variant.title, profile.location, profile.phone, profile.email,
    '01 / PROFESSIONAL SUMMARY', summary, '02 / TECHNICAL SKILLS',
    ...skills.map(group => `${group.title} ${group.items.join(' · ')}`),
    '03 / PROFESSIONAL EXPERIENCE',
    ...profile.experience.flatMap((job, index) => [job.period, job.role, job.company, job.location, ...(index === 1 ? [job.type] : []), ...job.bullets]),
    `${profile.name} / Curriculum vitae`, '01 / 02',
  ];
  const expectedSecond = [
    profile.name, variant.title, '04 / SELECTED SOFTWARE PROJECTS',
    ...projects.flatMap((project, index) => [
      ...(index === 0 ? [`Featured / ${project.label}`] : []),
      project.name, project.cvStack.join(' · '), ...project.bullets,
      'GitHub', project.liveHref ? 'Live Demo' : 'Windows Installer', 'Engineering Case Study',
    ]),
    '05 / EDUCATION & QUALIFICATIONS',
    ...profile.education.flatMap(item => [item.period, item.name, item.institution, item.level, 'Certificate']),
    `${profile.name} / Curriculum vitae`, '02 / 02',
  ];
  for (const [mode, extracted] of [['raw', text], ['default', execFileSync('pdftotext', [pdf, '-'], { encoding: 'utf8' })]]) {
    const pages = extracted.trimEnd().split('\f').filter(page => page.trim());
    assert.equal(pages.length, 2, 'Text must extract from exactly two pages');
    inOrder(pages[0], expectedFirst, `${variant.filename}, ${mode} page 1 reading order`);
    inOrder(pages[1], expectedSecond, `${variant.filename}, ${mode} page 2 reading order`);
  }
  assert(!/Kateka|Phumlani|0657312079|0712558303/.test(text), 'Private referee details found');
  assert(!/Twenty interview questions|Answer keys|SECURITY_REVIEW|docs\/private|docs\/interview-prep/.test(text), 'Private study or security material found');

  const annotations = execFileSync('pdfinfo', ['-url', pdf], { encoding: 'utf8' });
  const actualLinks = [...annotations.matchAll(/^\s*(\d+)\s+Annotation\s+(\S+)\s*$/gm)].map(([, page, url]) => ({ page: Number(page), url: canonicalUrl(url) }));
  const expectedLinks = [
    ...[profile.links.phone, profile.links.email, profile.links.cv, profile.links.github, profile.links.linkedin].map(url => ({ page: 1, url: canonicalUrl(url) })),
    ...[...projects.flatMap(project => [project.href, project.liveHref ?? project.installerHref, project.engineeringUrl]), ...profile.education.map(item => new URL(item.certificate, profile.links.cv).href)].map(url => ({ page: 2, url: canonicalUrl(url) })),
  ];
  assert.deepEqual(actualLinks, expectedLinks, 'Clickable links must have the exact destination, page and project order');

  const bbox = execFileSync('pdftotext', ['-bbox-layout', pdf, '-'], { encoding: 'utf8' });
  const gaps = [];
  const boxes = [...bbox.matchAll(/<page\b([^>]*)>([\s\S]*?)<\/page>/g)];
  assert.equal(boxes.length, 2);
  for (const [, dimensions, page] of boxes) {
    const width = Number(dimensions.match(/width="([\d.]+)"/)[1]);
    const height = Number(dimensions.match(/height="([\d.]+)"/)[1]);
    assert(Math.abs(width - 595.28) < 1 && Math.abs(height - 841.89) < 1, 'Every page must be A4');
    const lines = [...page.matchAll(/<line\b([^>]*)>([\s\S]*?)<\/line>/g)].map(([, attrs, words]) => ({
      left: Number(attrs.match(/xMin="([\d.]+)"/)[1]),
      right: Number(attrs.match(/xMax="([\d.]+)"/)[1]),
      top: Number(attrs.match(/yMin="([\d.]+)"/)[1]),
      bottom: Number(attrs.match(/yMax="([\d.]+)"/)[1]),
      text: [...words.matchAll(/<word\b[^>]*>([\s\S]*?)<\/word>/g)].map(m => m[1]).join(' ')
    }));
    for (const line of lines) {
      assert(line.left >= 10 && line.right <= width - 10 && line.top >= 10 && line.bottom <= height - 10, `Text extends outside safe page bounds: ${line.text}`);
    }
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const a = lines[i], b = lines[j];
        const horizontal = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const vertical = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        assert(horizontal <= .5 || vertical <= .5, `Overlapping text: ${a.text} / ${b.text}`);
      }
    }
    const footer = lines.find(line => line.text === `${profile.name} / Curriculum vitae`);
    assert(footer, 'Missing footer');
    const content = lines.filter(line => line !== footer && !/^0[12] \/ 02$/.test(line.text));
    const gap = footer.top - Math.max(...content.map(line => line.bottom));
    assert(gap > 10, `Content collides with footer: ${gap.toFixed(1)} pt clearance`);
    gaps.push(Number(gap.toFixed(1)));
  }
  console.log(`${variant.filename}: 2 A4 pages, tagged text, correct content and raw/default reading order, ${actualLinks.length} clickable links (4 engineering), no private material or text overlap; footer clearance ${gaps.join(' / ')} pt.`);
}
