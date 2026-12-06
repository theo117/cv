# CV V3 — Engineering Edition implementation report

Completed locally on 6 December 2026. No commit, push, deployment or publication was performed. The existing two downloadable URLs and the two-page A4 design are retained.

## Files created or modified

| File | Change |
| --- | --- |
| `data/professional-profile.json` | Natural junior summaries, relevant shared skills, concise experience and repository-supported project copy; distinct variant ordering, omissions and backend project overrides. Website content uses the same profile. |
| `data/project-engineering-links.json` (new) | Shared project-to-engineering route map for Node scripts and the website. |
| `data/project-engineering-links.ts` | Typed website export of the JSON map; no second route list. |
| `scripts/cv-content.mjs` (new) | Shared skill/project selections and case-study route/repository checks for generation and PDF validation. |
| `scripts/generate-targeted-cvs.mjs` | Data-driven featured label, role-specific projects/skills, compact engineering links, compact complete qualifications, and single-run continuation header text. |
| `scripts/validate-cvs.mjs` | Preserves previous checks and adds exact link/page/order checks, both default/raw reading order, every-page dimensions, text bounds and pairwise line-overlap checks. |
| `assets/css/cv-targeted.css` | One small continuation-header display correction for extraction. Original typography, body/skill font sizes, line heights, margins, colours and numbered sections retained. |
| `cv-junior-fullstack.html`, `cv-junior-backend.html` | Regenerated HTML sources. |
| `public/Theodore_Nelson_CV_Junior_Fullstack_Developer.pdf`, `public/Theodore_Nelson_CV_Junior_Backend_Developer.pdf` | Replaced with tagged, selectable-text PDFs at the existing filenames. |
| `README.md` | Documents variant selection, shared routes, commands and expanded PDF validation. |
| `docs/CV_V3_IMPLEMENTATION_REPORT.md` (new) | This report. |

No source application code, engineering case studies, qualification facts, employment dates, contact details or installer destination were altered. `package.json` and the existing Chrome/Poppler pipeline remain in use. Build artifacts in ignored `out/` contain the new downloads.

## Design and page management

Page 1 contains identity/contact information, summary, skills and all four employment entries. Page 2 contains four projects and all three qualifications. Three bullets are used for each featured project. The full-stack CV uses 3/2/2/1 project bullets; backend uses 3/2/1/1. The redundant featured-project introduction was removed because the bullets explain the software. Institution, qualification level and certificate share a line, preserving all qualification text and links.

The repeated page-two name and role form a single text run, separated by a slash and aligned left. This small change prevents Poppler default extraction from placing the repeated role between the project section number and title. The professional first-page header, page numbering, rules, green accent and footers retain the established design. No font size reduction, rasterised text, photographs, bars, icons or diagrams were introduced.

## Previous and revised summaries

### Junior Full-Stack Developer

Previous:

Java and full-stack developer with an NQF Level 6 diploma and professional IT support experience. Builds business applications with Spring Boot, Next.js, React, TypeScript and relational databases. Brings Docker deployment, troubleshooting and CRM frontend experience, applying senior-developer feedback to maintainable software and continuing development within an engineering team.

Revised (48 words):

Junior full-stack developer with an NQF Level 6 Diploma in Systems Development and professional IT support experience. Gaining commercial development experience at Pinnacle ICT, contributing to an existing CRM with senior-developer feedback. My independent projects use Java, Spring Boot, React, Next.js, relational databases, testing and Docker deployment configuration.

### Junior Java / Backend Developer

Previous:

Java developer with an NQF Level 6 diploma and professional IT support experience. Builds Spring Boot REST APIs, authenticated applications and relational data models, alongside Next.js, React and TypeScript projects. Brings Docker deployment, debugging and CRM frontend experience, applying senior-developer feedback to maintainable software while developing within an engineering team.

Revised (45 words):

Junior software developer with an NQF Level 6 Diploma in Systems Development and professional IT support experience. Currently gaining commercial development experience at Pinnacle ICT. My independent projects cover Java, Spring Boot, REST APIs, layered architecture, dependency injection, relational databases, authentication, database transactions and testing.

## Previous and revised experience

