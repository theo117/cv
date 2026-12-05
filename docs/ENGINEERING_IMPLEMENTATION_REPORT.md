# Portfolio engineering upgrade: implementation and verification

Completed locally on 2026-12-05. Nothing deployed, pushed or published. The four source application repositories were accessed through read-only GitHub operations and were not modified.

## Result

Four standalone engineering deep dives plus an engineering index were added. Both the static project list and the existing orbit viewer offer an “Explore the engineering” link. The homepage is not expanded into a long technical document.

Each study includes architecture and expandable component responsibilities, actual workflows, highlighted source excerpts, retrospective decisions, implementation problems, reliability/testing boundaries, security explanations, verified commit records and proposed improvements. The POS receives eleven Java/build walkthroughs. Thirty-two excerpts in total retain exact source text, file paths, line ranges and full commit-pinned GitHub links.

All four private study guides include architecture, workflows, code walkthroughs, concepts, decisions/alternatives, twenty interview questions and reasoned answer keys, exercises, debugging scenarios, further study and draft reflections for author review. There are eighty questions in total.

## Files created

| Files | Purpose |
| --- | --- |
| `app/engineering/page.tsx` | Engineering project index |
| `app/engineering/[projectId]/page.tsx` | Static study routes and project-specific metadata/canonical links |
| `app/engineering/layout.tsx`, `app/engineering/engineering.css` | Scoped technical reading layouts using the existing design tokens |
| `components/engineering/case-study.tsx` | Shared case study sections, navigation and development history |
| `components/engineering/architecture.tsx` | Accessible SVG diagrams and native expandable component explanations |
| `components/engineering/source-code.tsx` | Server-rendered, escaped syntax highlighting and excerpt annotations |
| `components/engineering/evidence.tsx` | Reusable evidence lists and pinned source links |
| `data/engineering.ts` | Typed evidence model and build-time publication guard |
| `data/project-engineering-links.ts` | Lightweight homepage route map |
| `data/engineering/tradeflow.json` | TradeFlow source-linked content |
| `data/engineering/churchflow.json` | ChurchFlow source-linked content |
| `data/engineering/java-pos.json` | Substantial Java POS source-linked content |
| `data/engineering/clinical-reasoning-assistant.json` | Clinical prototype source-linked content |
| `scripts/validate-engineering.mjs` | Content/line-range guard and optional exact snapshot comparison |
| `tests/engineering-content.test.mjs` | Four publication/content integrity tests |
| `docs/ENGINEERING_EVIDENCE_REPORT.md` | Initial audit, evidence, inaccuracies and limitations |
| `docs/interview-prep/tradeflow.md` | Private TradeFlow study guide |
| `docs/interview-prep/churchflow.md` | Private ChurchFlow study guide |
| `docs/interview-prep/java-pos.md` | Private Java POS study guide |
| `docs/interview-prep/clinical-reasoning-assistant.md` | Private clinical prototype study guide |
| `docs/private/SECURITY_REVIEW.md` | Private security review actions, with no secret values |
| `docs/ENGINEERING_IMPLEMENTATION_REPORT.md` | This final report |

## Files modified

- `components/portfolio.tsx`: one additive engineering link in the shared project presentation; the orbit and project list reuse it.
- `app/globals.css`: one narrowly scoped style for that link.
- `data/professional-profile.json`: add Apache Ant to the POS website stack; distinguish Java calculations from SQLite money persistence; describe the clinical application as an assistive synthetic-data prototype. Employment, qualifications, CV links, media and contact values are unchanged.
- `next.config.ts`: directory-style static output (`trailingSlash: true`) for portable deep links. Existing route names remain; the existing share page is exported as a directory index too.
- `public/sitemap.xml`: add the five new engineering URLs.
- `package.json`: add `engineering:validate` and `test` commands. No dependencies added.
- `README.md`: content maintenance, evidence verification and private-document/export instructions.
- `next-env.d.ts`: Next.js regenerated the route-type import from the development path to the production `.next/types/routes.d.ts` path during the build.

## Inspected source evidence

