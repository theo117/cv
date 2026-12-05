# ChurchFlow: private interview preparation

Local study material, 2026-12-05. Not imported by the application or copied to the static export. Repository Markdown is not access-controlled: keep the repository private if confidentiality is required.

Inspected revision: `2336faa02a513a1ad8989a97d6d11bae9d83cc6b`. All explanations concern this source revision, not a verified live deployment. The application repository was accessed read-only. No repository application suite was executed in this task. Do not turn the answer keys into first-person experience claims until you can explain the code and confirm your own contribution.

## Architecture in plain English

A Java 21 Spring application separates HTTP endpoints, service logic, DTOs and JPA persistence, with stateless JWT access rules.

### From JavaScript to relational records

Security filters run before the controllers. The configured main database driver is PostgreSQL; the Maven H2 dependency is not evidence of a production H2 database.

- **HTML / CSS / JavaScript**: js/api.js sends JSON requests with a bearer token and handles HTTP response boundaries.
- **Spring Security + JWT**: The filter verifies signed tokens and enabled users, then endpoint rules check authorities.
- **REST controllers**: MemberController maps HTTP methods and delegates typed request records to the service.
- **MemberService**: Constructor-supplied dependencies support business operations and mapping entities to response DTOs.
- **Spring Data JPA**: MemberRepository exposes persistence operations for Member entities.
- **PostgreSQL configuration**: The main datasource uses the PostgreSQL driver. H2 is also present in Maven and security test configuration.

Connections: HTML / CSS / JavaScript -> Spring Security + JWT (HTTP + bearer); Spring Security + JWT -> REST controllers (authorized request); REST controllers -> MemberService (DTO); MemberService -> Spring Data JPA (entity operations); Spring Data JPA -> PostgreSQL configuration (SQL).

## Main workflows

### Create a member

1. **Send the form**: The frontend member form calls saveRecord; js/api.js serializes JSON and sends POST /members with a bearer token.
2. **Authenticate and authorize**: The JWT filter checks the token and current enabled user. POST /api/members permits ADMIN, PASTOR, SECRETARY and TREASURER.
3. **Map the request**: MemberController accepts MemberRequest and calls createMember. This path has no Bean Validation annotations; stronger field validation is an improvement.
4. **Apply member rules**: MemberService copies profile fields, assigns MEMBER and enabled status, and uses the injected PasswordEncoder for account provisioning.
5. **Persist and map back**: MemberRepository saves the entity. The service returns MemberDetailsResponse without a password hash; Spring serializes it to JSON.
6. **Handle response errors**: The shared JavaScript helper times out requests, logs out on authenticated 401 responses and throws on other failures. Missing members currently use generic service exceptions.

## Source code walkthroughs

Read each excerpt, predict what happens on success and failure, then open its surrounding source. Identify what is outside the excerpt before explaining its guarantees.

### Inject dependencies through the constructor