Roles, employers, periods, locations and independent-project classification are unchanged. Adcock Ingram and Netsurit retain their concise troubleshooting/user-support descriptions.

### Pinnacle ICT — Software Developer Intern

Previous:

- Updated shared styling and component layouts in an enterprise CRM using React, TypeScript, Vite and Tailwind CSS.
- Prototyped an adaptive workspace while retaining existing CRM functionality.
- Pushed frontend changes to GitLab development branches for senior-developer review and refined them following technical feedback.

Revised:

- Improved existing enterprise CRM components and styling using React, TypeScript, Vite and Tailwind CSS.
- Prototyped an adaptive CRM workspace while retaining existing application functionality.
- Used GitLab development branches to submit changes for senior-developer review and incorporated technical feedback into subsequent iterations.

### Teodor Dev Tech — Independent Software Developer

Previous:

- Develop independent applications from requirements through frontend interfaces, backend logic, API integration and relational data models.
- Configure Docker and Linux VPS delivery; maintain application source code and releases in GitHub.
- Investigate application, database and deployment defects; refine workflows and add automated checks.

Revised:

- Develop independent Java, Spring Boot and Next.js applications, covering API integration, relational data models, authentication and business workflows.
- Configure Docker/Linux VPS deployment and maintain application repositories with Git and GitHub.
- Investigate application and deployment defects, implement fixes and add automated checks where applicable.

## Technical skills and variant differences

The previous variants reused identical skill lists and both featured TradeFlow. MySQL and Supabase have been removed from shared skills because relevant practical experience is not established by the inspected evidence. Generic infrastructure terms were replaced with tools demonstrated in the source. Spring Data JPA and Spring Security are named explicitly; focused JUnit/Mockito testing, object-oriented programming, transactions, GitHub Actions, Maven and Apache Ant are represented without proficiency ratings.

| Variant | Project order | Technical emphasis |
| --- | --- | --- |
| Full-Stack | TradeFlow (featured), ChurchFlow, JavaPOS, Clinical Reasoning Assistant | React/Next.js, TypeScript, Server Actions, Drizzle/PostgreSQL, validation, deployment and Vitest. |
| Java / Backend | ChurchFlow (featured), JavaPOS, TradeFlow, Clinical Reasoning Assistant | Java, layered REST APIs, constructor injection, DTOs, JPA, Spring Security/JWT, JDBC, SQL transactions, JUnit/Mockito and Ant/MSI delivery. |

### Junior Full-Stack Developer skills

- Languages: Java, TypeScript, JavaScript, SQL.
- Frontend development: React, Next.js, HTML5, CSS3, Tailwind CSS, Vite, Java Swing.
- Backend engineering: Spring Boot, REST APIs, Spring Data JPA, Spring Security, JWT authentication, Next.js Server Actions.
- Databases: PostgreSQL, SQLite, Drizzle ORM, Relational data modelling.
- Tools & deployment: Git, GitHub, GitLab, GitHub Actions, Docker, Linux, Caddy.
- Testing & engineering: Vitest, Debugging, Input validation, Database transactions, Database migrations.

### Junior Java / Backend Developer skills

- Languages: Java, TypeScript, JavaScript, SQL.
- Backend engineering: Spring Boot, REST APIs, Spring Data JPA, Spring Security, JWT authentication, JDBC.
- Databases: PostgreSQL, SQLite, Relational data modelling.
- Testing & engineering: JUnit, Mockito, Debugging, Input validation, Object-oriented programming, Database transactions, Database migrations.
- Tools & deployment: Git, GitHub, GitLab, GitHub Actions, Docker, Linux, Maven, Apache Ant.
- Frontend development: React, Next.js, Java Swing.

## Previous and revised project copy

The lists below show the actual selected copy, including overrides. Shared default bullets remain in the profile once; only substantive backend variants use overrides.

### Junior Full-Stack Developer

#### Previous

**TradeFlow SA**

- Built React/Next.js interfaces and authenticated server actions for customers, services, quotes, invoices and PDF exports.
- Implemented Zod validation and business-scoped PostgreSQL data access with Drizzle migrations and transactional writes.
- Configured Docker/VPS delivery behind Caddy and added Vitest workflow checks; implemented a separate Spring Boot/JPA API.

