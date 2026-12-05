# TradeFlow SA: private interview preparation

Local study material, 2026-12-05. Not imported by the application or copied to the static export. Repository Markdown is not access-controlled: keep the repository private if confidentiality is required.

Inspected revision: `d2f8bb029d058194bdb681ebaf9d7bd29744a1b9`. All explanations concern this source revision, not a verified live deployment. The application repository was accessed read-only. No repository application suite was executed in this task. Do not turn the answer keys into first-person experience claims until you can explain the code and confirm your own contribution.

## Architecture in plain English

Business-scoped queries, transactional documents and durable submission receipts connect the interface to PostgreSQL.

### The web application request path

Next.js server code talks to PostgreSQL through Drizzle. The separate Spring module is outside this web request path.

- **React interface**: The browser submits forms to Next.js Server Actions. PDF and integration endpoints use API routes.
- **Next.js server**: Server Actions handle document writes; API routes handle HTTP endpoints.
- **Identity & validation**: Resolve a verified user and their business, check billing access and parse input with Zod.
- **Drizzle transactions**: createOnce supplies one transaction for document writes and a durable result receipt.
- **PostgreSQL**: Foreign keys, numeric fields and submission identity constraints persist relational records.
- **Configured integrations**: PayFast billing helpers, WhatsApp Cloud delivery and Resend verification email are implemented as separate configured integrations. They are not invoked on every request, and current provider availability is unverified.
- **Separate Spring API**: The backend module describes a Java API. The inspected web compose file starts Next.js and a migration service, not this module.

Connections: React interface -> Next.js server (submit); Next.js server -> Identity & validation (resolve / parse); Identity & validation -> Drizzle transactions (validated write); Drizzle transactions -> PostgreSQL (SQL); Next.js server -> Configured integrations (specific operations).

### Relational document model

Arrows run from the referenced parent to the child holding its foreign key. Each relationship is one-to-many unless labelled otherwise.

- **businesses**: Tenant anchor. Customer, service, quote and invoice rows reference a business.
- **customers**: Customer ownership is checked in the action as well as referenced by documents.
- **services**: Service prices are read on the server; document line items capture their price.
- **quotes**: Each quote references a customer and business; a sent document can store a frozen snapshot.
- **quote_items**: Each item references one quote and one service. Deleting a quote cascades to its items.
- **invoices**: References a customer and business. quote_id is nullable and unique when set.
- **invoice_items**: References an invoice; a nullable service reference can be cleared while the line description remains.

Connections: businesses -> customers; businesses -> services; businesses -> quotes; businesses -> invoices; customers -> quotes; customers -> invoices; quotes -> quote_items; services -> quote_items; quotes -> invoices (0 or 1 invoice); invoices -> invoice_items; services -> invoice_items (optional reference).

## Main workflows

### Create a quote

1. **Resolve business access**: requirePaidBusiness resolves the authenticated user’s business and checks trial/subscription access. The form never chooses the tenant.
2. **Parse and validate**: Parse line-item JSON, then validate customer ID, quantities, status and notes with quoteSchema.
3. **Enter the submission transaction**: createOnce validates the submission UUID, obtains a tenant/operation/key advisory lock and checks for an existing receipt.
4. **Check ownership and calculate**: Query the customer and every service within the business. Recalculate prices using stored service prices rather than trusting browser totals.
5. **Persist the connected records**: Insert the draft quote and receive its generated ID. Use that ID for line items. A non-draft request freezes a snapshot and then updates status.
6. **Commit, then return**: The quote, items and receipt commit together. Activity logging and cache revalidation follow; redirect to the document. Validation errors redirect to the form.

### Edit a customer

1. **Authenticate and validate**: Validate the customer ID, resolve business access, then parse the form.
2. **Constrain the update**: The update WHERE clause requires both customers.businessId and customers.id to match. A known ID alone is insufficient.
3. **Handle missing data**: An empty RETURNING result becomes a customer-not-found error; safe errors return to the edit form, while a success refreshes the list.

