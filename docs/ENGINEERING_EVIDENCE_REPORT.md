# Engineering evidence report

Inspection date: 2026-12-05. Repository access used connected GitHub read operations only. Application repositories were not changed. Source snapshots are local temporary inspection material, outside this portfolio. All website excerpts must match the commits below.

## Existing portfolio audit

- Existing static Next.js App Router export; shared professional profile; four project videos and responsive posters; GSAP project orbit/dialog; WebGL ice hero; local Geist and Geist Mono fonts.
- Tokens preserved: background `#080c0f`, surface `#10181d`, text `#edf2f3`, muted `#a5b0b6`, accent `#b6dce5`; restrained existing corner radii and Lucide family.
- Keep homepage anchors, hero, animations, product overview, downloads, career history, qualifications and direct email/telephone/social contact links. No reviews, review administration, form backend or analytics integration exist in this checkout. No such functionality can be verified or migrated here.
- Reading this as: a preservation update to a developer portfolio for recruiters and engineers, using the existing cinematic editorial aesthetic and restrained technical reading pages.
- Existing design dials: DESIGN_VARIANCE 7 / MOTION_INTENSITY 8 / VISUAL_DENSITY 4. New technical pages: 4 / 2 / 5 for readable evidence. Existing homepage dials remain unchanged.
- New routes are additive. Existing canonical homepage, social preview, share page and sitemap entries are preserved.

## Inspected revisions