**Clinical Reasoning Assistant**

- Implemented an authenticated API, input validation and AI-provider fallbacks to return structured notes and editable referral letters for clinician review.

**ChurchFlow**

- Built REST endpoints and JPA persistence for member and administration workflows, with JWT authentication and role-based access through Spring Security.

**Desktop Point of Sale**

- Implemented sales, refunds and inventory workflows with Swing and JDBC/SQLite, transactional stock updates and BigDecimal calculations; packaged a Windows MSI installer.

#### Revised

**TradeFlow SA**

- Built React/Next.js interfaces and authenticated server-side workflows for customers, quotations, invoices and PDF exports.
- Implemented business-scoped PostgreSQL queries, server-side pricing, transactions and idempotent submissions, with Drizzle migrations and historical document snapshots.
- Configured Docker/Linux VPS deployment with Caddy and GitHub Actions, plus Vitest workflow tests.

**ChurchFlow**

- Built a member administration REST API with Spring Boot, constructor-injected services, DTOs and JPA repositories.
- Implemented JWT authentication and role-based endpoint authorization; JUnit/Mockito regression tests check donation formatting using mocked persistence.

**JavaPOS — Desktop Point of Sale**

- Separated cart calculations, business logic and JDBC repositories in an offline Java Swing/SQLite application.
- Implemented sales/refund transactions with commit/rollback, BigDecimal application calculations and parameterised SQL.

**Clinical Reasoning Assistant**

- Built an authenticated Next.js API for an assistive documentation prototype with OpenAI, configurable Ollama and rule-based fallbacks; added input validation, provider timeouts, structured JSON and heuristic identifier screening.

### Junior Java / Backend Developer

#### Previous

**TradeFlow SA**

- Built customer, service, quote and invoice logic with Next.js server actions, Zod validation and PDF generation.
- Modelled PostgreSQL data with Drizzle migrations, business-scoped queries, transactional writes and document snapshots.
- Implemented a separate Spring Boot/JPA API; configured Docker/VPS delivery behind Caddy and added Vitest workflow checks.

**ChurchFlow**

- Built REST endpoints and JPA persistence for member and administration workflows, with JWT authentication and role-based access through Spring Security.

**Desktop Point of Sale**

- Implemented sales, refunds and inventory workflows with Swing and JDBC/SQLite, transactional stock updates and BigDecimal calculations; packaged a Windows MSI installer.

**Clinical Reasoning Assistant**

- Connected a typed Next.js API to AI providers with input validation and fallback handling, returning structured documents for clinician review.

#### Revised

**ChurchFlow**

- Developed a Spring Boot REST API for member and administration workflows, separating controllers, services, DTOs and Spring Data JPA repositories.
- Used constructor dependency injection and Spring Security for JWT authentication and role-based endpoint authorization.
- Added JUnit and Mockito regression tests for donation amount formatting with mocked persistence.

**JavaPOS — Desktop Point of Sale**

- Applied object composition to separate cart calculations, business logic and JDBC repositories in an offline Java Swing/SQLite application.
- Implemented sales/refund transactions with commit/rollback, BigDecimal application calculations and parameterised SQL; configured Ant builds and Windows MSI packaging.

**TradeFlow SA**

- Built authenticated Next.js workflows with business-scoped PostgreSQL queries, server-side pricing, transactions, idempotent submissions and historical snapshots; configured Docker/Caddy deployment and Vitest tests.

**Clinical Reasoning Assistant**

- Built an authenticated Next.js API for an assistive documentation prototype with OpenAI, configurable Ollama and rule-based fallbacks. Added input validation, provider timeouts and structured JSON.

## Technical claims and source evidence

The primary evidence is `data/engineering/*.json`, guarded by `data/engineering.ts`. Studies were inspected at their existing immutable revisions. New CV wording draws from verified implementation and the supplied professional experience; proposed improvements and retrospective challenge narratives were not turned into achievements.

