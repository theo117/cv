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
npm run lint
npm run typecheck
npm run build
```

Generation requires local Chrome/Chromium (or `CV_BROWSER` set to its executable).
It writes `cv-junior-backend.html`, `cv-junior-fullstack.html` and the two new PDFs.
Use `node scripts/generate-targeted-cvs.mjs --html-only` to prepare HTML without a
browser. The targeted stylesheet extends the existing CV design. Each summary
must contain 45–65 words.

Validation requires Poppler's `pdfinfo` and `pdftotext`. It checks two tagged A4
pages, complete content on the intended pages, contact consistency, 16 clickable
links per PDF, referee privacy and footer clearance. Render the PDFs and inspect
each page after changing content; automated text extraction alone cannot establish
that a document is visually correct. No application test suite is configured.

The original developer PDF is preserved in `archive/original-cvs/`, outside the
public export because it contains referee contact details. The original
`cv-junior-developer.html`, legacy generator, `print-cv.html`, support CV source
and Systems Development PDF are retained for reference. They do not generate the
current downloads. See `CV_IMPROVEMENT_REPORT.md` for evidence and validation.
