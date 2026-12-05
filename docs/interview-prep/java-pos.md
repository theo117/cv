# Java Desktop POS: private interview preparation

Local study material, 2026-12-05. Not imported by the application or copied to the static export. Repository Markdown is not access-controlled: keep the repository private if confidentiality is required.

Inspected revision: `8131eb05ab1a31e22cfeea1716ebaa9544205374`. All explanations concern this source revision, not a verified live deployment. The application repository was accessed read-only. No repository application suite was executed in this task. Do not turn the answer keys into first-person experience claims until you can explain the code and confirm your own contribution.

## Architecture in plain English

Two interfaces reach local SQLite repositories. Checkout and refund operations keep sales, line items and stock changes within one JDBC transaction.

### Two entry paths, shared persistence

Swing uses CartService. The browser server has its own cart reconstruction and totals logic; only verified shared persistence is shown.

- **Java Swing UI**: JavaPOS delegates cart operations to CartService and checkout persistence to SaleRepository.
- **CartService**: Owns the Swing cart and uses composed CartItem / Product objects and BigDecimal totals.
- **Browser interface**: The optional modern-ui sends requests to the embedded Java HTTP server.
- **Java HTTP server**: PosApiServer handles routes, rebuilds cart items and calculates totals independently of CartService.
- **Repository classes**: SaleRepository coordinates sales and inventory through one JDBC connection.
- **JDBC / DatabaseManager**: Connection configuration enables foreign keys and busy timeout; initialization creates schema and WAL mode.
- **Local SQLite file**: Stored under the OS application data directory, suitable for a locally installed application.

Connections: Java Swing UI -> CartService; CartService -> Repository classes; Browser interface -> Java HTTP server (HTTP); Java HTTP server -> Repository classes; Repository classes -> JDBC / DatabaseManager; JDBC / DatabaseManager -> Local SQLite file.

## Main workflows

### Checkout from the Swing application

1. **Build and total the cart**: CartService owns CartItems; each item combines a Product with quantity. calculateTotals sums line values and rounds subtotal, tax and total with MoneyUtils.
2. **Open one JDBC connection**: saveSale opens the connection using try-with-resources and disables auto-commit.
3. **Validate and reserve stock**: The repository looks up current products, rejects missing/insufficient stock, updates quantities and records inventory movements using that connection.
4. **Write sale and line items**: insertSale uses a PreparedStatement and RETURN_GENERATED_KEYS. The generated sale ID is used when batching item inserts.
5. **Commit or roll back**: Commit follows all writes. SQLException triggers rollback and is rethrown. Auto-commit is restored in finally and the connection closes.

### Refund a completed sale

1. **Retrieve and check the original**: Load the sale in the transaction. Reject a missing record or a status other than COMPLETED.
2. **Record a local reversal**: Create a REFUND sale with negative totals and a link to the original sale; insert negative refund line quantities and values.
3. **Restore the inventory**: Mark the original REFUNDED, look up products and add quantities back. Inventory movements use the same connection.
4. **Commit the reversal**: Commit only after the related writes succeed; SQLExceptions roll back. This records a local accounting reversal, not an external payment-provider refund.

## Source code walkthroughs

Read each excerpt, predict what happens on success and failure, then open its surrounding source. Identify what is outside the excerpt before explaining its guarantees.

### Commit the sale and its stock together

[POSApp-main/src/SaleRepository.java, lines 30-51](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L30-L51)

Problem: A failed checkout must not leave stock reduced without a recorded sale.

```java
        try (Connection connection = databaseManager.getConnection())
        {
            connection.setAutoCommit(false);
            try
            {
                validateAndReserveStock(connection, cartItems);
                int saleId = insertSale(connection, totals, paymentMethod, cashAmount, changeAmount, "COMPLETED", null);
                insertSaleItems(connection, saleId, cartItems);
                connection.commit();
            }
            catch (SQLException ex)
            {
                connection.rollback();
                throw ex;
            }
            finally
            {
                connection.setAutoCommit(true);
            }
        }
    }

```

Exact excerpt; surrounding code omitted.

Why it works: Disabling auto-commit groups stock updates, generated sale creation and line-item insertion. The same connection reaches each helper. A SQL exception rolls the transaction back before it escapes.

