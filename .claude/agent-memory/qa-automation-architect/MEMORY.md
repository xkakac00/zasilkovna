# QA Automation Architect — Persistent Memory

## Projekt: PHP Task Manager (`/var/www/html/test/`)

### Aplikace
- URL: `http://localhost/test/`
- Soubory: `login.php`, `register.php`, `logout.php`, `system.php`, `db.php`
- DB: MySQL, host `localhost`, db `test_db`, user `root`, bez hesla
- Tabulky: `users` (id, first_name, last_name, email, password, created_at), `tasks` (id, user_id, task_text, status, created_at)

### Testovací framework
- Umístění: `/var/www/html/test/automatizovane_testy/`
- Framework: Playwright + Node.js, mysql2, bcryptjs
- 44 testů — všechny procházejí (44/44 passed)

## Kritické konfigurace a patche

### Playwright baseURL — KRITICKÉ
- `baseURL` musí být `http://localhost/test/` (s trailing slash)
- `page.goto()` musí používat RELATIVNÍ cesty BEZ úvodního lomítka: `goto('register.php')` ne `goto('/register.php')`
- `goto('/register.php')` způsobí "Protocol error: Cannot navigate to invalid URL" nebo 404 Not Found
- Pro nové `browser.newContext()` uvnitř testů vždy přidat `{ baseURL: 'http://localhost/test/' }`

### Testovací konvence
- Testovací uživatelé: email LIKE `%@test.example.com` pro snadný cleanup
- `beforeEach`: `connection = await db.getConnection()` + `createTestUser()`
- `afterEach`: `cleanupTestUsers(connection)` + `connection.end()`
- workers: 1 (sériové spouštění — důležité pro DB izolaci)

## Bezpečnostní nálezy v aplikaci

| Riziko | Stav | Soubor |
|---|---|---|
| SQL injection | OŠETŘENO — prepared statements | login.php, system.php |
| XSS | OŠETŘENO — htmlspecialchars() | system.php |
| IDOR (cizí tasky) | OŠETŘENO — WHERE user_id=? | system.php |
| Auth gate | OŠETŘENO — session check + redirect | system.php |
| Password hashing | OŠETŘENO — password_hash() | register.php |
| User enumeration | OŠETŘENO — jednotná chyba "Špatné údaje!" | login.php |
| db.php přístup | MINIMÁLNÍ RIZIKO — prázdný výstup | db.php |

## Detailní poznámky
Viz `/var/www/html/test/.claude/agent-memory/qa-automation-architect/patterns.md`
