# Testovací scénáře: Autentizace (registrace, login, logout)

Pokryté soubory: `register.php`, `login.php`, `logout.php`
Klíčová logika: PDO prepared statements, `password_hash()`, `password_verify()`, `$_SESSION['user_id']`, `$_SESSION['user_name']`

---

## REG-01: Úspěšná registrace nového uživatele

**Popis testu:**
Ověření, že registrace s validními a unikátními údaji proběhne úspěšně a uživatel dostane potvrzení.

**Předpoklady:**
- Aplikace běží na http://localhost/test/
- Databáze `test_db` je dostupná
- Email `test.novak@example.com` v tabulce `users` neexistuje

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno": `Jan`
3. Vyplň pole "Příjmení": `Novák`
4. Vyplň pole "Email": `test.novak@example.com`
5. Vyplň pole "Heslo": `HesloTest123`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Stránka se znovu načte (POST, žádný redirect)
- Zobrazí se zelená zpráva: "Registrace úspěšná!"
- V databázi tabulky `users` existuje záznam s emailem `test.novak@example.com`
- Heslo je uloženo jako bcrypt hash (začíná `$2y$`)
- Formulář zůstane prázdný a přístupný (uživatel není automaticky přihlášen)

---

## REG-02: Registrace s duplicitním emailem

**Popis testu:**
Ověření, že systém odmítne registraci, pokud email již v databázi existuje (UNIQUE constraint na sloupci `email`).

**Předpoklady:**
- V tabulce `users` existuje záznam s emailem `duplikat@example.com`

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno": `Pavel`
3. Vyplň pole "Příjmení": `Testovací`
4. Vyplň pole "Email": `duplikat@example.com`
5. Vyplň pole "Heslo": `JineHeslo456`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Stránka se znovu načte
- Zobrazí se červená chybová zpráva: "Chyba: Email již existuje."
- Do databáze nebyl přidán žádný nový záznam

---

## REG-03: Registrace s prázdným polem "Jméno"

**Popis testu:**
Ověření chování při odeslání formuláře bez vyplnění povinného pole "Jméno". Pole má atribut `required` v HTML.

**Předpoklady:**
- Aplikace běží, databáze dostupná

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Nechej pole "Jméno" prázdné
3. Vyplň pole "Příjmení": `Příjmení`
4. Vyplň pole "Email": `test@example.com`
5. Vyplň pole "Heslo": `Heslo123`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Jméno" (atribut `required`)
- Formulář nebyl odeslán na server
- Databáze zůstala nezměněna

---

## REG-04: Registrace s prázdným polem "Email"

**Popis testu:**
Ověření chování při odeslání formuláře bez vyplnění povinného pole "Email".

**Předpoklady:**
- Aplikace běží, databáze dostupná

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno": `Jana`
3. Vyplň pole "Příjmení": `Testová`
4. Nechej pole "Email" prázdné
5. Vyplň pole "Heslo": `Heslo123`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Email" (atribut `required`)
- Formulář nebyl odeslán na server
- Databáze zůstala nezměněna

---

## REG-05: Registrace s neplatným formátem emailu

**Popis testu:**
Ověření, že pole "Email" s atributem `type="email"` odmítne neplatný formát emailové adresy.

**Předpoklady:**
- Aplikace běží

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno": `Petr`
3. Vyplň pole "Příjmení": `Test`
4. Vyplň pole "Email": `neplatny-email-bez-zavinace`
5. Vyplň pole "Heslo": `Heslo123`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Email" (neplatný formát)
- Formulář nebyl odeslán na server
- Databáze zůstala nezměněna

---

## REG-06: Registrace s prázdným polem "Heslo"

**Popis testu:**
Ověření chování při odeslání formuláře bez hesla.

**Předpoklady:**
- Aplikace běží, databáze dostupná

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno": `Test`
3. Vyplň pole "Příjmení": `Uživatel`
4. Vyplň pole "Email": `testuser@example.com`
5. Nechej pole "Heslo" prázdné
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Heslo" (atribut `required`)
- Formulář nebyl odeslán na server
- Databáze zůstala nezměněna

