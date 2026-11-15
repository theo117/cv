# CV and portfolio improvement report

## Phase 1: implementation audit (before editing)

Reviewed on 15 November 2026. The working tree was clean. No applicable AGENTS.md was found in the project or its ancestors.

- **Application:** Next.js App Router, React 19, TypeScript, Tailwind 4; static export to `out/`. `/` and `/share-20260729` render `components/portfolio.tsx`.
- **Content:** contact links, four project records, employment history, skills and qualifications are hardcoded in `components/portfolio.tsx`; duplicate facts occur in three CV HTML documents and older review notes. There is no shared content source.
- **Active CV:** `cv-junior-developer.html` + `assets/css/cv-developer-v2.css`, exported by `scripts/generate-developer-cv.mjs` to `public/Theodore_Nelson_CV_Junior_Developer.pdf`. Two A4 pages, Arial body at 10.5 pt, monospace section labels, lime accents, single-column reading order.
- **Other CVs:** `print-cv.html`, `assets/css/cv-print.css`, PowerShell exporter and `public/Theodore_Nelson_CV_Systems_Development.pdf` are a separate legacy version; `cv-support-engineer.html` is a support-focused source. Preserve all original sources and PDFs.
- **Website design:** self-hosted Geist/Geist Mono; dark #080c0f, white #edf2f3, ice-blue #b6dce5. Silver landscape hero, TN monogram, native section links, project orbit, modal details and staggered project articles. Existing design settings: variance 8, motion 7 in the hero / 3 in content, density 3; retained.
- **Interaction/performance:** scene isolated in an iframe with readiness fallback, frame-rate/pixel caps and pause control; GSAP orbit has keyboard focus, native dialog and reduced-motion layout. Videos already have no source until play and responsive WebP posters. Static project articles already exist below the orbit, but need a direct shortcut. Mobile navigation uses native details/summary; reveal observer keeps content accessible without JavaScript.
- **Commands:** `npm run build` and `npm run lint`; strict TypeScript configuration but no typecheck script; no automated test suite or test script. Existing dependencies are installed. Local Chrome and Poppler are available for PDF/browser checks.
- **Issues:** generic Pinnacle bullets; stale Teodor Dev Tech end date; TypeScript and deployment evidence underrepresented; TradeFlow incorrectly suggests the website uses Spring Boot and Vercel hosting; ChurchFlow and POS database labels are stale; public reference names/phone numbers appear on the page and active CV; qualification titles are abbreviated; share-route social image points to a missing asset.

## Content and positioning changes

1. **Professional positioning:** introduced a 50-word Java/Backend summary and a 48-word Full-Stack summary. Both connect formal training, application development, professional IT support, deployment and senior-developer feedback without claiming seniority or commercial results.
2. **Pinnacle ICT:** replaced generic duties with three bullets covering React/TypeScript styling and component work, an adaptive-workspace prototype, GitLab development branches and review-driven revisions. These details come from the user's explicit confirmation during this task, not access to the employer's private repository. Nothing says the work was merged, approved for production or deployed.
3. **Teodor Dev Tech:** updated `2022–2025` to `2022–Present` because the user explicitly confirmed continuing activity; the 2022 start comes from the existing CV. Used **Independent Software Developer** and **Independent projects**. Removed unsupported small-client positioning and did not introduce Founder, customers, contracts or revenue.
4. **Earlier support experience:** retained both employers, job titles, dates and Johannesburg locations. Shortened duties around incident investigation, documentation and user communication, without describing support as engineering employment. Did not retain the unsupported "10 years" total from older sources.
5. **Project accuracy:** corrected TradeFlow's actual web architecture, ChurchFlow's current PostgreSQL backend and the POS application's SQLite persistence. Added concrete database, authentication, transaction, validation and testing details. Clinical content describes software behaviour and clinician review, not clinical accuracy.
6. **Skills:** six clear categories, ordered by the target role. Java, TypeScript and SQL remain easy to scan. Added demonstrable GitLab, Vite, Drizzle, Zod, Docker, Caddy and Vitest experience. Avoided repeating JDBC, Git and infrastructure tools across categories. MySQL and Supabase are retained from the existing verified-by-owner CV inventory; their current use is not attributed to ChurchFlow or POS. GitLab and Vite come from the user's Pinnacle confirmation. Zustand, AG Grid and Recharts were also user-confirmed but were omitted from the compact primary skills inventory to keep the strongest skills prominent.
7. **Education:** read the scanned local certificates visually. Used **Diploma (Dip.) Systems Development**, **Boston City Campus**, **NQF Level 6**. The certificate says the diploma was conferred on **23 June 2025**; the existing **2022–2024** study period is retained and labelled separately from **Awarded 2025**. Used the full Systems Support certificate title and the Microsoft credential's Enterprise Desktop Support Technician on Windows 7 specialisation. No new qualification or award was invented.