[backend/src/main/java/com/churchmanagement/api/service/MemberService.java, lines 17-27](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/service/MemberService.java#L17-L27)

Problem: A service needs persistence and password encoding without constructing those dependencies itself.

```java
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    public MemberService(
            MemberRepository memberRepository,
            PasswordEncoder passwordEncoder) {

        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
    }

```

Exact excerpt; surrounding code omitted.

Why it works: Spring supplies the repository and encoder. Final fields make those dependencies explicit. A test can construct the service with mocks instead of a real database.

Concept: Constructor dependency injection and separation of responsibilities. Limit: Injecting dependencies supports testability but does not itself establish test coverage.

### Let the controller delegate

[backend/src/main/java/com/churchmanagement/api/controller/MemberController.java, lines 38-46](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/controller/MemberController.java#L38-L46)

Problem: Translate an HTTP request into a service operation.

```java
    @PostMapping
    public MemberDetailsResponse createMember(
            @RequestBody MemberRequest request) {
                System.out.println(">>> CREATE MEMBER HIT");

        return memberService.createMember(request);
    }
    @PutMapping("/{id}")
public MemberDetailsResponse updateMember(
```

Exact excerpt; surrounding code omitted.

Why it works: The controller binds JSON to MemberRequest and delegates to MemberService. Persistence stays outside this controller method.

Concept: Layered architecture and DTO boundaries. Limit: The inspected request/controller lack Bean Validation annotations, and the debug print should be removed in a cleanup.

### Authorize writes by role

[backend/src/main/java/com/churchmanagement/api/config/SecurityConfig.java, lines 96-110](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/config/SecurityConfig.java#L96-L110)

Problem: Authenticated users do not all have the same write permissions.

```java
        .requestMatchers(HttpMethod.POST,
                "/api/members", "/api/events", "/api/donations",
                "/api/volunteers", "/api/communications")
        .hasAnyRole("ADMIN", "PASTOR", "SECRETARY", "TREASURER")

        .requestMatchers(HttpMethod.PUT,
                "/api/members/**", "/api/events/**", "/api/donations/**",
                "/api/volunteers/**", "/api/communications/**")
        .hasAnyRole("ADMIN", "PASTOR", "SECRETARY", "TREASURER")

        .requestMatchers(HttpMethod.DELETE,
                "/api/members/**", "/api/events/**", "/api/donations/**",
                "/api/volunteers/**", "/api/communications/**")
        .hasAnyRole("ADMIN", "PASTOR", "SECRETARY", "TREASURER")

```

Exact excerpt; surrounding code omitted.

Why it works: POST, PUT and DELETE on the listed resources permit ADMIN, PASTOR, SECRETARY and TREASURER. Subsequent rules permit API GET to these roles plus MEMBER; unmatched routes are denied.

Concept: Authentication versus role-based authorization. Limit: These rules are broad across several resource types. Do not infer narrower finance permissions from a role name.

### Reject invalid or disabled identities

[backend/src/main/java/com/churchmanagement/api/security/JwtAuthenticationFilter.java, lines 61-76](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/security/JwtAuthenticationFilter.java#L61-L76)

Problem: A signed token should not grant access when the current account is disabled.

```java
            UserDetails user = userDetailsService.loadUserByUsername(username);

            if (!user.isEnabled() || !jwtService.isTokenValid(jwt, user)) {
                reject(response);
                return;
            }

            if (SecurityContextHolder.getContext().getAuthentication() == null) {
                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                                user,
                                null,
                                user.getAuthorities());

                authToken.setDetails(
                        new WebAuthenticationDetailsSource()
```

Exact excerpt; surrounding code omitted.

Why it works: The filter loads the user, checks enabled status and token validity, then builds a Spring security context from current authorities. Other branches reject malformed or invalid tokens with 401.

Concept: Stateless request authentication. Limit: JWT validity and role authorization are different boundaries. Token storage and account lifecycle still matter.

### Keep donation cents in the response

[backend/src/test/java/com/churchmanagement/api/service/DonationPrecisionTest.java, lines 29-42](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/test/java/com/churchmanagement/api/service/DonationPrecisionTest.java#L29-L42)

Problem: A donation amount should not lose cents when created, listed or edited.

```java
        DonationUpsertRequest request = new DonationUpsertRequest(
            "Donor", "General", new BigDecimal("1234.56"), "Sep 12"
        );
        assertEquals("R1,234.56", service.createDonation(request).amount());
        assertEquals("R1,234.56", service.donations().getFirst().amount());
        assertEquals("R1,234.56", service.updateDonation(1L, request).amount());

        donation.setAmount(new BigDecimal("0.01"));
        assertEquals("R0.01", service.donations().getFirst().amount());
        donation.setAmount(new BigDecimal("1200.00"));
        assertEquals("R1,200", service.donations().getFirst().amount());
    }
}

```

Exact excerpt; surrounding code omitted.

Why it works: JUnit assertions compare formatted outputs for 1234.56, 0.01 and 1200.00. Mockito supplies repository behavior, so this is a service formatting regression test.

Concept: BigDecimal and focused regression testing. Limit: Persistence is mocked. This does not test a database round-trip, and the suite was not executed here.

### Handle empty and unauthorized responses

[js/api.js, lines 54-69](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/js/api.js#L54-L69)

Problem: Not every successful response has JSON, and expired sessions need a clear response.

```javascript
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
      return;
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    if (response.status === 204 || ignoreResponseBody) {
      return null;
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abortFromCaller);
  }
}
```

Exact excerpt; surrounding code omitted.

Why it works: 401 triggers the supplied logout callback. Non-success status throws. A 204 or deliberately ignored response body returns null instead of attempting JSON parsing.

Concept: HTTP response contracts. Limit: The helper handles transport boundaries; it cannot replace server-side authorization or field validation.

## Fundamentals to study

- Constructor dependency injection and separation of responsibilities
- Layered architecture and DTO boundaries
- Authentication versus role-based authorization
- Stateless request authentication
- BigDecimal and focused regression testing
- HTTP response contracts

## Technology decisions and alternatives

Retrospective analysis, not evidence that these alternatives were historically evaluated.

### Keep entity and response shapes separate

Requirement: Persist account details while returning a safe member profile.

Implementation: Use MemberRequest and MemberDetailsResponse records around MemberService. The response lists profile/role/enabled fields rather than returning the entity wholesale.

Advantage: Password hashes are absent from the shown response DTO.

Trade-off: Manual mapping must stay consistent as fields evolve. Request records currently do not constrain field content.

Alternative: Mapping libraries and Bean Validation could reduce mapping drift and improve validation.

### Stateless bearer authentication

Requirement: Authorize frontend API calls without server HTTP sessions.

Implementation: Verify JWT signature/expiry and load current account authorities per request. The security filter populates the context before controller execution.

Advantage: Enabled status and current authorities are checked against the account.

Trade-off: Browser token handling, expiry and provisioning remain security responsibilities.

Alternative: Server sessions or a managed identity provider are alternatives for different account requirements.

### Schema migration needs a single policy

Requirement: Evolve a relational schema predictably.

Implementation: Flyway dependencies and a V2 authentication migration coexist with Hibernate ddl-auto=update. The migration records an explicit authentication schema change.

Advantage: There is a source-controlled migration to inspect.

Trade-off: Automatic schema update still weakens a claim of fully controlled database evolution.

Alternative: Adopt an explicit baseline and migrations with ddl-auto=validate after testing upgrade paths.

## Twenty interview questions

1. What does constructor injection buy MemberService?
2. What does the member controller own?
3. What does the service own?
4. What is the repository responsible for?
5. Why use DTOs rather than return Member?
6. Does a Java record validate its fields automatically?
7. Trace a member POST from the browser.
8. Which roles may create a member?
9. What happens to an invalid bearer token?
10. Why load the account after reading a JWT?
11. What does stateless authentication mean here?
12. What checks does JwtService perform?
13. Why BigDecimal for money?
14. What does DonationPrecisionTest prove?
15. How does a mocked repository differ from an integration database?
16. Is production configured for H2?
17. Are schema changes entirely controlled by Flyway?
18. Why handle HTTP 204 before parsing JSON?
19. What is weak about current provisioning and errors?
20. Which checks would you add next?

## Answer keys and reasoning

### 1. What does constructor injection buy MemberService?

The constructor exposes MemberRepository and PasswordEncoder as required dependencies. A test can pass mock implementations without asking the service to construct persistence or hashing objects.

### 2. What does the member controller own?

HTTP method/path binding, request DTO reception and delegation. It does not implement the entity save operation itself. Identify the createMember delegation before describing the layers.

### 3. What does the service own?

The service creates/updates Member state, applies role/provisioning behavior, calls the repository and maps the result. It is the place to inspect business behavior, not a synonym for an HTTP endpoint.

### 4. What is the repository responsible for?

MemberRepository extends Spring Data persistence contracts for Member. Explain how persistence operations differ from request parsing and response formatting.

### 5. Why use DTOs rather than return Member?

MemberDetailsResponse explicitly selects public response fields and leaves out passwordHash. DTOs separate transport shape from the persistence entity, at the cost of mapping maintenance.

### 6. Does a Java record validate its fields automatically?

No. MemberRequest is a typed record but has no shown Bean Validation constraints. The controller also lacks @Valid. Type shape and content validation are separate concerns.

### 7. Trace a member POST from the browser.

saveRecord serializes JSON and apiRequest supplies a bearer header. The JWT filter authenticates, SecurityConfig authorizes, MemberController delegates, MemberService saves and maps, then Spring returns JSON.

### 8. Which roles may create a member?

The inspected POST rule permits ADMIN, PASTOR, SECRETARY and TREASURER. MEMBER appears in API GET access, not these write rules. Do not infer finer-grained permissions from the role names.

### 9. What happens to an invalid bearer token?

The filter rejects malformed, invalid or expired tokens, clears the security context and sends 401. A missing header proceeds down the chain, where protected routes still require authorization.

### 10. Why load the account after reading a JWT?

The filter verifies enabled status and loads current authorities. Token signature validity alone does not establish that the current account is still enabled.

### 11. What does stateless authentication mean here?

The security chain sets SessionCreationPolicy.STATELESS and reconstructs identity from the token per request. This does not mean there is no database access or that token theft is harmless.

### 12. What checks does JwtService perform?

It uses a configured HMAC key, verifies signatures and checks subject/expiry. Its constructor rejects weak/placeholder configuration. No secret value should be quoted during an interview or demo.

### 13. Why BigDecimal for money?

Decimal values such as cents need explicit decimal arithmetic and rounding behavior. Constructing from a decimal string avoids starting from a binary floating-point approximation. Then test formatting and persistence separately.

### 14. What does DonationPrecisionTest prove?

Mockito returns controlled repository values; JUnit compares formatted create/list/update responses. It guards service response formatting for cents and whole amounts, not a real database round-trip.

### 15. How does a mocked repository differ from an integration database?

Mocks isolate service behavior and are fast but cannot reveal driver, SQL, mapping or transaction defects. A PostgreSQL-backed test would verify those additional boundaries.

### 16. Is production configured for H2?

The main resource configuration selects the PostgreSQL driver. H2 is a Maven dependency and appears in security test configuration. Neither dependency availability nor configuration proves the current live database state.

### 17. Are schema changes entirely controlled by Flyway?

The repository has Flyway dependencies and a V2 auth migration, but also Hibernate ddl-auto=update. Explain the coexistence honestly; propose a tested baseline/migration policy rather than claiming it exists.

### 18. Why handle HTTP 204 before parsing JSON?

A 204 response intentionally has no body. Calling response.json would create a parsing error after a successful delete. js/api.js returns null for this boundary.

### 19. What is weak about current provisioning and errors?

Member creation uses a fixed temporary password, and missing entities throw generic RuntimeException. Improve with expiring activation, explicit field validation and centralized status/error mapping; never disclose the credential.

### 20. Which checks would you add next?

PostgreSQL member/donation tests, request validation failures, role-matrix coverage and account activation tests. Prioritize risky boundaries rather than a raw test count; existing suites were inspected but not run here.

## Code-reading exercises

1. Open [backend/src/main/java/com/churchmanagement/api/service/MemberService.java](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/service/MemberService.java#L17-L27) around **Inject dependencies through the constructor**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Constructor dependency injection and separation of responsibilities) without reading this guide. Then name one thing the excerpt does not prove.
2. Open [backend/src/main/java/com/churchmanagement/api/controller/MemberController.java](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/controller/MemberController.java#L38-L46) around **Let the controller delegate**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Layered architecture and DTO boundaries) without reading this guide. Then name one thing the excerpt does not prove.
3. Open [backend/src/main/java/com/churchmanagement/api/config/SecurityConfig.java](https://github.com/theo117/church-management-system/blob/2336faa02a513a1ad8989a97d6d11bae9d83cc6b/backend/src/main/java/com/churchmanagement/api/config/SecurityConfig.java#L96-L110) around **Authorize writes by role**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Authentication versus role-based authorization) without reading this guide. Then name one thing the excerpt does not prove.

Exercise self-check: use the walkthrough’s explanation to check your trace, and its limitation to check your guarantee. Explain the effect of moving or removing one critical statement before attempting a change in your own disposable copy. Do not edit a running production system.

## Practical debugging scenarios

### Deleting a record raises a JSON parsing error

Trace HTTP 204 and the ignoreResponseBody branch, then compare the frontend helper version and mocked response. Do not change a successful delete into an artificial JSON dependency.

### A staff role gets 403 on a member write

Read the exact HTTP method/path against SecurityConfig, then current user authorities. Separate 401 token failure from 403 authorization failure.

### A donation loses cents when editing

Follow BigDecimal -> DonationResponse formatting -> form conversion. Use the service regression first, then add a database round-trip and frontend test to isolate the boundary.

## Concepts requiring further study

- **Validate requests and centralize errors**: Add field constraints and exception mapping so invalid requests and missing members return predictable status codes.
- **Improve account activation**: Replace fixed temporary provisioning with unique, expiring activation and explicit password setup.
- **Exercise a PostgreSQL upgrade path**: Add database-backed member and donation integration tests and reconcile Flyway with automatic Hibernate schema updates.

## Learning points for author review

Draft reflections, not confirmed personal experiences and not public website copy. Confirm, edit or reject each before using first person:

- Can you personally explain this takeaway and identify your contribution? Test the actual boundary being protected: this test guards response formatting, not database arithmetic.
- Which code did you implement, review or change? Confirm the scope before making an authorship claim.
- Describe a real debugging event only if you remember the observation, investigation, change and verification; do not turn source review into an invented story.