---

## REG-07: Registrace s velmi dlouhým jménem (edge case)

**Popis testu:**
Ověření chování při zadání extrémně dlouhého řetězce do pole "Jméno". Aplikace neprovádí serverovou validaci délky.

**Předpoklady:**
- Aplikace běží, databáze dostupná
- Email `edgecase@example.com` v databázi neexistuje

**Kroky:**
1. Otevři http://localhost/test/register.php
2. Vyplň pole "Jméno" řetězcem 300 znaků (např. opakování písmene "a")
3. Vyplň pole "Příjmení": `Test`
4. Vyplň pole "Email": `edgecase@example.com`
5. Vyplň pole "Heslo": `Heslo123`
6. Klikni na tlačítko "Vytvořit účet"

**Očekávaný výsledek:**
- Chování závisí na databázovém schématu (délka sloupce `first_name`)
- Pokud je sloupec VARCHAR(255): data se oříznout nebo dojde k chybě
- Aplikace by měla zobrazit smysluplnou chybovou zprávu, nikoli PHP fatal error

---

## LOGIN-01: Úspěšné přihlášení s platnými údaji

**Popis testu:**
Ověření kompletního happy path přihlášení: ověření hesla, nastavení session a přesměrování.

**Předpoklady:**
- V tabulce `users` existuje uživatel s emailem `platny@example.com` a heslem `SpravneHeslo1`
- Uživatel není aktuálně přihlášen (žádná aktivní session)

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Vyplň pole "Email": `platny@example.com`
3. Vyplň pole "Heslo": `SpravneHeslo1`
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Proběhne HTTP redirect (302) na `system.php`
- Session obsahuje `$_SESSION['user_id']` s ID uživatele z databáze
- Session obsahuje `$_SESSION['user_name']` se `first_name` uživatele
- Zobrazí se stránka `system.php` s uvítáním "Vítej, [jméno]!"

---

## LOGIN-02: Přihlášení se špatným heslem

**Popis testu:**
Ověření, že systém odmítne přihlášení při zadání nesprávného hesla ke stávajícímu účtu.

**Předpoklady:**
- V tabulce `users` existuje uživatel s emailem `platny@example.com`
- Uživatel není přihlášen

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Vyplň pole "Email": `platny@example.com`
3. Vyplň pole "Heslo": `SpatneHeslo999`
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Stránka se znovu načte (žádný redirect na system.php)
- Zobrazí se červená chybová zpráva: "Špatné údaje!"
- Session NEOBSAHUJE `$_SESSION['user_id']`
- Uživatel zůstane na stránce login.php

---

## LOGIN-03: Přihlášení s neregistrovaným emailem

**Popis testu:**
Ověření, že systém odmítne přihlášení pro email, který není v databázi.

**Předpoklady:**
- Email `neexistuje@example.com` se nenachází v tabulce `users`
- Uživatel není přihlášen

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Vyplň pole "Email": `neexistuje@example.com`
3. Vyplň pole "Heslo": `JakekolvHeslo`
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Stránka se znovu načte (žádný redirect)
- Zobrazí se červená chybová zpráva: "Špatné údaje!"
- Chybová zpráva nerozlišuje mezi "email neexistuje" a "špatné heslo" (správné bezpečnostní chování — zabraňuje user enumeration)
- Session NEOBSAHUJE `$_SESSION['user_id']`

---

## LOGIN-04: Přihlášení s prázdným polem "Email"

**Popis testu:**
Ověření HTML5 validace při nevyplněném poli "Email".

**Předpoklady:**
- Aplikace běží

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Nechej pole "Email" prázdné
3. Vyplň pole "Heslo": `Heslo123`
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Email" (atribut `required`)
- Formulář nebyl odeslán na server
- Session zůstane nezměněna

---