## Sources and technical verification

Repository source was inspected through the connected GitHub tool on 15 November 2026. A repository and its source code establish implemented code; they do not establish paid usage, successful production execution or the exact revision running on a public host.

| Project | Inspected revision | Evidence and resulting wording |
|---|---|---|
| TradeFlow SA | [`d2f8bb0`](https://github.com/theo117/TradeFlow_SA/commit/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9) | `package.json`, `auth.ts`, `app/dashboard/quotes/actions.ts`, `lib/db/schema.ts`, migrations and tests establish React/Next.js/TypeScript, Auth.js, Zod, PostgreSQL, Drizzle, business-scoped queries and transactional writes. Quote/invoice PDF routes and document-snapshot code are present. |
| TradeFlow delivery | Same revision | `compose.prod.yml` builds the Next.js application and a migration service; `.github/workflows/deploy.yml` contains SSH/Docker VPS delivery. README documents Linux, Caddy and PostgreSQL managed in a separate infrastructure repository. Vercel **hosting is retired**; Blob storage remains. The CV says **configured delivery**, without claiming this revision deployed successfully. OVH ownership/configuration was not independently verified and is omitted. |
| TradeFlow Java API | Same revision | `backend/README.md`, Java controllers/services, security classes and JPA repositories implement a **separate Spring Boot API**. The web server actions access PostgreSQL directly; production Compose does not launch this Java service. Its role in serving public production requests is unverified and is not claimed. |
| TradeFlow integrations | Same revision | PayFast checkout/webhook code exists but billing is explicitly gated; disabled-billing tests confirm that default-disabled paths make no provider calls. `lib/whatsapp.ts` contains Cloud API requests, consent/configuration checks and webhook validation. `lib/sharing.ts` builds email-client links; account email delivery is configuration-dependent. Portfolio notes describe these as **configuration-dependent code**, not proven successful live transactions/messages. |
| TradeFlow tests/CI | Same revision | The tree contains **15 `.test.ts` files**, including workflow, monetary, snapshot, migration and PDF tests. [CI run 39034018466](https://github.com/theo117/TradeFlow_SA/actions/runs/39034018466) reports successful frontend lint, typecheck, test and build steps, but the Java backend Test step failed. The overall CI run failed. [Deployment run 39034018485](https://github.com/theo117/TradeFlow_SA/actions/runs/39034018485) and Production gates also failed. These pre-existing remote failures were not changed. No current **183 passing tests / 14 files** claim is made. TradeFlow tests were not rerun locally in this portfolio checkout. |
| ChurchFlow | [`2336faa`](https://github.com/theo117/church-management-system/commit/2336faa02a513a1ad8989a97d6d11bae9d83cc6b) | `backend/pom.xml`, PostgreSQL driver configuration, `MemberController`, `MemberService`, JPA repositories and `SecurityConfig` establish Spring Boot REST endpoints, JWT authentication, role-based endpoint restrictions and relational persistence. Current PostgreSQL replaces the stale MySQL project label. DTOs, JavaScript API modules and Flyway migration files are present. Migration execution in production was not independently tested. |
| Desktop Point of Sale | [`8131eb0`](https://github.com/theo117/POS-App-v1/commit/8131eb05ab1a31e22cfeea1716ebaa9544205374) | `JavaPOS.java`, `DatabaseManager.java` and `SaleRepository.java` establish Swing, **JDBC/SQLite**, BigDecimal calculations, sales/refund transactions, stock updates and rollback handling. MSI build files and the existing downloadable release establish packaging. MySQL is not the current application database. The Windows installer was not executed on this Linux host. |
| Clinical Reasoning Assistant | [`f27cd2c`](https://github.com/theo117/clinical-reasoning-assistant/commit/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4) | `app/api/analyze-case/route.ts`, `lib/openai.ts`, `lib/clinicalEngine.ts` and `lib/caseStorage.ts` establish a Clerk-authenticated TypeScript API, input validation, OpenAI communication, configured Ollama/rule fallbacks, typed outputs and per-user browser storage. No central case database, clinical validation or successful live provider calls are claimed. |

### Information still requiring confirmation

- Exact Pinnacle start month: the user reports approximately July 2026 and confirms being active by August. The CV retains **2026–Present** pending employment documentation.
- Start/end months and employment contracts for the other roles were unavailable. Existing years are retained; permanent/contract status is not invented. Johannesburg/Pretoria employer locations follow the explicit owner confirmation recorded in `CV-DESIGN-REVIEW.md`.
- Pinnacle branch names `test-push` and `redesign/adaptive-workspace`, CRM stack and contributions are user-attested. Employer repository access, merge status and production deployment were not verified. The broader dashboard/navigation concepts are not described as completed features.
- The diploma's existing study dates are not printed on the award certificate. Confirm the 2022–2024 study range against a transcript if greater precision is needed. The 2025 award date is directly evidenced.
- MySQL/Supabase experience is supported by existing CV content rather than a new repository walkthrough. Be ready to discuss the relevant historical work; omit a skill from an application if it no longer represents interview-ready capability.
- Paid client work, usage metrics, business outcomes, team size and production ownership were not established. No fabricated metrics were added.

## CV implementation and preservation

- Shared factual source: `data/professional-profile.json`; role-specific overrides change summary, skills order, project order and technical emphasis only. Both variants render exactly the same employment and education records.
- Generator: `scripts/generate-targeted-cvs.mjs`, exposed as `npm run cv:generate`. Generated reviewable sources are `cv-junior-backend.html` and `cv-junior-fullstack.html`. `--html-only` is available without Chrome.
- Styling: `assets/css/cv-targeted.css` extends the unchanged original stylesheet. Original typography, margins, hierarchy, lime accent and two-page philosophy are retained. Main text is 10.5 pt; skills and experience are 10 pt. Spacing and copy were tightened to fit readable content rather than reducing everything to small type.
- Outputs: `public/Theodore_Nelson_CV_Junior_Backend_Developer.pdf` and `public/Theodore_Nelson_CV_Junior_Fullstack_Developer.pdf`.
- The original developer PDF contained personal referee details. After validating the new PDFs, moved it outside the public export to `archive/original-cvs/Theodore_Nelson_CV_Junior_Developer.pdf`. Original and archive Git blob hashes both equal `f9a2001d568d9fbdb3c392ca29c572d2b244c207`: its bytes are unchanged. The old public download path is intentionally retired; all current website download links use the new filenames.
- Original `cv-junior-developer.html`, `cv-support-engineer.html`, `print-cv.html`, original CSS/generator and Systems Development PDF are retained. Historical review documents are also retained and may contain superseded claims. They are not the current content source.

## Portfolio alignment and focused UX changes

- Updated introduction, project descriptions, employment, capabilities and qualification details from the same JSON as the CVs.
- Full-Stack PDF is the default navigation download; both variants are accessible from the introduction and contact area.
- Added direct project index links and a shortcut to the existing article list. The animated orbit, project modals and demonstrations remain available.
- Removed public personal referee details; retained the `references` anchor with a simple availability statement.
- Made engineering notes visible so architectural limitations, integration status and clinician-review boundaries are actually readable.
- Mobile menu now closes after following a link, clicking outside or pressing Escape; Escape returns focus to the menu summary. Existing keyboard focus styles and native navigation remain.
- Reduced-motion mode uses the existing hero poster without creating the renderer iframe or requesting its 3D runtime. Removed unconditional scene module preloads. Normal-motion visitors retain the animated hero, pause button, transitions and project orbit.
- Video sources remain absent until Play; existing responsive posters, static HTML content, scene render caps and offscreen pausing are retained. No new runtime dependency or visual assets were added. The 11 MB scene asset directory and 3.4 MB videos remain local and are loaded according to existing interaction needs; no benchmark score is claimed.
- Corrected the share route's missing social-image path and updated the main description/language to South African English. Routes, main navigation labels, typography and visual identity are unchanged.
- Scoped ESLint away from captured third-party minified renderer assets; first-party code and the scene adapter remain linted. Added a typecheck script and updated README regeneration instructions.

## Validation results

### Code and build

- `npm run build`: **passed**; static export includes `/` and `/share-20260729` plus the expected not-found page.
- `npm run lint`: **passed**, no warnings after excluding third-party generated assets.
- `npm run typecheck`: **passed** with strict TypeScript settings.
- `npm run cv:generate`: **passed** using local Chrome and temporary browser profiles.
- `npm run cv:validate`: **passed**. This is a focused artifact/content validator, not an application unit-test suite. It checks full bullet text, target page placement, skill and qualification content, contacts, link annotations and footer clearance.
- No pre-existing portfolio unit/integration test suite or `test` script exists; no claim that such a suite passed is made.
- `git diff --check`: **passed**.

### PDF inspection

- Both documents open and report **two tagged A4 pages**, unencrypted and searchable/selectable. Fonts are embedded with Unicode mappings.
- Both raw and layout text extraction were reviewed. All four employment entries are on page one; all four selected projects and all three qualifications are on page two.
- Each PDF contains **16 clickable annotations**: five contact links, eight project links and three certificates. Contact details and employment dates match the shared source.
- Private referee names and phone numbers are absent from both new PDFs and current portfolio content. The archived original is absent from the final `out/` export.
- Rasterised and visually inspected **every page of both final PDFs**. No clipped content or overlap remains. The original font treatment and two-page layout are preserved. Text bounds and automated page-placement checks complement visual inspection.
- Footer text clearance is **25.7 pt on page one** and **12.1 pt on page two** for both variants. An early draft exposed a real overflow problem that extraction alone did not detect; the copy/layout were corrected and final outputs rechecked.
- This establishes practical text extraction and visual quality, not certification by a proprietary ATS or a physical print test.

### Links

- Public HEAD checks returned **HTTP 200** for all four project repositories, GitHub profile, three project live URLs, portfolio homepage, three certificate PDFs and the existing Windows MSI release.
- LinkedIn rejects automation: HEAD **405**, GET **999**. The existing profile URL is retained and its live availability could not be automatically confirmed.
- Mail and telephone links have correct URI annotations; no mail or calls were sent.
- Public page availability does not establish that authenticated application workflows, payment processing, WhatsApp delivery or AI requests succeed. Those external production systems were not modified or exercised.

### Browser inspection

- Tested the actual production export in local Chrome at **1440 × 1000** and **390 × 844**, with screenshots visually reviewed. Neither viewport has horizontal page overflow.
- Normal-motion desktop: renderer reached **ready**; Pause/Resume changed the scene control state correctly. Direct project links reached their corresponding articles. The native project dialog opened with Enter, switched projects, closed with Escape and returned focus to its opening card. The TradeFlow demo played after pressing its poster control.
- Before interaction, all eight video elements (four articles plus modal counterparts) had **no `src`**, so no project video download was started unnecessarily.
- Mobile/reduced-motion: keyboard Enter opened navigation; choosing Work closed it; Escape closed it and restored summary focus. Direct access to the Clinical project worked. Mobile navigation, project content and About screenshots were reviewed.
- With reduced motion set before navigation, there was **no scene iframe** and **no request for the 3D scene scripts/assets**. The existing poster remained visible.
- On `/` and the exported `/share-20260729.html`, both new CVs and all three certificates returned **HTTP 200** with `application/pdf`. Full-Stack was confirmed as the default. No broken fragment targets or private referee details were found.
- Browser protocol recorded **zero JavaScript exceptions and zero non-cancelled failed requests**. New public PDFs and their exported copies were also byte-compared successfully.
- Browser QA used Chrome DevTools Protocol with the existing local Chrome installation; no project test dependency was installed. Detailed results and screenshots are in `/tmp/cv-upgrade-proof/` for this session. This is targeted keyboard/responsive/reduced-motion coverage, not a formal WCAG conformance audit or a Lighthouse benchmark.

### Failures encountered and resolution

- Sandbox initially blocked Chrome/Poppler child processes and Turbopack's local worker port. Required commands succeeded with approved local execution outside the sandbox. These were environment restrictions, not ignored code errors.
- Initial lint scanned captured minified third-party renderer files: **58 errors and 3,374 warnings**. Corrected the lint scope with `public/igloo/assets/**`, retaining checks on first-party code. Final lint passes.
- Initial PDF overflow and insufficient footer reserve were fixed through shorter copy and small spacing changes. The final automated validator fails if content is on the wrong page or footer text clearance falls below 10 pt.
- Temporary Chrome automation required adjustments for scrollbar width, serialisable DOM predicates and native key events. Only completed checks are reported as passes.
- Pre-existing TradeFlow Java CI, deployment and production-gate failures are external to this change and remain unresolved. No external code, workflows or infrastructure were changed.

## Recruiter assessment (subjective)

This assesses the final presentation for junior South African developer applications, not the probability of an interview, an independent credential audit or the candidate's performance in a technical interview. Both variants share the same underlying evidence and score.

| Category | Weight | Score / 10 | Reasoning |
|---|---:|---:|---|
| Professional positioning | 15% | 8.8 | Clear Java/full-stack identity; formal training and transferable IT experience are immediately visible. Target-specific summaries improve relevance without changing history. |
| Technical credibility | 20% | 8.5 | Concrete repository-backed transactions, data models, API/authentication and deployment configuration. Honest distinction between Next.js web logic and the separate Java API. Remote Java CI and untested live integrations limit the strength of reliability claims. |
| Professional experience | 20% | 8.0 | Pinnacle now demonstrates identifiable frontend work, GitLab branches and feedback; independent development is current and older support remains relevant. Exact months, merged employer contributions and measured outcomes are still unavailable. |
| Project quality and evidence | 20% | 8.8 | Four reviewable applications, source links, live entry points and an installer; meaningful engineering details replace promotional descriptions. Real-user adoption and latest-production-revision evidence remain limited. |
| ATS compatibility | 10% | 9.0 | Standard headings, single-column text, readable chronology, embedded searchable fonts, working link annotations and extraction/page-placement validation. No proprietary ATS was tested. |
| Visual presentation | 10% | 9.0 | Original clean two-page design retained; all pages visually checked, consistent hierarchy and readable type. Page two is relatively dense but remains clear. |
| Accuracy and consistency | 5% | 8.5 | Shared records prevent employment/qualification drift; stale database and hosting labels corrected; privacy protected. Some dates and historical skills remain owner-attested rather than independently documented. |

**Weighted score: 8.6 / 10** (unrounded: 8.605). The strongest next improvements are verified employment months, one or two employer-approved examples of reviewed work, and evidence of resolved TradeFlow Java/CI issues and successful integration verification. Add outcomes only when a defensible record exists.

## Delivery boundary

All changes are local. Nothing was committed, pushed, deployed or written to external production systems. The currently hosted portfolio and any previously downloaded CVs are unchanged until the owner approves publication separately.