| Project | Added or clarified engineering evidence | Pinned source baseline |
| --- | --- | --- |
| TradeFlow SA | Business-scoped access, server-side pricing, idempotent submissions, transactions, Drizzle migrations/document snapshots, deployment configuration and Vitest. The separate Spring module is omitted from the CV; the Next.js app is not represented as having Spring as its primary backend. | [`d2f8bb029d05`](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/lib/create-submission.ts) |
| ChurchFlow | Layered REST API, constructor injection, DTOs/JPA, JWT/roles and focused JUnit/Mockito donation-formatting regression tests. Mocked persistence is explicit. | [`2336faa02a51`](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/test/java/com/churchmanagement/api/service/DonationPrecisionTest.java) |
| Java Desktop POS | Object composition and separated logic/repositories, JDBC commit/rollback, parameterised SQL and BigDecimal application calculations. Ant/MSI packaging is emphasised in backend. No Maven or comprehensive coverage claim. | [`8131eb05ab1a`](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java) |
| Clinical Reasoning Assistant | Authenticated Next.js API, conditional OpenAI/Ollama/rule fallback, input validation, provider timeouts, structured JSON and heuristic identifier screening. Described as an assistive documentation prototype. | [`f27cd2c29619`](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/app/api/analyze-case/route.ts) |

Supporting source references used from the studies:

- TradeFlow: `app/dashboard/quotes/actions.ts`, `app/dashboard/customers/actions.ts`, `lib/create-submission.ts`, `lib/document-snapshots.ts`, `lib/db/schema.ts`, `Dockerfile`, `compose.prod.yml`, `.github/workflows/deploy.yml`, `tests/workflows.test.ts`, `tests/quote-money.test.ts` and `tests/document-snapshots.test.ts`.
- ChurchFlow: `MemberController.java`, `MemberService.java`, `MemberRequest.java`, `MemberRepository.java`, `SecurityConfig.java`, `JwtAuthenticationFilter.java`, `DonationPrecisionTest.java` and `backend/pom.xml`, at their full paths in the study source index.
- JavaPOS: `CartItem.java`, `CartService.java`, `SaleRepository.java`, `DatabaseManager.java`, `POSApp-main/build.xml`, `POSApp-main/build-installer-msi.bat` and `.github/workflows/build-msi.yml`.
- Clinical prototype: `app/api/analyze-case/route.ts`, `lib/caseInput.ts`, `lib/openai.ts`, `lib/ollama.ts`, `lib/piiGuard.ts` and `lib/clinicalEngine.ts`.

The four key files linked in the table were also re-read through GitHub at the pinned commits during this task. Source presence is evidence of implementation, not evidence that every line was authored solely by the portfolio owner.

## PDF verification

| Check | Full-Stack | Java / Backend |
| --- | --- | --- |
| Pages | 2 | 2 |
| Size, both pages | A4, 594.96 × 841.92 pt | A4, 594.96 × 841.92 pt |
| Tagged/selectable text | Yes | Yes |
| Summary length | 48 words | 45 words |
| Exact hyperlink annotations | 20, including 4 engineering links | 20, including 4 engineering links |
| Raw and default extraction | Complete and ordered on intended pages | Complete and ordered on intended pages |
| Content-to-footer text clearance, pages 1 / 2 | 25.7 / 12.1 pt | 13.0 / 40.6 pt |
| Bounding boxes | Within safe page bounds; no overlapping text lines | Within safe page bounds; no overlapping text lines |
| Private-material markers | None detected | None detected |

All intended selected skill rows, contact details, job fields/bullets, project stacks/bullets, qualifications, section numbers and page numbers are verified against extracted text. Validation checks exact link destinations, counts, page placement and project order. The 20 annotations comprise five contact/profile links, twelve project links and three certificates. Public web-root URLs are normalised for their trailing slash only.

Both pages of both PDFs were rendered with Poppler and visually inspected at 1500 px height. The original typography is readable, featured projects are prominent, qualifications and footers remain clear, and no clipping or overlapping content is visible. Rendered previews and raw/default extraction files are available in the local review directory `/tmp/cv-v3-review/`, outside the repository.

## Hyperlink verification

