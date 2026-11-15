// Shared factual content; preserve the original CV sources and PDFs.
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const profile = JSON.parse(readFileSync(join(root, 'data/professional-profile.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const link = (url, label) => `<a href="${escape(url)}">${escape(label)}</a>`;
const list = items => `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
const section = (number, title) => `<h2><span>${number} /</span> ${title}</h2>`;
const footer = number => `<footer><span>Theodore Nelson / Curriculum vitae</span><span>0${number} / 02</span></footer>`;

function render(variant) {
  const skills = variant.skillOrder.map(id => profile.skills.find(group => group.id === id));
  const projects = variant.projectOrder.map(id => profile.projects.find(project => project.id === id));
  return `<!doctype html>
<html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(profile.name)} | ${escape(variant.title)} CV</title>
<meta name="description" content="${escape(variant.summary ?? profile.summary)}">
<link rel="stylesheet" href="assets/css/cv-targeted.css"></head><body><main>
<div class="page"><header class="identity">
<p class="edition"><span class="accent" aria-hidden="true"></span> Curriculum vitae / Software development</p>
<h1>${escape(profile.name)}</h1><p class="headline">${escape(variant.title)}</p>
<div class="contact" aria-label="Contact"><p>${escape(profile.location)} <span class="separator">/</span> ${link(profile.links.phone, profile.phone)} <span class="separator">/</span> ${link(profile.links.email, profile.email)}</p>
<p>${link(profile.links.cv, 'cv.teodordev.co.za')} <span class="separator">/</span> ${link(profile.links.github, 'GitHub: theo117')} <span class="separator">/</span> ${link(profile.links.linkedin, 'LinkedIn: Theodore Nelson')}</p></div></header>
<section>${section('01', 'Professional summary')}<p>${escape(variant.summary ?? profile.summary)}</p></section>
<section class="skills">${section('02', 'Technical skills')}${skills.map(group => `<p><strong>${escape(group.title)}</strong> ${escape(group.items.join(' · '))}</p>`).join('')}</section>
<section class="experience">${section('03', 'Professional experience')}${profile.experience.map((job, index) => `<article class="entry ${index === 0 ? 'current' : index > 1 ? 'earlier' : ''}"><p class="date">${escape(job.period)}</p><h3>${escape(job.role)}</h3><p class="company">${escape(job.company)} <span>/ ${escape(job.location)}</span></p>${index === 1 ? `<p class="context">${escape(job.type)}</p>` : ''}${index < 2 ? list(job.bullets) : `<p>${escape(job.bullets[0])}</p>`}</article>`).join('')}</section>
${footer(1)}</div>
<div class="page"><div class="continuation"><span>${escape(profile.name)}</span><span>${escape(variant.title)}</span></div>
<section class="projects">${section('04', 'Selected software projects')}${projects.map((project, index) => `<article class="project ${index === 0 ? 'featured' : ''}">${index === 0 ? '<p class="project-label">Featured / Service business platform</p>' : ''}<h3>${escape(project.name)}</h3><p class="stack">${escape(project.cvStack.join(' · '))}</p>${index === 0 ? '<p>Full-stack management platform for South African service businesses.</p>' : ''}${list(variant.projectOverrides[project.id] ?? project.bullets)}<p class="links">${link(project.href, 'GitHub / ' + project.href.split('/').pop())}${project.liveHref ? link(project.liveHref, 'Live / ' + new URL(project.liveHref).host) : link(project.installerHref, 'Windows installer / JavaPOS 1.0.0')}</p></article>`).join('')}</section>
<section class="education">${section('05', 'Education & qualifications')}${profile.education.map(credential => `<article><p class="date">${escape(credential.period)}</p><h3>${escape(credential.name)}</h3><p class="qualification-level">${escape(credential.level)}</p><p>${escape(credential.institution)} <span class="separator">/</span> ${link(new URL(credential.certificate, profile.links.cv).href, 'Certificate')}</p></article>`).join('')}</section>
${footer(2)}</div></main></body></html>\n`;
}

const htmlOnly = process.argv.includes('--html-only');
const browser = [process.env.CV_BROWSER, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find(existsSync);
if (!htmlOnly && !browser) throw new Error('Install Chrome/Chromium or set CV_BROWSER. Use --html-only to generate sources.');

for (const [key, variant] of Object.entries(profile.variants)) {
  const summaryWords = (variant.summary ?? profile.summary).split(/\s+/).length;
  if (summaryWords < 45 || summaryWords > 65) throw new Error(`${key}: summary must be 45–65 words (found ${summaryWords}).`);
  const html = join(root, `cv-junior-${key}.html`);
  writeFileSync(html, render(variant));
  console.log(`Generated ${html}; summary ${summaryWords} words`);
  if (htmlOnly) continue;
  const temporaryProfile = mkdtempSync(join(tmpdir(), 'targeted-cv-'));
  const output = join(root, 'public', `${variant.filename}.pdf`);
  try {
    const result = spawnSync(browser, ['--headless=new', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--no-pdf-header-footer', '--allow-file-access-from-files', `--user-data-dir=${temporaryProfile}`, `--print-to-pdf=${output}`, pathToFileURL(html).href], { encoding: 'utf8', timeout: 60000 });
    if (result.error || result.status !== 0) throw result.error ?? new Error(result.stderr);
    if (!existsSync(output)) throw new Error(`Browser did not generate ${output}`);
    console.log(`Generated ${output}`);
  } finally { rmSync(temporaryProfile, { recursive: true, force: true }); }
}
