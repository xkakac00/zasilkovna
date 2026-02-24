# Testovací scénáře: Navigace a přesměrování

Pokryté soubory: `login.php`, `register.php`, `logout.php`, `system.php`
Klíčová logika: `header("Location: ...")` + `exit()`, HTML kotevní odkazy mezi stránkami, auth-gate v `system.php`

---

## NAV-01: Odkaz na registraci z přihlašovací stránky

**Popis testu:**
Ověření, že odkaz "Registrace" na stránce `login.php` správně naviguje na `register.php`.

**Předpoklady:**
- Uživatel není přihlášen
- Uživatel se nachází na stránce `login.php`

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Najdi text "Nemáte účet?" a klikni na odkaz "Registrace"

**Očekávaný výsledek:**
- Prohlížeč přejde na http://localhost/test/register.php
- Zobrazí se registrační formulář s poli: Jméno, Příjmení, Email, Heslo
- Nadpis stránky je "Registrace"
- URL v adresním řádku je `register.php`

---

## NAV-02: Odkaz na přihlášení z registrační stránky

**Popis testu:**
Ověření, že odkaz "Přihlaste se" na stránce `register.php` správně naviguje na `login.php`.

**Předpoklady:**
- Uživatel se nachází na stránce `register.php`

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Najdi text "Máte účet?" a klikni na odkaz "Přihlaste se"

**Očekávaný výsledek:**
- Prohlížeč přejde na http://localhost/test/login.php
- Zobrazí se přihlašovací formulář s poli: Email, Heslo
- Nadpis stránky je "Přihlášení"
- URL v adresním řádku je `login.php`

---

## NAV-03: Přesměrování na system.php po úspěšném přihlášení

**Popis testu:**
Ověření, že po úspěšném přihlášení je uživatel automaticky přesměrován na dashboard `system.php`.

**Předpoklady:**
- V databázi existuje uživatel s emailem `redirect.test@example.com` a heslem `Heslo123`
- Uživatel není přihlášen

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Vyplň email: `redirect.test@example.com`
3. Vyplň heslo: `Heslo123`
4. Klikni na "Vstoupit"

**Očekávaný výsledek:**
- Server vrátí HTTP 302 s hlavičkou `Location: system.php`
- Prohlížeč automaticky přejde na http://localhost/test/system.php
- URL v adresním řádku zobrazuje `system.php`
- Stránka zobrazí dashboard s uvítáním "Vítej, [jméno]!"
- Uživatel nezůstane na `login.php`

---

## NAV-04: Přesměrování na login.php po odhlášení

**Popis testu:**
Ověření, že po odhlášení je uživatel přesměrován na přihlašovací stránku.

**Předpoklady:**
- Uživatel je přihlášen a nachází se na `system.php`

**Kroky:**
1. Na stránce `system.php` klikni na odkaz "Odhlásit se"

**Očekávaný výsledek:**
- `logout.php` provede `session_destroy()` a `header("Location: login.php")`
- Server vrátí HTTP 302 s hlavičkou `Location: login.php`
- Prohlížeč automaticky přejde na http://localhost/test/login.php
- Zobrazí se přihlašovací formulář
- URL v adresním řádku zobrazuje `login.php`

---

## NAV-05: Přesměrování z system.php na login.php bez aktivní session

**Popis testu:**
Ověření, že pokus o přímý přístup na chráněnou stránku bez platné session vede na login stránku.

**Předpoklady:**
- Uživatel není přihlášen (žádná session cookie, nebo session expirovala)

**Kroky:**
1. Otevři nové incognito okno prohlížeče (bez cookies)
2. Zadej do adresního řádku: http://localhost/test/system.php

**Očekávaný výsledek:**
- `system.php` vyhodnotí `!isset($_SESSION['user_id'])` jako `true`
- Server vrátí HTTP 302 s hlavičkou `Location: login.php`
- Prohlížeč přejde na http://localhost/test/login.php
- Žádný obsah dashboardu (tasky, formulář) nebyl uživateli zobrazen
- URL v adresním řádku je `login.php`

---

## NAV-06: Přístup na login.php s aktivní session (přihlášený uživatel)

**Popis testu:**
Ověření chování, když přihlášený uživatel navštíví `login.php` přímo. Aplikace neprovádí přesměrování — stránka se zobrazí.

**Předpoklady:**
- Uživatel je přihlášen (aktivní session)

**Kroky:**
1. Uživatel je přihlášen na `system.php`
2. Do adresního řádku zadej: http://localhost/test/login.php