Read-only HTTP checks on 6 December 2026 returned 200 for all four GitHub project repositories, three live-demo destinations, the preserved MSI release link (following its release-asset redirect), all four engineering routes and all three certificates. The portfolio homepage and GitHub profile also returned 200. All four engineering pages were additionally fetched and their actual case-study titles verified, so no engineering-page deployment dependency was found. HTTP reachability does not establish authenticated application functionality or production reliability.

LinkedIn returned HTTP 999 to automation. The existing LinkedIn destination and PDF annotation are preserved, but public profile availability could not be verified automatically. Telephone and email annotations are checked as exact `tel:` and `mailto:` destinations; no call or email was sent. Installer availability was checked with HEAD, without executing or validating the Windows package.

## Required commands and runtime checks

| Command | Result |
| --- | --- |
| `npm run cv:generate` | Pass; both existing public PDFs and HTML sources regenerated with Chrome. |
| `npm run cv:validate` | Pass; both PDFs satisfy all original and expanded checks, including raw/default order. |
| `npm run engineering:validate` | Pass; four case studies and 32 source excerpts structurally validated. |
| `npm run lint` | Pass. |
| `npm run typecheck` | Pass. |
| `npm test` | Pass; all four existing tests, zero failed/skipped. |
| `npm run build` | Pass; homepage, engineering index, four case studies and existing share route exported. |

Chrome generation, Node-to-Poppler calls and Turbopack required execution outside the restricted sandbox. Initial sandbox permission errors were resolved by rerunning those same commands with the permitted execution mode; no build configuration or validation check was disabled. The four project applications and their own test suites were not executed. The 32 excerpts were structurally validated; the optional full source-snapshot comparison was not run because that snapshot tree was not present.

## Authorship, confirmation and limitations

- Employment dates, locations, qualifications and reported Pinnacle CRM/GitLab work remain based on the supplied profile and brief, rather than independent employer verification. No approvals, assignments completed, production deployments or business outcomes have been added.
- The owner should be ready to explain their personal implementation contribution and hands-on familiarity with every listed skill, especially focused JUnit/Mockito testing and Maven/Ant build tooling. Repository evidence cannot establish individual proficiency or authorship. No proficiency levels are asserted.
- ChurchFlow tests demonstrate mocked response formatting rather than end-to-end database precision. JavaPOS BigDecimal calculations do not establish SQLite round-trip monetary precision. Deployment configuration and existing public demo URLs do not establish a successful execution of every deployment workflow.
- The clinical prototype has no asserted medical validation, diagnostic accuracy, regulatory compliance, guaranteed anonymisation or automated test coverage. Heuristic screening has limits; future improvements remain in the case studies, not in the CV as completed work.
- No ATS score is promised. Tagged text, ordered extraction, conventional headings and restrained layout improve machine readability but cannot guarantee every recruiting system’s parser behaviour.
- The privacy findings are delivered in a separate local report outside this public repository. No private notes or security-review content was copied into the CVs or this report. The pre-existing archived-file deletion was left untouched; no additional deletion, history rewrite or visibility change was performed.
- Changes remain local and unpublished. Public CV downloads will use the revised files only after the owner approves a later deployment.


## Final production-export browser verification

A temporary local HTTP server and headless Chrome exercised the final `out/` export at desktop (1440 × 1000) and mobile (390 × 844) viewport sizes. Checks passed for the shared homepage summary, all four engineering destinations, both PDF download links and downloaded bytes, project-dialog open/switch/close, lazy-loaded playable JavaPOS video and pause-on-close, mobile navigation, all four engineering pages and native disclosures, the engineering index and existing share route. No browser runtime exceptions were recorded.

Both exported PDF files are byte-identical to their `public/` counterparts:

| Variant | SHA-256 |
| --- | --- |
| Java / Backend | `fb0ab96e380ad141c052e77a635b9286d0665a27e3a31b8b8687cd87920f5513` |
| Full-Stack | `392368502f62c626604947241dd34d686b35fa1ccac9fef663bb85576d80ae27` |

An explicit comparison with the initial profile confirmed unchanged contact information, link destinations, employment metadata, qualifications, project repository/live/installer URLs and download filenames. The final export has no `docs/`, `archive/` or `data/` directories and no detected private-document or known referee text markers. The build-only change to generated `next-env.d.ts` was restored to its original content.