## Source code walkthroughs

Read each excerpt, predict what happens on success and failure, then open its surrounding source. Identify what is outside the excerpt before explaining its guarantees.

### A tenant check belongs in the query

[app/dashboard/customers/actions.ts, lines 107-114](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/app/dashboard/customers/actions.ts#L107-L114)

Problem: An authenticated business must not update another business’s customer.

```typescript
      .where(
        and(eq(customers.businessId, business.id), eq(customers.id, customerId))
      )
      .returning({ id: customers.id, name: customers.name });

    if (!updatedCustomer) {
      throw new Error("Customer not found");
    }
```

Exact excerpt; surrounding code omitted.

Why it works: The AND predicate requires both ownership and identity. RETURNING lets the action detect a missing or out-of-scope row without exposing which case occurred.

Concept: Authorization at the data-access boundary. Limit: This excerpt follows the update payload. It verifies this action, not every query in the application.

### Create the quote and its line items

[app/dashboard/quotes/actions.ts, lines 66-89](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/app/dashboard/quotes/actions.ts#L66-L89)

Problem: The document header and line items must reference the same generated quote ID.

```typescript
      const [createdQuote] = await tx
        .insert(quotes)
        .values({
          businessId: business.id,
          customerId: payload.customerId,
          status: "draft",
          internalNotes: payload.notes || null,
          total: sql`${calculated.total}`
        })
        .returning({ id: quotes.id, customerId: quotes.customerId, status: quotes.status });

      await tx.insert(quoteItems).values(
        calculated.items.map((item) => ({
          quoteId: createdQuote.id,
          serviceId: item.service_id,
          quantity: item.quantity,
          price: sql`${item.price}`,
          subtotal: sql`${item.subtotal}`
        }))
      );

      if (payload.status !== "draft") {
        await freezeQuote(tx, business.id, createdQuote.id);
        await tx.update(quotes).set({ status: payload.status })
```

Exact excerpt; surrounding code omitted.

Why it works: The insert returns the new quote ID. Every calculated item uses it. This callback runs inside createOnce’s database transaction after ownership checks and server-side calculation.

Concept: Foreign keys and transactional writes. Limit: Activity logging occurs after the transaction; it is not atomic with the document write.

### Remember a completed submission

[lib/create-submission.ts, lines 8-20](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/lib/create-submission.ts#L8-L20)

Problem: A retry after a lost response should not create a second quote.

```typescript
export async function createOnce<T>(businessId: string, operation: "customer" | "service" | "quote" | "recurring", key: unknown, create: (tx: Transaction) => Promise<T>) {
  const submissionKey = z.string().uuid("Reload the form before submitting.").parse(key);
  return db.transaction(async (tx) => {
    // Serializes only this tenant/operation/submission. The receipt survives lost responses.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${businessId}:${operation}:${submissionKey}`}, 0))`);
    const [receipt] = await tx.select({ result: createSubmissions.result }).from(createSubmissions).where(and(
      eq(createSubmissions.businessId, businessId), eq(createSubmissions.operation, operation), eq(createSubmissions.submissionKey, submissionKey)
    ));
    if (receipt) return { result: receipt.result as T, created: false };
    const result = await create(tx);
    await tx.insert(createSubmissions).values({ businessId, operation, submissionKey, result });
    return { result, created: true };
  });
```

Exact excerpt; surrounding code omitted.

Why it works: A UUID identifies the submission. A PostgreSQL transaction lock serializes matching tenant/operation/key requests; a stored receipt returns the original result. New records and the receipt commit together.

Concept: Idempotency and concurrency control. Limit: The same key replays the first result even if the caller changes the payload. This is not global exactly-once execution.

### Freeze a document when it leaves draft

