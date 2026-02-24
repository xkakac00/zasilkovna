# Playwright QA Architect — Agent Memory

## Projekt: PHP Task Manager (`/var/www/html/test/`)

### Klíčové soubory aplikace
- `login.php` — form email/password, chyba v `.error`, redirect na `system.php`
- `register.php` — form 4 pole, úspěch v `p[style*="color:green"]`, chyba v `p[style*="color:red"]`
- `system.php` — auth-gated, POST přidá task, GET `?delete=<id>` smaže + redirect, ORDER BY created_at DESC
- `logout.php` — session_destroy() + redirect na login.php
- DB: `test_db`, user `root`, no password, schema v `schema.sql`

### Framework: `/var/www/html/test/nove_automatizovane_testy/`

#### Selektory (aplikace nemá data-testid)
- Login email: `getByPlaceholder('Email')`
- Login heslo: `getByPlaceholder('Heslo')`
- Login submit: `getByRole('button', { name: 'Vstoupit' })`
- Login error: `.error`
- Register submit: `getByRole('button', { name: 'Vytvořit účet' })`
- Register success: `p[style*="color:green"]`
- Register error: `p[style*="color:red"]`
- Task input: `getByPlaceholder('Co dnes uděláte?')`
- Task add: `getByRole('button', { name: 'Přidat' })`
- Task items: `.task-item`
- Task delete: `.task-item .delete-btn` nebo getByRole('link', { name: 'Odstranit' })
- Logout: `getByRole('link', { name: 'Odhlásit se' })`

#### Kritické poznatky ze spuštění testů
- `addCookies()` vyžaduje `domain` + `path`, nikoliv `url` — Playwright API quirk
- `page.goto()` bez `waitUntil` param sleduje PHP 302 redirecty správně (default: 'load')
- `waitUntil: 'domcontentloaded'` NESTAČÍ pro sledování PHP redirect — použij default nebo 'load'
- `page.content()` po navigaci může selhat race condition — přidej `waitForLoadState('load')` nejprve
- `assertNoPhpError()` musí mít try/catch kolem `page.content()` kvůli race conditions
- `.task-item` strict mode — použij `.first()` pokud může být více matchů
- `system.php?delete=1+OR+1=1` — Playwright goto s default waitUntil správně sleduje redirect
- TASK-DISP-03 (pořadí): timestamps v MySQL jsou sekundy — přidej `waitForTimeout(1100)` mezi INSERT
- `page.request.get()` NESDÍLÍ cookies z browseru — pro session-aware requesty použij `page.goto()`

#### Testovací uživatelé (seedováni v globalSetup)
- `platny@example.com` / `SpravneHeslo1` — validní uživatel
- `duplikat@example.com` / `JineHeslo456` — pro test duplicitního emailu
- `redirect.test@example.com` / `Heslo123` — pro redirect testy
- `user.b@example.com` / `HesloUserB1` — pro IDOR testy (má 3 seedované tasky)

#### Architektura frameworku
- POM třídy dědí z `BasePage.ts` (self-healing, safeFill, safeClick)
- `auth.fixture.ts` poskytuje `loggedInPage`, `dashboardPage`, `loginPage` fixtures
- `globalSetup.ts` seeduje DB pomocí mysql2 + bcryptjs
- `globalTeardown.ts` čistí testovací data (`DELETE WHERE email IN (...)`)
- TypeScript tsconfig musí mít `"lib": ["ES2022", "DOM"]` — DOM pro `document` v evaluate()

#### Pokrytí: 48 testů (vše prochází na Chromium)
- REG-01 až REG-07, LOGIN-01 až LOGIN-06, SEC-AUTH-01, SEC-AUTH-02
- LOGOUT-01, LOGOUT-02
- TASK-ADD-01 až TASK-ADD-08, TASK-DEL-01 až TASK-DEL-05, TASK-DISP-01 až TASK-DISP-03
- NAV-01 až NAV-11

Detaily v: `patterns.md`