## LOGIN-05: Přihlášení s prázdným polem "Heslo"

**Popis testu:**
Ověření HTML5 validace při nevyplněném poli "Heslo".

**Předpoklady:**
- Aplikace běží

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Vyplň pole "Email": `platny@example.com`
3. Nechej pole "Heslo" prázdné
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u pole "Heslo" (atribut `required`)
- Formulář nebyl odeslán na server
- Session zůstane nezměněna

---

## LOGIN-06: Přihlášení s oběma prázdnými poli

**Popis testu:**
Ověření chování při odeslání zcela prázdného přihlašovacího formuláře (obě pole prázdná).

**Předpoklady:**
- Aplikace běží

**Kroky:**
1. Otevři http://localhost/test/login.php
2. Nechej pole "Email" prázdné
3. Nechej pole "Heslo" prázdné
4. Klikni na tlačítko "Vstoupit"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku u prvního povinného pole (Email)
- Formulář nebyl odeslán na server

---

## LOGOUT-01: Úspěšné odhlášení přihlášeného uživatele

**Popis testu:**
Ověření, že odhlášení zničí session a přesměruje uživatele na login stránku.

**Předpoklady:**
- Uživatel je přihlášen (aktivní session s `$_SESSION['user_id']`)
- Uživatel se nachází na stránce `system.php`

**Kroky:**
1. Na stránce `system.php` klikni na odkaz "Odhlásit se"
2. Počkej na zpracování požadavku

**Očekávaný výsledek:**
- Proběhne HTTP redirect (302) na `login.php`
- Session je kompletně zničena (`session_destroy()` bylo voláno)
- `$_SESSION['user_id']` a `$_SESSION['user_name']` již neexistují
- Stisknout tlačítko "zpět" v prohlížeči a obnovit stránku system.php způsobí přesměrování zpět na login.php

---

## LOGOUT-02: Přímý přístup na logout.php bez aktivní session

**Popis testu:**
Ověření, že přímý přístup na `logout.php` bez přihlášení neskončí chybou.

**Předpoklady:**
- Žádná aktivní session

**Kroky:**
1. Otevři http://localhost/test/logout.php přímo v prohlížeči (bez předchozího přihlášení)

**Očekávaný výsledek:**
- `session_start()` je voláno, `session_destroy()` proběhne bez chyby i na prázdné session
- Proběhne redirect na `login.php`
- Nezobrazí se žádná chyba ani varování

---

## SEC-AUTH-01: Přístup na system.php bez session (přímá URL)

**Popis testu:**
Ověření, že auth-gate na `system.php` skutečně chrání stránku před nepřihlášenými uživateli.

**Předpoklady:**
- Uživatel není přihlášen (žádná session cookie)

**Kroky:**
1. Otevři http://localhost/test/system.php přímo (bez předchozího přihlášení)

**Očekávaný výsledek:**
- Aplikace detekuje absenci `$_SESSION['user_id']`
- Proběhne okamžitý HTTP redirect (302) na `login.php`
- Obsah dashboardu (seznam tasků, formulář) není zobrazen ani na okamžik
- V URL zůstane `login.php`, nikoli `system.php`

---

## SEC-AUTH-02: Manipulace session cookie — podvržení user_id

**Popis testu:**
Ověření, že aplikace nevěří manuálně nastaveným hodnotám session cookie v prohlížeči, které neodpovídají platné server-side session.

**Předpoklady:**
- Uživatel není přihlášen

**Kroky:**
1. Otevři http://localhost/test/login.php
2. V DevTools prohlížeče (Application > Cookies) manuálně nastav cookie `PHPSESSID` na libovolný vymyšlený řetězec
3. Otevři http://localhost/test/system.php

**Očekávaný výsledek:**
- Vymyšlené PHPSESSID neodpovídá žádné server-side session
- PHP nenajde `$_SESSION['user_id']` pro toto session ID
- Proběhne redirect na `login.php`
- Přístup k datům jiného uživatele nebyl umožněn