[app/dashboard/quotes/actions.ts, lines 87-94](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/app/dashboard/quotes/actions.ts#L87-L94)

Problem: Later profile or service edits should not rewrite an issued document.

```typescript
      if (payload.status !== "draft") {
        await freezeQuote(tx, business.id, createdQuote.id);
        await tx.update(quotes).set({ status: payload.status })
          .where(and(eq(quotes.businessId, business.id), eq(quotes.id, createdQuote.id)));
      }
      return { ...createdQuote, status: payload.status };
    });

```

Exact excerpt; surrounding code omitted.

Why it works: The action freezes document data using the transaction before advancing status. The snapshot implementation lives in lib/document-snapshots.ts.

Concept: Historical document snapshots. Limit: The snapshot captures a particular document state; this is not a complete event-sourcing design.

### Resolve verified user access

[lib/auth.ts, lines 15-34](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/lib/auth.ts#L15-L34)

Problem: Server-side writes need an authenticated user backed by a current database record.

```typescript
export async function requireUser() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login");
  }

  const [storedUser] = await db
    .select({ emailVerifiedAt: users.emailVerifiedAt })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!storedUser) {
    logWarn("Orphaned user session rejected", { userId: user.id });
    redirect(
      "/login?error=Your%20session%20is%20no%20longer%20valid.%20Please%20log%20in%20again."
    );
  }
```

Exact excerpt; surrounding code omitted.

Why it works: The helper reads the session, redirects anonymous callers and rejects sessions whose user no longer exists. The rest of the helper also requires email verification.

Concept: Authentication versus authorization. Limit: Business ownership and billing are separate checks in requireBusiness and requirePaidBusiness.

### Password verification uses bcrypt

[lib/password.ts, lines 1-11](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/lib/password.ts#L1-L11)

Problem: Passwords must be verified against a stored hash.

```typescript
import { compare, hash } from "bcryptjs";

const PASSWORD_SALT_ROUNDS = 12;

export function hashPassword(value: string) {
  return hash(value, PASSWORD_SALT_ROUNDS);
}

export function verifyPassword(value: string, passwordHash: string) {
  return compare(value, passwordHash);
}
```

Exact excerpt; surrounding code omitted.

Why it works: The helper hashes with bcrypt using 12 rounds and compares supplied passwords with stored hashes. auth.ts calls verification inside the credentials flow.

Concept: One-way password hashing. Limit: A password hash does not replace rate limits, session invalidation or authorization checks.

### Production networks are explicit

[compose.prod.yml, lines 15-31](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/compose.prod.yml#L15-L31)

Problem: The web container must join existing proxy and database networks.

```yaml
    networks:
      - proxy
      - backend

  migrate:
    build:
      context: .
      dockerfile: Dockerfile.migrate

    env_file:
      - .env.production

    command:
      - npm
      - run
      - db:migrate

```

Exact excerpt; surrounding code omitted.

Why it works: Compose connects the application to proxy and backend networks. A separate migration service runs db:migrate on the backend network. The remaining file declares both networks external.

Concept: Container deployment boundaries. Limit: The file does not prove a deployment succeeded or that migrations are ordered ahead of all traffic.

## Fundamentals to study

- Authorization at the data-access boundary
- Foreign keys and transactional writes
- Idempotency and concurrency control
- Historical document snapshots
- Authentication versus authorization
- One-way password hashing
- Container deployment boundaries

## Technology decisions and alternatives

Retrospective analysis, not evidence that these alternatives were historically evaluated.

### Scope data by the authenticated business

Requirement: Keep businesses’ documents separate.

Implementation: Resolve the business on the server and include its ID in customer/service/document queries. Ownership is checked where data is read or changed.

Advantage: A copied customer ID alone cannot satisfy the shown ownership predicate.

Trade-off: Each action must consistently apply scoping; a plain foreign key does not prove cross-tenant ownership.

Alternative: Centralized scoped repositories or database row-level security are possible future alternatives.

### Durable receipts inside the write transaction

Requirement: Handle double-clicks and retrying a lost response.

Implementation: Use a transaction-scoped advisory lock and unique tenant/operation/submission receipt. The receipt cannot commit without the application write.

Advantage: Concurrent identical submissions can replay one result.

Trade-off: Clients must preserve the key for retries and create a new key for a new intent. Receipt retention needs a policy.

Alternative: A durable command queue or explicit idempotency HTTP API could serve different requirements.

### Build the web container on the VPS

Requirement: Run the Next.js application on existing Docker infrastructure.

Implementation: A staged Node image and SSH-triggered Compose build target external networks. The runner copies standalone output and runs as a non-root user.

Advantage: One application image can join the existing proxy and database infrastructure.

Trade-off: Mutable latest images and rebuilds on the host make precise rollback less direct; deployment health is unverified.

Alternative: Build an immutable image in CI, promote by digest and rehearse rollback. This is retrospective analysis.

## Twenty interview questions

1. Why must the server resolve the business ID?
2. How is authentication different from authorization here?
3. What does the customer update AND predicate protect?
4. Does a foreign key guarantee tenant isolation?
5. Why validate on the server if the form already validates?
6. Why are prices read from the database?
7. How does the new quote ID reach its items?
8. What belongs inside the quote transaction?
9. What does idempotency mean in this implementation?
10. Why take an advisory transaction lock before checking the receipt?
11. What if a reused submission key carries a different payload?
12. Why must the receipt commit with the quote?
13. What does freezing a quote preserve?
14. What if activity logging fails after commit?
15. What are session versions used for?
16. What does bcrypt verification do?
17. Where is Spring Boot in the web request path?
18. What do external Docker networks imply?
19. What does the financial integration test actually execute?
20. What would make rollback more predictable?

## Answer keys and reasoning

### 1. Why must the server resolve the business ID?

A submitted business ID is controlled by the caller. requirePaidBusiness resolves identity and ownership on the server before a query is scoped. Trace requireUser -> requireBusiness -> requirePaidBusiness in lib/auth.ts.

### 2. How is authentication different from authorization here?

Authentication identifies a user through the session. Authorization checks that user’s business, billing access and ownership of the records being changed. A valid login alone does not authorize any customer ID.

### 3. What does the customer update AND predicate protect?

Both business ID and customer ID must match. A foreign customer ID produces no returned update row. Explain why querying by ID alone would remove the ownership condition.

### 4. Does a foreign key guarantee tenant isolation?

A foreign key guarantees a referenced record exists. It does not necessarily guarantee the referenced customer belongs to the same business. The inspected action checks this relationship explicitly.

### 5. Why validate on the server if the form already validates?

The browser can be bypassed. quoteSchema parses the request before its values enter the write path. Separate JSON parsing errors from schema validation errors.

### 6. Why are prices read from the database?

A client can change hidden totals or prices. The action selects owned services and calculates amounts from stored prices. The browser contributes intended service IDs and quantities, not authoritative prices.

### 7. How does the new quote ID reach its items?

The quote insert uses RETURNING. The callback maps calculated items to quoteItems using createdQuote.id. This is the relationship to identify before explaining foreign keys.

### 8. What belongs inside the quote transaction?

Ownership reads, document insertion, item insertion, optional freezing and the submission receipt run in createOnce’s callback/transaction. Activity logging and revalidation happen after it returns.

### 9. What does idempotency mean in this implementation?

A repeated tenant/operation/submission UUID returns a stored result instead of creating another record. It is about reusing the same intent identifier, not detecting equal form values.

### 10. Why take an advisory transaction lock before checking the receipt?

Two concurrent callers can otherwise both observe no receipt. The lock serializes the matching scope, and the receipt is checked after acquiring it. Explain which keys form that scope.

### 11. What if a reused submission key carries a different payload?

The saved result is replayed; this code does not compare a payload hash. A new intent needs a new key. Discuss payload consistency validation as an alternative, not an existing feature.

### 12. Why must the receipt commit with the quote?

If only the quote committed, a retry could create a duplicate. If only the receipt committed, it could reference an absent quote. One transaction ties the durable result to the durable records.

### 13. What does freezing a quote preserve?

The snapshot captures document data before leaving draft. Later profile/service changes need not rewrite the issued document. This is a snapshot boundary, not automatically a full audit/event history.

### 14. What if activity logging fails after commit?

The quote can exist even though the caller sees a later error. A retry with the same submission key can replay the quote result. Post-commit side effects need their own reliability design.

### 15. What are session versions used for?

auth.ts compares the token’s stored sessionVersion to the current user record. An old version is rejected rather than silently refreshed into a valid session. Read the callback, not just a JWT definition.

### 16. What does bcrypt verification do?

It checks a supplied password against a derived hash; it does not decrypt a stored password. The helper uses a cost of 12. Authentication still needs throttling and account/session controls.

### 17. Where is Spring Boot in the web request path?

The inspected Next.js web code uses Drizzle directly. backend/README.md describes a separate Java API, and the web production compose file does not start it. Do not invent a browser -> Spring -> Drizzle chain.

### 18. What do external Docker networks imply?

The named proxy and backend networks must already exist in the deployment environment. Compose attaches the containers to them. A declaration is not proof that routing, TLS or database reachability is healthy.

### 19. What does the financial integration test actually execute?

It invokes real quote actions and PostgreSQL operations while mocking authentication and Next.js response/cache boundaries. It requires disposable PostgreSQL 17 configuration and may otherwise skip. No passing count was established here.

### 20. What would make rollback more predictable?

An immutable release image/reference, ordered migrations and rehearsed recovery would be clearer than rebuilding mutable latest on the host. This is a proposed improvement inferred from the deploy script, not a historical decision claim.

## Code-reading exercises

1. Open [app/dashboard/customers/actions.ts](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/app/dashboard/customers/actions.ts#L107-L114) around **A tenant check belongs in the query**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Authorization at the data-access boundary) without reading this guide. Then name one thing the excerpt does not prove.
2. Open [app/dashboard/quotes/actions.ts](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/app/dashboard/quotes/actions.ts#L66-L89) around **Create the quote and its line items**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Foreign keys and transactional writes) without reading this guide. Then name one thing the excerpt does not prove.
3. Open [lib/create-submission.ts](https://github.com/theo117/TradeFlow_SA/blob/d2f8bb029d058194bdb681ebaf9d7bd29744a1b9/lib/create-submission.ts#L8-L20) around **Remember a completed submission**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Idempotency and concurrency control) without reading this guide. Then name one thing the excerpt does not prove.

Exercise self-check: use the walkthrough’s explanation to check your trace, and its limitation to check your guarantee. Explain the effect of moving or removing one critical statement before attempting a change in your own disposable copy. Do not edit a running production system.

## Practical debugging scenarios

### The user sees an error but a quote exists

Trace the post-commit activity/cache/redirect path before assuming rollback. Retry with the original submission key in a disposable setup; inspect the receipt and quote relationship.

### A quote total differs from the browser total

Trace stored service prices, quantities and calculateQuoteAmounts; distinguish recalculation from a UI display bug. Use synthetic services and boundary amounts.

### A foreign customer ID is submitted

Read both tenant predicates and compare the result under two synthetic businesses. Verify no write occurred and the returned error reveals no cross-tenant data.

## Concepts requiring further study

- **Document both server modules**: Document which routes use Next.js and what consumes the separate Spring API.
- **Rehearse release recovery**: Use immutable release references, a migration/deployment ordering plan and tested recovery instructions.
- **Extend existing reliability evidence**: Build on current integration tests and structured logging with duplicate-submission concurrency tests, delivery-failure tests, monitored alerts and recovery checks.

## Learning points for author review

Draft reflections, not confirmed personal experiences and not public website copy. Confirm, edit or reject each before using first person:

- Can you personally explain this takeaway and identify your contribution? The durable boundary includes both the business write and the response receipt.
- Which code did you implement, review or change? Confirm the scope before making an authorship claim.
- Describe a real debugging event only if you remember the observation, investigation, change and verification; do not turn source review into an invented story.
