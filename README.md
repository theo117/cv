# Theodore Nelson — Developer Portfolio

A recruiter-first software developer portfolio with an editorial layout, real project screenshots, and direct CV and contact links.

## Stack

- Next.js 16 with the App Router and static export
- TypeScript
- Tailwind CSS 4 and custom CSS
- Server-rendered content and native HTML navigation
- Lucide icons

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production

```bash
npm run build
```

The static production site is exported to `out/`.

## Content

The shared professional content is in `data/professional-profile.json`. It supplies
the portfolio in `components/portfolio.tsx` and both targeted CVs. Visual styling
and responsive behaviour are in `app/globals.css`. Downloads and project media
live in `public/`.

The site intentionally has no form backend, analytics dependency, remote font request, or public API key. Contact actions use direct email, telephone, LinkedIn, and GitHub links.

## Project image performance

Project posters use pre-generated WebP sizes (480, 800, and up to 1440 pixels)
through a custom Next.js image loader, so responsive images work on static hosting.
After replacing a source screenshot, run `node scripts/generate-project-posters.mjs`
and commit the generated files in `public/images/posters/`. The script uses the
Sharp package included with Next.js. Videos are requested only after pressing play.

## Targeted developer CVs

The default download is the Full-Stack version; the Java / Backend version is
also linked in the introduction and contact section:

- `public/Theodore_Nelson_CV_Junior_Fullstack_Developer.pdf`
- `public/Theodore_Nelson_CV_Junior_Backend_Developer.pdf`

Edit `data/professional-profile.json`, then run:

```bash
npm run cv:generate
npm run cv:validate
npm run engineering:validate
npm run lint
npm run typecheck
npm test
npm run build
```

Generation requires local Chrome/Chromium (or `CV_BROWSER` set to its executable).
It writes `cv-junior-backend.html`, `cv-junior-fullstack.html` and the two new PDFs.
Use `node scripts/generate-targeted-cvs.mjs --html-only` to prepare HTML without a
browser. The targeted stylesheet extends the existing CV design. Each summary
must contain 45–65 words.

The Full-Stack CV features TradeFlow, then ChurchFlow, JavaPOS and the clinical
documentation prototype. The Java / Backend CV features ChurchFlow, followed by
JavaPOS, TradeFlow and the prototype. `skillOrder`, optional `skillOmissions` and
project overrides select role-specific content from the shared profile;
`scripts/cv-content.mjs` applies the same selections in generation and validation.
Project engineering URLs come from `data/project-engineering-links.json`, also
exposed to the website through `data/project-engineering-links.ts`. Generation
checks each route against its case study and repository instead of duplicating
engineering URLs in the CV content.

Validation requires Poppler's `pdfinfo` and `pdftotext`. It checks two tagged A4
pages, complete content and raw/default reading order on the intended pages, contact
consistency, 20 clickable links per PDF (including four engineering case studies),
exact link destinations and page order, referee privacy, text bounds, text overlap
and footer clearance. Render the PDFs and inspect
each page after changing content; automated text extraction alone cannot establish
that a document is visually correct. The portfolio evidence tests run with `npm test`. They validate content provenance and publication boundaries; they do not run the four source applications.

The original developer PDF is preserved in `archive/original-cvs/`, outside the
public export because it contains referee contact details. The original
`cv-junior-developer.html`, legacy generator, `print-cv.html`, support CV source
and Systems Development PDF are retained for reference. They do not generate the
current downloads. See `docs/CV_V3_IMPLEMENTATION_REPORT.md` for the engineering
edition's content comparison, source evidence and verification results.


## Engineering case studies

The homepage retains the original hero, motion, orbit viewer, media and product
summaries. Both project presentations link to `/engineering/` reading routes:
`tradeflow`, `churchflow`, `java-pos` and `clinical-reasoning-assistant`.
The static export uses directory indexes (`trailingSlash: true`) so these pages
work on basic static hosting. Existing route names and homepage anchors remain.

- Structured evidence: `data/engineering/*.json`, typed and guarded in
  `data/engineering.ts`. Every public technical section has a classification and
  commit-pinned source references. Draft/unverified/personal claims fail the build.
- Reusable rendering: `components/engineering/`; restrained reading styles:
  `app/engineering/engineering.css`. Diagrams include SVG descriptions and native
  expandable component explanations; these explanations also work on mobile.
- Code snippets are exact excerpts with source lines, language, purpose,
  explanation, concept and limitations. Syntax coloring is rendered on the server
  with escaped React text. No syntax service or client highlighting dependency.
- Source repository commits are immutable inspection baselines. Updating a study
  requires inspecting the new revision, replacing the relevant snippets/line
  ranges and reassessing claims. Do not just replace the commit SHA.
- No application CI/deployment success or passing test counts are implied by
  source review. No medical accuracy, compliance or guaranteed anonymisation is
  claimed for the clinical prototype.

```bash
npm run engineering:validate
npm test
npm run lint
npm run typecheck
npm run build
```

When temporary inspected source snapshots are available, also compare every
excerpt byte-for-byte (after line-ending normalization):

```bash
node scripts/validate-engineering.mjs --sources /path/to/inspection-root
```

The snapshot root contains one directory per source repository name. Fetch only
needed source/configuration files at the inspected commit; never copy secrets.

Private study guides live in `docs/interview-prep/`. Evidence and implementation
reports live in `docs/`, and the private security checklist is
`docs/private/SECURITY_REVIEW.md`. None is imported by the app or included in
`out/`; they are **not access-controlled** if this Git repository is published.
Keep the repository private if confidentiality is needed. Learning reflections
remain drafts for author confirmation and are not rendered publicly.