**Očekávaný výsledek:**
- `login.php` neobsahuje kontrolu aktivní session, stránka se zobrazí normálně
- Přihlašovací formulář je viditelný
- Pokud uživatel znovu odešle přihlašovací formulář s platnými údaji, session se přepíše (user_id se nastaví znovu)
- Pozn.: Chybí přesměrování přihlášeného uživatele na `system.php` — jde o potenciální UX nedostatek

---

## NAV-07: Přístup na register.php s aktivní session (přihlášený uživatel)

**Popis testu:**
Ověření chování, když přihlášený uživatel navštíví `register.php` přímo.

**Předpoklady:**
- Uživatel je přihlášen (aktivní session)

**Kroky:**
1. Uživatel je přihlášen na `system.php`
2. Do adresního řádku zadej: http://localhost/test/register.php

**Očekávaný výsledek:**
- `register.php` neobsahuje kontrolu aktivní session, stránka se zobrazí normálně
- Registrační formulář je viditelný a funkční
- Pozn.: Chybí přesměrování přihlášeného uživatele na `system.php` — potenciální UX nedostatek

---

## NAV-08: Přístup na logout.php bez aktivní session

**Popis testu:**
Ověření, že přímý přístup na `logout.php` bez přihlášení nenastartuje chybu a správně přesměruje.

**Předpoklady:**
- Uživatel není přihlášen

**Kroky:**
1. Otevři nové incognito okno
2. Zadej do adresního řádku: http://localhost/test/logout.php

**Očekávaný výsledek:**
- `session_start()` proběhne bez chyby
- `session_destroy()` proběhne i na prázdné session bez chyby
- `header("Location: login.php")` přesměruje na login
- Žádný PHP error nebo varování se nezobrazí
- URL je `login.php`

---

## NAV-09: Tlačítko "zpět" prohlížeče po odhlášení

**Popis testu:**
Ověření, že po odhlášení nemůže uživatel pomocí tlačítka "zpět" obnovit přístup k dashboardu.

**Předpoklady:**
- Uživatel byl přihlášen a navštívil `system.php`
- Uživatel právě provedl odhlášení

**Kroky:**
1. Uživatel se odhlásí — je přesměrován na `login.php`
2. V prohlížeči stiskni tlačítko "Zpět" (Back)
3. Pokud se zobrazí kešovaná verze `system.php`, stiskni F5 (Reload / Obnovit)

**Očekávaný výsledek:**
- Po obnovení stránky `system.php` (F5 nebo Ctrl+R) proběhne nový HTTP požadavek
- Server detekuje, že session neexistuje (`session_destroy()` bylo voláno)
- Proběhne přesměrování na `login.php`
- Uživatel nemůže znovu vidět obsah dashboardu bez nového přihlášení
- Pozn.: Bez obnovení může prohlížeč zobrazit kešovanou verzi stránky — záleží na HTTP cache hlavičkách (aplikace je nenastavuje explicitně)

---

## NAV-10: Zobrazení odkazu "Odhlásit se" pouze na system.php

**Popis testu:**
Ověření, že odkaz "Odhlásit se" je přítomen pouze na dashboardu a nikoli na veřejných stránkách.

**Předpoklady:**
- Různé stránky aplikace jsou dostupné

**Kroky:**
1. Otevři http://localhost/test/login.php a zkontroluj obsah
2. Otevři http://localhost/test/register.php a zkontroluj obsah
3. Přihlas se a otevři http://localhost/test/system.php a zkontroluj obsah

**Očekávaný výsledek:**
- `login.php`: Neobsahuje odkaz "Odhlásit se"; obsahuje odkaz "Registrace"
- `register.php`: Neobsahuje odkaz "Odhlásit se"; obsahuje odkaz "Přihlaste se"
- `system.php`: Obsahuje odkaz "Odhlásit se" (`href="logout.php"`) v pravém horním rohu

---

## NAV-11: Přímý přístup na db.php z prohlížeče

**Popis testu:**
Ověření, že přímý přístup na `db.php` nezveřejní citlivé informace (přihlašovací údaje k databázi).

**Předpoklady:**
- Aplikace běží na http://localhost/test/

**Kroky:**
1. Otevři http://localhost/test/db.php přímo v prohlížeči

**Očekávaný výsledek:**
- Soubor neobsahuje HTML výstup — prohlížeč zobrazí prázdnou stránku
- Databázové přihlašovací údaje (host, dbname, user, pass) nejsou viditelné v odpovědi
- Nezobrazí se žádná chybová zpráva s detaily o databázi
- HTTP status je 200 s prázdným tělem (nebo 403 při správné konfiguraci Apache)