Concept: Atomic JDBC transactions and resource cleanup. Limit: Rollback here catches SQLException. It is not evidence that every runtime failure or concurrent checkout scenario has been tested.

### Validate before recording a refund

[POSApp-main/src/SaleRepository.java, lines 59-86](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L59-L86)

Problem: A refund must reference an existing completed sale and reverse connected records.

```java
                SaleRecord originalSale = findSaleById(connection, saleId);
                if (originalSale == null)
                {
                    throw new SQLException("Sale not found.");
                }
                if (!"COMPLETED".equals(originalSale.getStatus()))
                {
                    throw new SQLException("Only completed sales can be refunded.");
                }

                List<SaleItemRecord> originalItems = findSaleItems(connection, saleId);
                int refundSaleId = insertSale(
                    connection,
                    new CartTotals(originalSale.getSubtotal().negate(), originalSale.getTax().negate(), originalSale.getTotal().negate()),
                    originalSale.getPaymentMethod(),
                    originalSale.getCashAmount() == null ? BigDecimal.ZERO : originalSale.getCashAmount().negate(),
                    originalSale.getChangeAmount() == null ? BigDecimal.ZERO : originalSale.getChangeAmount().negate(),
                    "REFUND",
                    originalSale.getId()
                );
                insertRefundSaleItems(connection, refundSaleId, originalItems);
                markSaleAsRefunded(connection, saleId);
                restoreStock(connection, originalItems);
                connection.commit();
            }
            catch (SQLException ex)
            {
                connection.rollback();
```

Exact excerpt; surrounding code omitted.

Why it works: The original sale is checked before negative refund totals/items are inserted. The original is then marked refunded and stock restored before commit. The surrounding catch rolls back SQL exceptions.

Concept: Business invariants and compensating records. Limit: No external payment API is called. Stock restoration looks up products by name, which deserves a stable-ID improvement.

### Bind values to a prepared statement

[POSApp-main/src/SaleRepository.java, lines 287-305](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L287-L305)

Problem: Product names and monetary values must be supplied as data, not concatenated into SQL instructions.

```java
                "INSERT INTO sale_items(sale_id, product_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?)"
            )
        )
        {
            for (CartItem item : cartItems)
            {
                statement.setInt(1, saleId);
                statement.setString(2, item.getProduct().getName());
                statement.setBigDecimal(3, item.getProduct().getUnitPrice());
                statement.setInt(4, item.getQuantity());
                statement.setBigDecimal(5, item.getLineTotal());
                statement.addBatch();
            }

            statement.executeBatch();
        }
    }

    private void insertRefundSaleItems(Connection connection, int refundSaleId, List<SaleItemRecord> originalItems) throws SQLException
```

Exact excerpt; surrounding code omitted.

Why it works: The SQL uses placeholders; typed setter calls bind each item’s values and the sale ID. addBatch queues rows and executeBatch writes them within the surrounding connection.

Concept: Parameterized SQL and batching. Limit: Prepared statements protect this value-binding boundary; they do not authorize the caller or validate every business rule.

### Compose a cart from products

