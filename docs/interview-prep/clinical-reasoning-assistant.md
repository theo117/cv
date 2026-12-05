# Clinical Reasoning Assistant: private interview preparation

Local study material, 2026-12-05. Not imported by the application or copied to the static export. Repository Markdown is not access-controlled: keep the repository private if confidentiality is required.

Inspected revision: `f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4`. All explanations concern this source revision, not a verified live deployment. The application repository was accessed read-only. No repository application suite was executed in this task. Do not turn the answer keys into first-person experience claims until you can explain the code and confirm your own contribution.

## Architecture in plain English

An assistive software prototype validates input before trying configured providers in order, with a built-in rule fallback and explicit provider metadata.

### Conditional provider selection

A successful provider returns immediately. An unavailable or failed provider leads to the next branch; the diagram does not imply all providers analyze every request.

- **React / Next.js UI**: The interface submits case notes to the authenticated analysis route.
- **Clerk authentication**: The route checks userId and returns 401 before processing anonymous requests.
- **Validation + screening**: Normalize and bound notes, summary and follow-up; reject possible identifiers before provider selection.
- **OpenAI if configured**: Try server-side Responses API with a structured-output request and timeout. A success returns provider=openai.
- **Ollama if configured**: Reached only when OpenAI is unavailable or fails. Success returns provider=ollama.
- **Built-in rules**: Used only after configured providers are unavailable or fail. It returns a different, rule-based analysis.
- **Analysis response**: Return structured data plus provider and model. Human review is still necessary.

Connections: React / Next.js UI -> Clerk authentication; Clerk authentication -> Validation + screening; Validation + screening -> OpenAI if configured (valid input); OpenAI if configured -> Ollama if configured (absent / failure); Ollama if configured -> Built-in rules (absent / failure); OpenAI if configured -> Analysis response (success); Ollama if configured -> Analysis response (success); Built-in rules -> Analysis response (rule output).

## Main workflows

### Analyze synthetic notes

1. **Check identity and request format**: Clerk userId is required. Malformed JSON returns 400; an anonymous caller receives 401.
2. **Normalize and validate**: Trim text, require notes/summary/follow-up content and bound their lengths. Truncate referral specialty to 80 characters.
3. **Screen for possible identifiers**: Regex rules inspect the combined notes, summary and follow-up. Matches stop the request with 400. Referral specialty is outside this combined scan.
4. **Try configured providers in order**: If OpenAI is configured, call it and return on success. On failure or absence, try configured Ollama; its failure or absence leads to rules.
5. **Return provenance with results**: Every success includes provider and model metadata. Rule output is an alternative, not a claim of equivalent AI or medical quality.
6. **Keep review and storage limits visible**: Any saved cases use user-namespaced browser localStorage. It is not an encrypted clinical-record system and should contain synthetic demonstration data only.

## Source code walkthroughs

Read each excerpt, predict what happens on success and failure, then open its surrounding source. Identify what is outside the excerpt before explaining its guarantees.

### Authenticate before reading the case

