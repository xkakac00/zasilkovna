# QA Agent Memory — PHP Task Manager (http://localhost/test/)

## Architektura aplikace
- Čisté PHP bez frameworku, inline HTML/CSS
- DB: MySQL `test_db`, user `root`, bez hesla, charset `utf8mb4`
- PDO s `ATTR_EMULATE_PREPARES => false` — skutečné prepared statements
- Soubory: `db.php`, `login.php`, `register.php`, `logout.php`, `system.php`
- Detailní poznatky: viz `architecture.md`

## Klíčové bezpečnostní vzory (potvrzeno čtením kódu)
- SQL injection: CHRÁNĚNO — prepared statements všude (login, register, tasks INSERT/DELETE/SELECT)
- XSS: CHRÁNĚNO — `htmlspecialchars()` při výpisu `user_name` (system.php:62) a `task_text` (system.php:75)
- IDOR (tasky): CHRÁNĚNO — DELETE má podmínku `WHERE id = ? AND user_id = ?`
- Auth-gate: `system.php` kontroluje `isset($_SESSION['user_id'])`, jinak redirect + exit

## Nalezené chybějící bezpečnostní prvky / UX nedostatky
- Chybí `session_regenerate_id()` po přihlášení (riziko session fixation)
- Chybí try/catch pro INSERT tasků — PDOException při překročení VARCHAR(255) způsobí fatal error
- Chybí přesměrování přihlášeného uživatele z login.php / register.php na system.php
- Chybí HTTP cache-control hlavičky po odhlášení (tlačítko zpět + kešovaná stránka)
- Chybí serverová validace délky task_text (pouze HTML `required`, žádný maxlength check)
- Chybí CSRF ochrana na formulářích (login, register, add_task)
- `$error` v login.php vypisován bez escapování (řádek 44) — nízké riziko, hodnota je hardcoded string

## Testovací scénáře — přehled souborů
- `scenare/01_auth.md` — 14 scénářů (REG-01..07, LOGIN-01..06, LOGOUT-01..02, SEC-AUTH-01..02)
- `scenare/02_tasks.md` — 13 scénářů (TASK-ADD-01..08, TASK-DEL-01..05, TASK-DISP-01..03)
- `scenare/03_navigation.md` — 11 scénářů (NAV-01..11)

## DB schéma (z dokumentace, neověřeno přímým SELECT)
- `users`: id, first_name, last_name, email UNIQUE, password (bcrypt), created_at
- `tasks`: id, user_id FK, task_text VARCHAR(255), status ENUM('pending','completed'), created_at