[POSApp-main/src/CartItem.java, lines 5-27](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/CartItem.java#L5-L27)

Problem: Keep a product and its cart quantity together without mixing them into UI controls.

```java
    private final Product product;
    private int quantity;

    public CartItem(Product product)
    {
        this.product = product;
        this.quantity = 1;
    }

    public Product getProduct()
    {
        return product;
    }

    public int getQuantity()
    {
        return quantity;
    }

    public void incrementQuantity()
    {
        quantity++;
    }
```

Exact excerpt; surrounding code omitted.

Why it works: CartItem holds a Product and privately owns quantity, exposing methods for reading and incrementing it. CartService owns a list of these objects and CartTotals carries the resulting amounts.

Concept: Encapsulation and object composition. Limit: The shown design demonstrates composition. It does not establish a meaningful inheritance hierarchy.

### Calculate decimal totals in Java

[POSApp-main/src/CartService.java, lines 63-78](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/CartService.java#L63-L78)

Problem: Subtotal, tax and total should follow one rounding rule.

```java
    public CartTotals calculateTotals()
    {
        BigDecimal subtotal = BigDecimal.ZERO;

        for (CartItem item : items)
        {
            subtotal = subtotal.add(item.getLineTotal());
        }

        subtotal = MoneyUtils.scale(subtotal);
        BigDecimal tax = MoneyUtils.scale(subtotal.multiply(taxRatePercent).divide(BigDecimal.valueOf(100)));
        BigDecimal total = MoneyUtils.scale(subtotal.add(tax));
        return new CartTotals(subtotal, tax, total);
    }
}

```

Exact excerpt; surrounding code omitted.

Why it works: The service sums BigDecimal line totals, applies a constructor-supplied tax rate and uses MoneyUtils.scale, which rounds to two decimal places with HALF_UP.

Concept: Decimal arithmetic and a shared rounding policy. Limit: SQLite DECIMAL columns do not guarantee fixed-decimal storage. Exact calculations in Java are only one part of the money pipeline.

### Configure every SQLite connection

[POSApp-main/src/DatabaseManager.java, lines 107-115](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/DatabaseManager.java#L107-L115)

Problem: Foreign-key enforcement and lock waiting need to be enabled for each JDBC connection.

```java
    private void configureConnection(Connection connection) throws SQLException
    {
        try (Statement statement = connection.createStatement())
        {
            statement.execute("PRAGMA foreign_keys = ON");
            statement.execute("PRAGMA busy_timeout = 5000");
        }
    }

```

Exact excerpt; surrounding code omitted.

Why it works: DatabaseManager calls this helper from getConnection. Initialization separately creates tables/indexes and sets WAL and synchronous NORMAL.

Concept: Embedded database configuration. Limit: WAL improves local read/write behavior but does not turn SQLite into a multi-server database. Recovery and contention still need testing.

### Salt each password hash

[POSApp-main/src/PasswordUtils.java, lines 28-39](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/PasswordUtils.java#L28-L39)

Problem: Identical passwords should not produce identical stored records.

```java
        byte[] salt = new byte[SALT_LENGTH];
        new SecureRandom().nextBytes(salt);
        byte[] hash = pbkdf2(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);
        return PBKDF2_PREFIX
            + ITERATIONS
            + "$"
            + Base64.getEncoder().encodeToString(salt)
            + "$"
            + Base64.getEncoder().encodeToString(hash);
    }

    public static boolean verifyPassword(String password, String storedPassword)
```

Exact excerpt; surrounding code omitted.

Why it works: A SecureRandom salt and PBKDF2-derived hash are encoded with the iteration count. The file uses PBKDF2WithHmacSHA256 and a timing-safe byte comparison for current records.

Concept: Salted password derivation. Limit: Legacy plaintext/SHA-256 verification remains for migration. Temporary seeded accounts also need stronger provisioning.

### Upgrade a legacy record after authentication

[POSApp-main/src/UserRepository.java, lines 47-56](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/UserRepository.java#L47-L56)

Problem: Old password formats need a migration path without retaining them indefinitely.

```java
                    if (!PasswordUtils.verifyPassword(password, storedPassword))
                    {
                        return null;
                    }

                    if (PasswordUtils.isLegacyHash(storedPassword))
                    {
                        upgradePasswordHash(resultSet.getInt("id"), PasswordUtils.hashPassword(password));
                    }

```

Exact excerpt; surrounding code omitted.

Why it works: The repository verifies the supplied password first. If the stored format is legacy, it derives a current hash and updates the record only after successful verification.

Concept: Incremental password migration. Limit: Compatibility still permits weaker formats until accounts migrate. A deadline and removal plan are proposed improvements.

### Start the optional HTTP interface

[POSApp-main/src/PosApiServer.java, lines 66-73](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/PosApiServer.java#L66-L73)

Problem: A browser interface needs routes, static assets and a running server.

```java
    public void start() throws IOException
    {
        server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api", new ApiHandler());
        server.createContext("/", new StaticHandler());
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
    }
```

Exact excerpt; surrounding code omitted.

Why it works: The embedded server registers API/static handlers and starts its executor. ModernPosLauncherMain selects a port, polls /api/health and opens the browser.

Concept: Embedded HTTP servers and lifecycle management. Limit: new InetSocketAddress(port) binds a wildcard address. Local browser use does not imply loopback-only network exposure.

### Give web sessions an idle timeout

[POSApp-main/src/WebSessionManager.java, lines 26-41](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/WebSessionManager.java#L26-L41)

Problem: A browser session should not remain active indefinitely without use.

```java
        SessionRecord record = sessions.get(token);
        if (record == null)
        {
            return null;
        }

        if (Duration.between(record.lastActivityAt, Instant.now()).compareTo(SESSION_TIMEOUT) > 0)
        {
            sessions.remove(token);
            return null;
        }

        record.lastActivityAt = Instant.now();
        return record.user;
    }

```

Exact excerpt; surrounding code omitted.

Why it works: Sessions live in an in-memory concurrent map. Lookup removes an expired record; successful lookup refreshes last activity. The configured timeout is 30 minutes.

Concept: Session lifecycle and idle expiration. Limit: Sessions disappear on process restart. This is not distributed session storage, and timeout alone is not complete network security.

### Build a fat JAR before packaging

[POSApp-main/build-installer-msi.bat, lines 123-131](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/build-installer-msi.bat#L123-L131)

Problem: Windows users need a packaged application rather than a collection of source files.

```batch
echo [4/4] Building fat JAR...
jar --create --file "%DIST_DIR%\%MAIN_JAR%" --manifest "%BUILD_DIR%\installer-manifest.mf" -C "%CLASSES_DIR%" .
if errorlevel 1 (
  echo [ERROR] Failed to create application JAR.
  pause
  exit /b 1
)

echo Creating MSI installer...
```

Exact excerpt; surrounding code omitted.

Why it works: Earlier commands compile with javac and include UI/SQLite assets. This stage creates the application JAR; jpackage then uses it to produce an MSI with WiX tooling.

Concept: Desktop distribution and build pipelines. Limit: This batch script bypasses Ant even though the NetBeans project uses Ant. Its presence does not establish a passing installer build.

## Fundamentals to study

- Atomic JDBC transactions and resource cleanup
- Business invariants and compensating records
- Parameterized SQL and batching
- Encapsulation and object composition
- Decimal arithmetic and a shared rounding policy
- Embedded database configuration
- Salted password derivation
- Incremental password migration
- Embedded HTTP servers and lifecycle management
- Session lifecycle and idle expiration
- Desktop distribution and build pipelines

## Technology decisions and alternatives

Retrospective analysis, not evidence that these alternatives were historically evaluated.

### Use an embedded database for a local application

Requirement: Keep the installed POS usable without a database server or internet access.

Implementation: Store SQLite under local application data and obtain configured JDBC connections. The executable can initialize and use its own file-based database.

Advantage: Simple local deployment and offline persistence.

Trade-off: Concurrent writes and larger multi-terminal deployments need a deliberate design; local files require backup and recovery.

Alternative: A server database such as PostgreSQL could centralize multi-terminal records with a service API.

### Share repositories, keep UI paths explicit

Requirement: Support both Swing and an optional browser interface.

Implementation: Both paths call repository classes, while browser totals are implemented in PosApiServer and Swing uses CartService. The data write transaction stays in SaleRepository.

Advantage: One transaction implementation serves both entry paths.

Trade-off: Duplicated cart/tax logic can drift between interfaces.

Alternative: Extract a shared checkout service and verify both interfaces against the same behavior.

### Retain legacy passwords during migration

Requirement: Allow existing local accounts to authenticate while strengthening stored records.

Implementation: Verify legacy records and rewrite them using salted PBKDF2 after a successful login. Migration can occur when the user supplies their password.

Advantage: Accounts can move incrementally to the current hash format.

Trade-off: Plaintext/SHA-256 compatibility remains a risk until removed; default account setup needs improvement.

Alternative: Force password resets or implement a time-bounded migration with unique first-run setup.

### Two build entry points serve different workflows

Requirement: Support NetBeans development and Windows installer creation.

Implementation: The project imports Ant build-impl.xml; the MSI batch script directly invokes javac, jar and jpackage. The Windows CI job runs the packaging script on JDK21.

Advantage: The script packages UI assets, SQLite classes and a Windows installer.

Trade-off: Multiple build paths and tracked generated artifacts complicate reproducibility. No Windows build was run here.

Alternative: Consolidate build inputs and make CI produce versioned, reproducible artifacts.

## Twenty interview questions

1. How do the Swing and browser entry paths differ?
2. Which OOP concepts are concrete here?
3. Why return an unmodifiable list from CartService?
4. How is tax calculated?
5. Does BigDecimal guarantee exact stored money?
6. Why disable JDBC auto-commit for checkout?
7. How is the generated sale ID used?
8. What happens when SQL fails during checkout?
9. Where is stock checked and reserved?
10. What does PreparedStatement protect?
11. How does the refund preserve history?
12. What is a refund limitation worth testing?
13. Why is SQLite a reasonable local choice?
14. What do foreign_keys, busy_timeout and WAL do here?
15. How does the current password format work?
16. How are legacy password records upgraded?
17. Is the browser server localhost-only?
18. How do browser sessions work?
19. Does this project use Maven?
20. What should transaction tests simulate?

## Answer keys and reasoning

### 1. How do the Swing and browser entry paths differ?

Swing uses CartService. The browser goes through PosApiServer, which reconstructs cart items and has its own totals logic. Both call repositories; do not claim every service is shared.

### 2. Which OOP concepts are concrete here?

CartItem composes Product with quantity; CartService encapsulates a private list; CartTotals carries amounts. Constructor dependencies make repository relationships explicit. These demonstrate composition and encapsulation without forcing an inheritance story.

### 3. Why return an unmodifiable list from CartService?

It prevents callers from structurally adding/removing items through the returned view. It is a view, not a deep immutable snapshot: CartItem objects can still change through their methods.

### 4. How is tax calculated?

Sum line totals with BigDecimal, scale the subtotal, multiply by the constructor-supplied percentage, divide by 100, scale tax and then total. MoneyUtils uses two decimal places and HALF_UP. Explain where rounding occurs.

### 5. Does BigDecimal guarantee exact stored money?

No. The database declares SQLite DECIMAL columns, which do not enforce a fixed decimal storage representation. Test JDBC storage/aggregation or consider integer minor units; do not infer end-to-end precision from the Java type.

### 6. Why disable JDBC auto-commit for checkout?

Stock changes, inventory movement, sale header and sale items need one commit boundary. With per-statement commits, a later failure could leave earlier stock changes persisted.

### 7. How is the generated sale ID used?

insertSale requests RETURN_GENERATED_KEYS and returns the new integer ID. insertSaleItems binds that ID to every line. If no generated key is returned, insertSale throws SQLException.

### 8. What happens when SQL fails during checkout?

The catch calls rollback and rethrows. Finally restores auto-commit, and try-with-resources closes the connection. Read the catch type: this is specifically the SQL exception path, not evidence for all possible failures.

### 9. Where is stock checked and reserved?

validateAndReserveStock reads current products, checks available quantities, then updates stock and records movements on the supplied transaction connection. Concurrency and busy handling still need real SQLite tests.

### 10. What does PreparedStatement protect?

It binds parameter values separately from the SQL structure. A product name becomes data rather than SQL syntax. It does not authorize the caller or guarantee valid quantities.

### 11. How does the refund preserve history?

It records a linked negative refund sale/items, marks the original refunded and restores stock in one transaction. It does not delete the original sale and does not perform an external payment-provider refund.

### 12. What is a refund limitation worth testing?

Stock restoration looks up products by name. Rename/deletion and concurrent refund attempts deserve tests and stable references. A source-level COMPLETED check alone does not prove every race is prevented.

### 13. Why is SQLite a reasonable local choice?

The app can initialize a local file under application data without a server dependency. A larger multi-terminal setup may need a service and server database; requirements should drive that choice.

### 14. What do foreign_keys, busy_timeout and WAL do here?

The connection helper enables foreign-key enforcement and a bounded wait for contention; initialization requests WAL journaling. These are specific mechanisms, not proof of unlimited concurrency or a backup strategy.

### 15. How does the current password format work?

SecureRandom creates a per-record salt, PBKDF2WithHmacSHA256 derives a hash, and the stored record includes iteration count/salt/hash. Verification derives again and compares bytes. No default credentials should be repeated.

### 16. How are legacy password records upgraded?

UserRepository first verifies the supplied password. A legacy record is then rewritten with a current derived hash. Compatibility remains until accounts migrate; plan a deadline or forced reset.

### 17. Is the browser server localhost-only?

No. new InetSocketAddress(port) binds a wildcard address, even though the launcher opens a localhost URL. Review binding, firewall and TLS for network operation.

### 18. How do browser sessions work?

The browser sends X-Session-Token. WebSessionManager stores records in memory and expires sessions after 30 idle minutes; lookup refreshes activity. Restart, token theft and role changes need separate lifecycle thinking.

### 19. Does this project use Maven?

No. build.xml imports NetBeans Ant configuration. The Windows MSI script independently compiles with javac, bundles a JAR and calls jpackage/WiX, bypassing Ant. Distinguish project build configuration from installer tooling.

### 20. What should transaction tests simulate?

Insufficient stock, item-insert failure after stock update, missing generated IDs, product changes during refund and duplicate/refund races. Verify all relevant rows after rollback, not merely that an exception was thrown.

## Code-reading exercises

1. Open [POSApp-main/src/SaleRepository.java](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L30-L51) around **Commit the sale and its stock together**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Atomic JDBC transactions and resource cleanup) without reading this guide. Then name one thing the excerpt does not prove.
2. Open [POSApp-main/src/SaleRepository.java](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L59-L86) around **Validate before recording a refund**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Business invariants and compensating records) without reading this guide. Then name one thing the excerpt does not prove.
3. Open [POSApp-main/src/SaleRepository.java](https://github.com/theo117/POS-App-v1/blob/8131eb05ab1a31e22cfeea1716ebaa9544205374/POSApp-main/src/SaleRepository.java#L287-L305) around **Bind values to a prepared statement**. Mark input, dependencies, side effects and return/error paths. Explain the concept (Parameterized SQL and batching) without reading this guide. Then name one thing the excerpt does not prove.

Exercise self-check: use the walkthrough’s explanation to check your trace, and its limitation to check your guarantee. Explain the effect of moving or removing one critical statement before attempting a change in your own disposable copy. Do not edit a running production system.

## Practical debugging scenarios

### Stock drops after an unsuccessful checkout

Find the first failing statement and verify every helper used the same Connection. Inspect all stock/sale/item/movement rows after failure on a temporary database.

### A refund fails after a product rename

Trace restoreStock and its name-based lookup. Confirm the rollback leaves the original sale and inventory unchanged, then design a stable product-ID reference.

### The browser launcher opens nothing

Check selected port, bind failure, /api/health and browser-launch support in sequence. A localhost URL does not establish loopback-only binding.

## Concepts requiring further study

- **Test failures and concurrency with SQLite**: Add checkout/refund rollback tests, stock contention cases and duplicate-refund attempts against a temporary database.
- **Persist money with an explicit exact representation**: Evaluate integer minor units or a deliberately tested decimal serialization strategy; verify round-trips and report totals.
- **Unify checkout rules and stable product identity**: Share calculation/validation behavior across the two interfaces and replace name-based refund product lookup with a stable product reference.
- **Strengthen first-run and network setup**: Remove legacy verification after migration; use unique account activation, explicit binding, TLS for network access and stronger session lifecycle controls.
- **Make one reproducible packaging path**: Reduce generated/bundled build artifacts and test versioned installer outputs in Windows CI.

## Learning points for author review

Draft reflections, not confirmed personal experiences and not public website copy. Confirm, edit or reject each before using first person:

- Can you personally explain this takeaway and identify your contribution? The connection boundary is central to explaining why these writes commit together.
- Can you personally explain this takeaway and identify your contribution? A reversal record explains what changed while retaining the original sale.
- Which code did you implement, review or change? Confirm the scope before making an authorship claim.
- Describe a real debugging event only if you remember the observation, investigation, change and verification; do not turn source review into an invented story.
