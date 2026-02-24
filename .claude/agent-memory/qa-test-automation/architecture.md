# Architektura aplikace — detailní poznatky

## login.php — klíčová logika (ověřeno čtením)
- `session_start()` na začátku
- POST: `$email = $_POST['email']`, `$password = $_POST['password']` — bez sanitizace, ale PDO prepared statement chrání
- SELECT: `SELECT * FROM users WHERE email = ?` — parametrizovaný
- `password_verify($password, $user['password'])` — správné bcrypt ověření
- Úspěch: `$_SESSION['user_id'] = $user['id']`, `$_SESSION['user_name'] = $user['first_name']`
- Chyba: `$error = "Špatné údaje!"` — jednotná zpráva (správně, brání user enumeration)
- HTML: `input type="email"` + `required` — HTML5 validace na klientovi
- CHYBÍ: `session_regenerate_id(true)` po úspěšném přihlášení

## register.php — klíčová logika (ověřeno čtením)
- Bez `session_start()` — registrace nepracuje se session
- POST: 4 pole (first_name, last_name, email, password)
- `password_hash($_POST['password'], PASSWORD_DEFAULT)` — bcrypt
- INSERT s prepared statement, try/catch zachytí PDOException pro duplicitní email
- Úspěch: zelená zpráva na stejné stránce (bez redirectu, bez auto-login)
- Chyba: červená zpráva "Chyba: Email již existuje."
- CHYBÍ: serverová validace délky polí, sanitizace first_name/last_name

## system.php — klíčová logika (ověřeno čtením)
- Auth-gate: řádek 5–8, `!isset($_SESSION['user_id'])` → redirect + exit
- `$user_id = $_SESSION['user_id']` — bezpečné přiřazení
- ADD TASK: POST + `isset($_POST['add_task'])`, `trim()` + `!empty()`, prepared INSERT
- DELETE: GET `$_GET['delete']`, prepared `DELETE WHERE id=? AND user_id=?`, redirect
- SELECT: `WHERE user_id = ? ORDER BY created_at DESC`
- Výpis: `htmlspecialchars($_SESSION['user_name'])` a `htmlspecialchars($task['task_text'])`
- CHYBÍ: try/catch pro INSERT tasků, maxlength serverová kontrola

## logout.php — klíčová logika (ověřeno čtením)
- 5 řádků: `session_start()`, `session_destroy()`, `header("Location: login.php")`, `exit()`
- Funguje i bez aktivní session (session_destroy na prázdnou session je bezchybné)
- CHYBÍ: cache-control hlavičky (`no-store, no-cache`)

## db.php — klíčová logika (ověřeno čtením)
- PDO DSN: `mysql:host=localhost;dbname=test_db;charset=utf8mb4`
- `ATTR_ERRMODE => ERRMODE_EXCEPTION` — výjimky pro PDO chyby
- `ATTR_EMULATE_PREPARES => false` — skutečné prepared statements (důležité pro bezpečnost)
- Přihlašovací údaje hardcoded: user=root, pass=''