- [TradeFlow_SA](https://github.com/theo117/TradeFlow_SA/tree/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9): `d2f8bb029d058194bdb681ebaf9d7bd29744a1b9`
- [church-management-system](https://github.com/theo117/church-management-system/tree/2336faa02a513a1ad8989a97d6d11bae9d83cc6b): `2336faa02a513a1ad8989a97d6d11bae9d83cc6b`
- [POS-App-v1](https://github.com/theo117/POS-App-v1/tree/8131eb05ab1a31e22cfeea1716ebaa9544205374): `8131eb05ab1a31e22cfeea1716ebaa9544205374`
- [clinical-reasoning-assistant](https://github.com/theo117/clinical-reasoning-assistant/tree/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4): `f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4`

## TradeFlow SA

Verified: `app/dashboard/customers/actions.ts` scopes update/delete predicates by authenticated business ID and customer ID. `app/dashboard/quotes/actions.ts` resolves billing access, parses Zod input, checks customer and service ownership, calculates prices from stored services, inserts quote and items and freezes non-draft documents inside `createOnce`. Activity logging follows the transaction and is not part of its atomic write. `lib/create-submission.ts` validates UUID submission keys, takes a transaction-scoped PostgreSQL advisory lock, checks a tenant/operation/key receipt, executes writes and stores the receipt in the same transaction. Reusing a key returns its original result, not a comparison of payloads.

`lib/db/schema.ts` declares actual foreign keys and numeric columns. Tenant checks in application code complement foreign keys; do not claim universal database-enforced tenant isolation. `auth.ts`, `lib/auth.ts`, `lib/password.ts` implement NextAuth credentials, bcrypt verification, session-version checking, verified-user/business resolution and billing access. `Dockerfile` uses staged Node builds and a non-root runner. `compose.prod.yml` targets external proxy/backend networks. `.github/workflows/deploy.yml` invokes remote Docker Compose through SSH. This is deployment configuration, not proof of current production health. `backend/README.md` describes a separate Spring API; it is not in the inspected web compose request path.

Tests inspected: financial integration suite with disposable PostgreSQL 17 and an environment gate; money/workflow/snapshot tests. No application test passing count is claimed. Existing structured/redacted logs in `lib/observability.ts` mean improvement should be monitoring/alerts and coverage, not inventing a lack of logging. Improve pinned deployment artifacts, rollback/recovery rehearsal and architecture documentation.

## ChurchFlow

Verified: Java 21 and Maven dependencies; constructor injection in `MemberService`; member controller/service/repository/entity/DTO path. PostgreSQL is configured in `backend/src/main/resources/application.properties`; H2 is a supported dependency and used by security tests, not evidence of the deployed database. The inspected configuration still has Hibernate `ddl-auto=update` alongside Flyway dependencies and a V2 auth migration; do not claim a fully migration-managed schema.

`SecurityConfig` allows public auth/health, admin-only admin endpoints, writes for ADMIN/PASTOR/SECRETARY/TREASURER, API GET for these roles plus MEMBER, then deny-all. `JwtAuthenticationFilter` rejects malformed/invalid tokens and disabled users; `JwtService` verifies signed expiring tokens and rejects weak configured secrets. Member DTO/controller lack Bean Validation annotations and missing members throw generic RuntimeException. `DonationPrecisionTest` mocks persistence and checks formatted cents through create/list/update; it does not verify database precision. `js/api.js` adds bearer headers, a request timeout, 401 logout and empty-delete handling; `tests/api.cjs` covers these boundaries with mocked fetch.

Private security review is recorded separately. No sensitive configuration contents or default passwords belong in public content.

## Java POS

Verified: `POSApp-main/build.xml` imports NetBeans Ant configuration, not Maven. Swing uses `CartService`; browser `PosApiServer` reconstructs cart items and has its own totals method. Both reach `SaleRepository`, not every service. `saveSale` shares one JDBC connection across stock validation/reservation, generated sale ID, line items and commit; SQLExceptions roll back. Refunds validate COMPLETED, create negative refund data, mark original and restore stock in one transaction; there is no verified external payment refund.

`CartItem` composes Product, CartService owns a private list and returns an unmodifiable view, CartTotals wraps totals. BigDecimal/HALF_UP calculations do not establish end-to-end exact persistence: SQLite DECIMAL declarations have numeric affinity rather than fixed decimal semantics ([SQLite type affinity documentation](https://sqlite.org/datatype3.html#affinity_name_examples)). `DatabaseManager` uses local application data, creates tables/indexes, enables per-connection foreign keys and a busy timeout, and initializes WAL. Refund stock lookup by product name deserves stable-ID improvement.

`PasswordUtils` has salted PBKDF2WithHmacSHA256 with legacy plaintext/SHA-256 verification; `UserRepository` upgrades records after successful legacy verification. Temporary seeded accounts and legacy acceptance remain limitations. `PosApiServer` binds a wildcard address, uses X-Session-Token session tokens and `WebSessionManager` stores sessions in memory with an idle timeout. Do not describe it as localhost-only or network hardened. `ModernPosLauncherMain` selects a port, polls health and opens a browser. The Windows MSI batch script compiles directly with javac, builds a fat JAR and invokes jpackage/WiX; it bypasses Ant. GitHub Actions config targets Windows/JDK21. No passing installer build is asserted.

## Clinical Reasoning Assistant

Verified: Clerk authentication within `app/api/analyze-case/route.ts`, invalid-JSON responses, server-side validation and ordered OpenAI -> configured Ollama -> built-in-rule fallback on unavailability/failure. A successful provider returns immediately. `lib/openai.ts` sends a server-side HTTP Responses API request with JSON Schema, store:false, AbortController and finally cleanup; response normalization is not complete runtime schema validation. `lib/caseInput.ts` trims non-string values to empty strings and bounds notes/summary/follow-up; referral specialty is truncated but is excluded from the combined identifier scan. `lib/piiGuard.ts` is regex screening with false negatives/positives, not anonymisation. `lib/clinicalEngine.ts` matches predefined rules; fallback output is not equivalent to model output. `lib/caseStorage.ts` uses user-namespaced localStorage (up to 30 cases), not an encrypted clinical database. No test script or automated test files were found in the inspected tree.

Correct existing summary wording that implies guaranteed anonymisation. Describe an assistive software prototype, intended for synthetic demonstration data, requiring human review; no medical accuracy, medical validation, compliance or individual authorship claims added.

## Evidence classifications and author review

Public facts are classified as verified implementation or retrospective explanation with commit-pinned source references. Improvements are proposed. Git history is identified as commit records, not confirmed personal experience. Learning points and first-person interview reflections stay in private study documents for author confirmation; unverified and unconfirmed personal claims must not render.

## Verification boundary

Source inspection establishes implementation, not production availability, deploy success, comprehensive security or passing application suites. Portfolio build/browser checks and any executed isolated probes are reported separately in ENGINEERING_IMPLEMENTATION_REPORT.md.