| Project | Inspected commit | Representative evidence |
| --- | --- | --- |
| TradeFlow SA | [`d2f8bb029d058194bdb681ebaf9d7bd29744a1b9`](https://github.com/theo117/TradeFlow_SA/tree/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9) | Customer/quote actions, submission receipts, Drizzle schema, auth, integrations, Docker/Compose/deploy configuration and selected Vitest suites |
| ChurchFlow | [`2336faa02a513a1ad8989a97d6d11bae9d83cc6b`](https://github.com/theo117/church-management-system/tree/2336faa02a513a1ad8989a97d6d11bae9d83cc6b) | Member layers/DTOs, JWT/security configuration, financial formatting test, frontend requests/tests, datasource and migration |
| Java POS | [`8131eb05ab1a31e22cfeea1716ebaa9544205374`](https://github.com/theo117/POS-App-v1/tree/8131eb05ab1a31e22cfeea1716ebaa9544205374) | Sale/refund transactions, cart objects, decimal calculations, SQLite connections, passwords, browser server/sessions, Ant and MSI tooling |
| Clinical prototype | [`f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4`](https://github.com/theo117/clinical-reasoning-assistant/tree/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4) | Authenticated analysis route, ordered providers, structured request, timeout, input/identifier checks, rules and browser storage |

Every public section points to inspected source paths; excerpts additionally carry exact lines. Selected development history comes from actual commit records. SQLite persistence limitations are cross-checked with [SQLite’s column-affinity documentation](https://sqlite.org/datatype3.html#affinity_name_examples).

## Technical claims added or corrected

- TradeFlow’s web request path uses Next.js server code and Drizzle; the Spring module is shown separately. Quote ownership, authoritative pricing, generated IDs, transactional items, snapshot creation and durable submission receipts are explained. Post-commit activity logging is distinguished from the atomic write. Existing logging/integration tests are acknowledged rather than proposed as if absent.
- ChurchFlow’s constructor injection, layer/DTO responsibilities and exact role rules are demonstrated. PostgreSQL main configuration is distinguished from H2 dependency/test use. Flyway is not presented as exclusive schema control while `ddl-auto=update` remains. The donation test verifies mocked service formatting, not real database precision.
- POS uses Ant/NetBeans rather than Maven; its MSI batch script independently uses javac/jar/jpackage/WiX. Swing and browser paths share repositories but not all cart logic. Checkout/refunds use JDBC transactions; refund is local reversal rather than a payment-provider operation. BigDecimal calculations are distinguished from SQLite storage. Browser authentication uses `X-Session-Token`, with in-memory idle-expiring sessions; the server binds a wildcard address.
- The clinical app is an assistive prototype with conditional provider selection and provenance. Regex screening cannot establish anonymisation; referral specialty is outside the combined identifier scan. Schema-request formatting is distinguished from complete runtime validation, and localStorage is not a secure clinical-record system.
- Decisions are labelled retrospective and improvements proposed. No new first-person learning/experience claim is rendered.

## Validation results

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run engineering:validate` | Passed: four studies, thirty-two excerpts |
| Snapshot comparison (`--sources /tmp/portfolio-evidence`) | Passed: every excerpt matches the inspected source text and line range |
| `npm test` | Passed: four tests, no failures or skips |
| `npm run build` | Passed: static index, four study pages, existing homepage/share page |
| Static export crawl | Passed: ninety-nine local route/asset links; unique IDs and same-page targets; both PDFs valid |
| Private export check | Passed: private docs/study/security text absent from served HTML, JavaScript, data and static paths |
| Preservation comparison | Employment, qualifications, contact/download values, project media and repository/live/installer links equal the baseline |
| Desktop/mobile browser checks | Four studies at 1440px and 390px; no page overflow, including expanded code panels; source links pinned; no uncaught runtime exceptions on study pages |
| Keyboard/native controls | Enter toggles native component disclosure; diagram explanations and all source text are server rendered; reduced-motion reading works |
| Existing project viewer | Opens, switches projects, closes with Escape, reaches the corresponding engineering page and restores ordinary page scrolling on navigation |
| Media and mobile navigation | Real pointer gesture activates on-demand video; mobile menu works; CV and share routes return HTTP 200 |
| JavaScript-disabled interaction | Native architecture details expand with pointer input while application scripting is disabled |

The initial sandboxed Turbopack build failed because its worker could not bind a local port. The standard build passed outside that sandbox. A source range mismatch discovered by validation was corrected and exact-source comparison then passed. Visual review also corrected upward connection routing and cramped diagram labels. The initial simulated keyboard event omitted Enter’s text input; the corrected browser event verified native keyboard behavior. These were resolved verification issues, not outstanding source-application failures.

## Remaining limitations and author confirmation

- Source application suites were inspected, not executed. No passing counts, live deployment health, installer build success, comprehensive security audit or medical evaluation are asserted. The TradeFlow integration suite requires disposable PostgreSQL 17; ChurchFlow backend/frontend tests need their own dependencies; the POS tree and clinical package do not provide a verified dedicated application test suite here.
- The existing checkout contains no reviews, review administration or form backend. It has direct email/telephone/social contact actions. No missing review system was fabricated or removed. If another portfolio version contains it, its code is needed for migration.
- Personal learning reflections and authorship/contribution claims require author review in the study guides. They remain excluded from the website.
- Private material is outside `public/` and the static export. It is not access-controlled if this repository is subsequently published. Keep the repository private if confidentiality is needed.
- Headless Chrome emitted software-WebGL/GPU warnings for the existing ice scene. Its component/assets and the GSAP implementations were preserved; headless screenshots cannot establish animation fidelity on every physical GPU/device.
- Core Web Vitals and a complete assistive-technology audit were not measured. Browser/keyboard/layout checks are focused verification, not a universal accessibility certification.

## Private security concerns

See `docs/private/SECURITY_REVIEW.md`. The ChurchFlow Git tree tracks a production environment file; its contents were intentionally not fetched. Review it locally and rotate any live values if exposed. Fixed temporary provisioning/legacy password support, POS network/session setup, clinical screening/storage and deployment recovery are recorded without credential values. No application-repository changes or credential rotations were attempted in this task.