[app/api/analyze-case/route.ts, lines 15-35](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/app/api/analyze-case/route.ts#L15-L35)

Problem: An analysis endpoint should not accept anonymous case submissions.

```typescript
export async function POST(req: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  let body: AnalyzeBody;

  try {
    body = (await req.json()) as AnalyzeBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

```

Exact excerpt; surrounding code omitted.

Why it works: The server reads Clerk identity and returns 401 when no userId exists. It separately catches malformed JSON before input validation or provider calls.

Concept: Server-side authentication and request parsing. Limit: Protected page middleware is not a substitute for this API identity check.

### Return on the first successful provider

[app/api/analyze-case/route.ts, lines 51-73](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/app/api/analyze-case/route.ts#L51-L73)

Problem: A provider can be unavailable, misconfigured or fail during a request.

```typescript
  if (isOpenAIEnabled()) {
    try {
      const openAIResult = await analyzeWithOpenAI({
        notes,
        summary,
        followUp,
        referralSpecialty,
        safetyIdentifier: userId,
      });

      return NextResponse.json({
        ok: true,
        analysis: openAIResult.analysis,
        provider: "openai",
        model: openAIResult.model,
      });
    } catch (error) {
      console.error("OpenAI analysis failed, trying configured fallbacks.", error);
    }
  }

  if (isOllamaEnabled()) {
    try {
```

Exact excerpt; surrounding code omitted.

Why it works: OpenAI is attempted only when configured. A successful response returns immediately with provenance. A caught failure continues to the later Ollama branch, then rules.

Concept: Ordered fallback and graceful degradation. Limit: A fallback can produce materially different output. Availability does not prove correctness or clinical safety.

### Bound the external request duration

[lib/openai.ts, lines 63-81](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/openai.ts#L63-L81)

Problem: An external request should not occupy the handler indefinitely.

```typescript
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    Number(process.env.OPENAI_TIMEOUT_MS ?? "90000")
  );

  try {
    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        store: false,
        safety_identifier: input.safetyIdentifier,
        tools: [{ type: "web_search", search_context_size: "low" }],
```

Exact excerpt; surrounding code omitted.

Why it works: AbortController supplies fetch’s cancellation signal. A configurable timeout aborts the request; the function’s finally block clears the timer. The key and model are read on the server.

Concept: Timeouts, cancellation and resource cleanup. Limit: The configured timeout is per OpenAI call, not a complete end-to-end request deadline.

### Request a structured response

[lib/openai.ts, lines 85-99](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/openai.ts#L85-L99)

Problem: The application needs fields it can render rather than unstructured prose.

```typescript
          format: {
            type: "json_schema",
            name: "clinical_reasoning_support",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                clinicalSummary: { type: "string" },
                possibleConsiderations: {
                  type: "array",
                  items: { type: "string" },
                },
                differential: {
                  type: "array",
```

Exact excerpt; surrounding code omitted.

Why it works: The HTTP request declares a strict JSON Schema with typed properties. The response is parsed and normalized before returning analysis to the route.

Concept: Structured external API contracts. Limit: A schema request and normalization do not establish complete application-side runtime validation or medical accuracy.

### Normalize unknown input safely

[lib/caseInput.ts, lines 26-45](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/caseInput.ts#L26-L45)

Problem: Request body values may be missing or have unexpected types.

```typescript
function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeCaseInput(input: {
  notes?: unknown;
  summary?: unknown;
  followUp?: unknown;
  referralSpecialty?: unknown;
}): CaseInput {
  return {
    notes: normalizeText(input.notes),
    summary: normalizeText(input.summary),
    followUp: normalizeText(input.followUp),
    referralSpecialty: normalizeText(input.referralSpecialty).slice(0, 80),
  };
}

export function validateCaseInput(input: {
  notes?: unknown;
```

Exact excerpt; surrounding code omitted.

Why it works: Only strings are trimmed into text; other values become empty. Normalization returns a consistent shape and truncates the referral specialty field. Later validation checks required content and length limits.

Concept: Input normalization and validation boundaries. Limit: The later identifier scan excludes referralSpecialty. It should not be described as scanning every submitted field.

### Detect possible identifiers with patterns

[lib/piiGuard.ts, lines 41-52](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/piiGuard.ts#L41-L52)

Problem: Common identifier patterns should be flagged before analysis.

```typescript
  const matches: PhiMatch[] = [];

  for (const rule of RULES) {
    const hit = text.match(rule.regex);
    if (hit?.[0]) {
      matches.push({ label: rule.label, value: hit[0].slice(0, 80) });
    }
  }

  return matches;
}

```

Exact excerpt; surrounding code omitted.

Why it works: Each configured regex can add a labelled, shortened match. The caller rejects input when any matches are present. Rules include email, phone and ID-like patterns.

Concept: Heuristic screening and defensive input handling. Limit: Regexes can miss identifiers and flag harmless text. They cannot guarantee anonymisation or establish legal compliance.

### Namespace browser case storage

[lib/caseStorage.ts, lines 15-30](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/caseStorage.ts#L15-L30)

Problem: Saved demonstration cases should be grouped by the signed-in user in the browser.

```typescript
function storageKey(userId: string): string {
  return `clinical-reasoning-cases:${userId}`;
}

export function loadSavedCases(userId: string): SavedClinicalCase[] {
  if (typeof window === "undefined") return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    return Array.isArray(parsed) ? (parsed as SavedClinicalCase[]) : [];
  } catch {
    return [];
  }
}

export function saveClinicalCase(userId: string, clinicalCase: SavedClinicalCase) {
```

Exact excerpt; surrounding code omitted.

Why it works: The storage key includes userId. Loading tolerates invalid JSON and requires an array; saving keeps up to 30 cases in this namespace.

Concept: Client persistence and namespacing. Limit: A namespace is not access control or encryption. Same-origin scripts and shared device access remain risks.

### Score matching built-in rules

[lib/clinicalEngine.ts, lines 348-360](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/clinicalEngine.ts#L348-L360)

Problem: The prototype needs a deterministic path when configured providers are unavailable.

```typescript
function scoreRules(text: string): RuleSet[] {
  return RULESETS
    .map((rule) => ({
      rule,
      score: rule.matchers.reduce(
        (count, matcher) => count + (matcher.test(text) ? 1 : 0),
        0
      ),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.rule);
}
```

Exact excerpt; surrounding code omitted.

Why it works: The fallback scores predefined regex matches and sorts rules by score. analyzeClinicalNotes builds an output from these predefined signals.

Concept: Rule-based fallback and deterministic matching. Limit: A matching rule set is narrower than a language model and is not evidence of diagnostic validity.

## Fundamentals to study

- Server-side authentication and request parsing
- Ordered fallback and graceful degradation
- Timeouts, cancellation and resource cleanup
- Structured external API contracts
- Input normalization and validation boundaries
- Heuristic screening and defensive input handling
- Client persistence and namespacing
- Rule-based fallback and deterministic matching

## Technology decisions and alternatives

Retrospective analysis, not evidence that these alternatives were historically evaluated.

### Select providers conditionally

Requirement: Keep the demonstration responsive to provider configuration and failures.

Implementation: Try OpenAI, then configured Ollama, then the built-in rules; return immediately after success. The API can return a result even with no external provider enabled.

Advantage: Provider and model fields let callers distinguish output provenance.

Trade-off: Different providers and rules have different capabilities; silent UI equivalence can mislead.

Alternative: Fail closed for selected use cases or require explicit user approval for changing providers.

### Ask for structured output, then normalize

Requirement: Render a predictable set of editable document fields.

Implementation: Send JSON Schema formatting to the OpenAI Responses endpoint, parse the returned text and normalize it. Typed fields fit the interface’s response contract.

Advantage: The response carries summary, notes and other structured fields.

Trade-off: Normalization can hide malformed or missing output; TypeScript types do not validate external data.

Alternative: Add runtime schema validation and reject or label incomplete responses.

### Store demonstration cases in the browser

Requirement: Retain a small number of cases without adding a server-side case database.

Implementation: Use user-namespaced localStorage and keep up to 30 cases. Persistence works within the same browser profile.

Advantage: Simple local persistence and no additional application database.

Trade-off: No encryption, cross-device history or record-level server authorization is established.

Alternative: Use memory-only drafts or a deliberately secured storage design after privacy requirements and evaluation.

## Twenty interview questions

1. Where is analysis authentication enforced?
2. What is the provider selection order?
3. What does graceful degradation mean in this prototype?
4. Why return provider and model?
5. What happens with malformed request JSON?
6. How are unexpected text field types handled?
7. Which input limits are enforced?
8. Does identifier screening inspect every field?
9. Why can regex screening miss identifying data?
10. Why keep the API key server-side?
11. What does AbortController contribute?
12. What does the JSON Schema request establish?
13. What can JSON.parse and TypeScript not prove?
14. How does the rule engine produce a result?
15. What if OpenAI times out but Ollama succeeds?
16. What does user-scoped localStorage mean?
17. What happens if saved JSON is malformed?
18. Does store:false prove privacy compliance?
19. What automated tests are present?
20. What evaluation is needed before real-world use?

## Answer keys and reasoning

### 1. Where is analysis authentication enforced?

The API route calls Clerk auth and requires userId before parsing the request. Protected page middleware is useful for navigation, but server endpoints need their own enforcement.

### 2. What is the provider selection order?

Try OpenAI when configured; return immediately on success. Otherwise try configured Ollama; on failure/unavailability use the built-in rules. The providers do not all run for every request.

### 3. What does graceful degradation mean in this prototype?

The route can return rule output after provider failure. That supports availability, not equivalent capabilities or accuracy. The caller should preserve and display provider/model provenance.

### 4. Why return provider and model?

They explain how the output was produced and make fallback behavior inspectable. Losing those fields in the interface could obscure a materially different analysis path.

### 5. What happens with malformed request JSON?

The route catches req.json failure and returns 400 before validation or provider calls. This is separate from semantically invalid but correctly formatted JSON.

### 6. How are unexpected text field types handled?

normalizeText keeps strings and trims them; other values become empty strings. Validation then checks required content and character limits. TypeScript request types alone are not runtime validation.

### 7. Which input limits are enforced?

Notes, summary and follow-up have explicit maxima; referral specialty is truncated to 80 characters. Read the constants in caseInput.ts rather than memorizing unsupported limits.

### 8. Does identifier screening inspect every field?

No. It combines notes, summary and follow-up; referralSpecialty is not included. Identify that gap before claiming complete request screening.

### 9. Why can regex screening miss identifying data?

Patterns cover selected formats and keywords, not all ways a person can be identified. Unusual formatting and context can evade them, while harmless values can match. It cannot guarantee anonymisation.

### 10. Why keep the API key server-side?

The adapter reads configuration in server code before making its external request. A browser-delivered key could be copied. Server-side configuration still needs safe deployment and logging practices.

### 11. What does AbortController contribute?

Its signal lets the configured timer cancel the fetch. Finally clears the timer whether the request succeeds or fails. The timeout is per provider call, not a total fallback-chain deadline.

### 12. What does the JSON Schema request establish?

It asks the provider for a known structured shape. The adapter parses and normalizes the returned text. This is not the same as complete runtime schema validation after receiving arbitrary external data.

### 13. What can JSON.parse and TypeScript not prove?

JSON.parse verifies syntax, not semantic field correctness. TypeScript annotations are erased at runtime. Validate the external object explicitly before relying on its fields.

### 14. How does the rule engine produce a result?

It scores matches from predefined regex-based rules and builds an output from those signals. It is deterministic software behavior with narrower coverage, not a verified substitute for model output or clinical evaluation.

### 15. What if OpenAI times out but Ollama succeeds?

The OpenAI adapter rejects, the route catches and continues, then returns Ollama provider/model data. A failure-injection test should assert both the selection and the exact provenance.

### 16. What does user-scoped localStorage mean?

The key contains userId so app lookups separate saved cases by namespace in a browser. It is not encryption or record-level authorization against same-origin scripts or shared device access.

### 17. What happens if saved JSON is malformed?

loadSavedCases catches parsing errors and returns an empty array, and checks that the parsed top-level value is an array. It does not fully validate each case shape.

### 18. Does store:false prove privacy compliance?

No. It is one provider request option in the code. It does not establish every provider retention behavior, local browser protection or legal compliance. Do not make a compliance claim from that flag.

### 19. What automated tests are present?

No test script or automated test files were found in the inspected tree. Propose tests for identity, malformed inputs, screening gaps, provider failures and invalid output rather than inventing passing results.

### 20. What evaluation is needed before real-world use?

Human review and clinically appropriate evaluation, clear intended use, output-quality evaluation and privacy controls are future requirements. This portfolio presents a synthetic-data software prototype, not medically validated advice.

## Code-reading exercises

1. Open [app/api/analyze-case/route.ts](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/app/api/analyze-case/route.ts#L15-L35) around **Authenticate before reading the case**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Server-side authentication and request parsing) without reading this guide. Then name one thing the excerpt does not prove.
2. Open [app/api/analyze-case/route.ts](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/app/api/analyze-case/route.ts#L51-L73) around **Return on the first successful provider**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Ordered fallback and graceful degradation) without reading this guide. Then name one thing the excerpt does not prove.
3. Open [lib/openai.ts](https://github.com/theo117/clinical-reasoning-assistant/blob/f27cd2c2961932423e442ecfb4b2a4b9c70dc1b4/lib/openai.ts#L63-L81) around **Bound the external request duration**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Timeouts, cancellation and resource cleanup) without reading this guide. Then name one thing the excerpt does not prove.

Exercise self-check: use the walkthrough’s explanation to check your trace, and its limitation to check your guarantee. Explain the effect of moving or removing one critical statement before attempting a change in your own disposable copy. Do not edit a running production system.

## Practical debugging scenarios

### A provider fails but the UI looks unchanged

Read provider/model in the response, then the UI mapping. Inject a provider error using synthetic data and verify the fallback branch and visible provenance.

### A note passes screening but still contains an identifier

Read which fields are scanned and which regexes can match. Build a synthetic false-negative test rather than treating no match as proof of anonymisation.

### A response parses but breaks a result panel

Validate semantic shape after JSON.parse and normalization. Supply malformed synthetic provider responses; do not solve the problem with a TypeScript cast.

## Concepts requiring further study

- **Test failure paths and output contracts**: Add provider mocks, validation boundary cases and runtime validation for malformed structured responses.
- **Expose provider differences clearly**: Make fallback provenance clear in the interface and evaluate outputs with an appropriate human review process before considering real-world use.
- **Reduce sensitive persistence and improve screening**: Prefer transient synthetic drafts, include referral specialty in screening and define stronger privacy controls before storing sensitive material.
- **Monitor provider failures safely**: Add privacy-conscious failure metrics and response evaluations without logging case text.

## Learning points for author review

Draft reflections, not confirmed personal experiences and not public website copy. Confirm, edit or reject each before using first person:

- Can you personally explain this takeaway and identify your contribution? Provider provenance is part of explaining a fallback result; successful transport does not establish correctness.
- Which code did you implement, review or change? Confirm the scope before making an authorship claim.
- Describe a real debugging event only if you remember the observation, investigation, change and verification; do not turn source review into an invented story.
