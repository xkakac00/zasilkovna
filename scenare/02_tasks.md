# Testovací scénáře: Správa úkolů (tasks)

Pokryté soubory: `system.php`
Klíčová logika: POST `add_task` + `trim()` + `!empty()`, GET `?delete=<id>` s podmínkou `WHERE id = ? AND user_id = ?`, `htmlspecialchars()` při výpisu

---

## TASK-ADD-01: Úspěšné přidání nového úkolu

**Popis testu:**
Ověření kompletního happy path přidání úkolu: odeslání formuláře, INSERT do databáze, zobrazení v seznamu.

**Předpoklady:**
- Uživatel A je přihlášen (aktivní session)
- Uživatel A nemá žádné úkoly (čistý stav)

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" zadej: `Napsat testovací scénáře`
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- Stránka se znovu načte (POST bez redirectu)
- V databázi tabulky `tasks` existuje nový záznam s `task_text = 'Napsat testovací scénáře'` a správným `user_id`
- Nový úkol se zobrazí v seznamu na stránce
- Vedle úkolu je přítomný odkaz "Odstranit"
- Sloupec `status` je nastaven na výchozí hodnotu `pending`

---

## TASK-ADD-02: Pokus přidat úkol s prázdným textem (HTML validace)

**Popis testu:**
Ověření, že formulář s atributem `required` na textovém poli zabrání odeslání prázdného formuláře.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Nechej pole "Co dnes uděláte?" prázdné
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- Prohlížeč zobrazí nativní HTML5 validační hlášku (pole má atribut `required`)
- Formulář nebyl odeslán na server
- Databáze zůstala nezměněna

---

## TASK-ADD-03: Pokus přidat úkol obsahující pouze mezery (serverová validace)

**Popis testu:**
Ověření serverové validace: kód provádí `trim($_POST['task_text'])` a pak `!empty($task)`. Řetězec složený jen z mezer musí být odmítnut.

**Předpoklady:**
- Uživatel je přihlášen
- Testování je prováděno obejitím HTML5 `required` (např. cURL nebo DevTools – odstranění atributu `required`)

**Kroky:**
1. Otevři http://localhost/test/system.php
2. V DevTools odstraň atribut `required` z pole `task_text`
3. Do pole zadej pouze mezery: `   ` (tři nebo více mezer)
4. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- Server provede `trim()` a získá prázdný řetězec
- Podmínka `!empty($task)` je nepravdivá, INSERT se neprovede
- Stránka se znovu načte bez chybové zprávy (kód nijak neinformuje o zamítnutí)
- Databáze zůstala nezměněna — žádný nový záznam s prázdným textem

---

## TASK-ADD-04: Přidání úkolu s textem přesně 255 znaků (maximální délka)

**Popis testu:**
Ověření hranice sloupce `task_text VARCHAR(255)` při textu o přesně 255 znacích.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" vlož přesně 255 znaků (např. řetězec "A" opakovaný 255x)
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- INSERT proběhne úspěšně
- Úkol se zobrazí v seznamu se všemi 255 znaky
- Databáze obsahuje záznam s `task_text` délky 255 znaků

---

## TASK-ADD-05: Pokus přidat úkol s textem 256 znaků (překročení limitu)

**Popis testu:**
Ověření chování při překročení databázového limitu VARCHAR(255) o jeden znak.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" vlož přesně 256 znaků
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- MySQL v strict mode způsobí PDOException, aplikace by ji měla zachytit
- Aplikace zobrazí smysluplnou chybovou zprávu (pozor: kód neobsahuje try/catch pro tuto operaci)
- Pokud je MySQL ve strict mode: INSERT selže a zobrazí se chyba
- Pokud není strict mode: text se zkrátí na 255 znaků (nezamýšlené chování)
- POZOR: Aplikace v aktuální podobě neobsahuje try/catch pro INSERT tasků — uncaught PDOException způsobí fatal error

---

## TASK-ADD-06: Přidání úkolu s HTML kódem (XSS test)

**Popis testu:**
Ověření, že aplikace správně escapuje HTML při výpisu úkolů pomocí `htmlspecialchars()`.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" zadej: `<script>alert('XSS')</script>`
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- Úkol se zobrazí v seznamu jako prostý text: `<script>alert('XSS')</script>`
- JavaScript kód se NESPUSTÍ (žádný alert dialog)
- Ve zdrojovém kódu HTML stránky je text escapován jako `&lt;script&gt;alert(&#039;XSS&#039;)&lt;/script&gt;`
- `htmlspecialchars()` v `system.php` (řádek 75) zajišťuje tuto ochranu

---

## TASK-ADD-07: Přidání úkolu s SQL injection pokusem

**Popis testu:**
Ověření, že prepared statements (PDO) chrání před SQL injection při vkládání úkolu.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" zadej: `'; DROP TABLE tasks; --`
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- INSERT proběhne s textem úkolu jako literálním řetězcem `'; DROP TABLE tasks; --`
- SQL příkaz DROP TABLE se nevykoná
- Tabulka `tasks` zůstane v databázi neporušena
- Úkol se zobrazí v seznamu s escapovaným textem díky `htmlspecialchars()`

---

## TASK-ADD-08: Přidání úkolu s víceřádkovým textem a speciálními znaky

**Popis testu:**
Ověření zpracování speciálních znaků: uvozovky, lomítka, diakritika.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Do pole "Co dnes uděláte?" zadej: `Úkol "důležitý" & naléhavý <test> 's apostrofem`
3. Klikni na tlačítko "Přidat"

**Očekávaný výsledek:**
- Úkol se uloží správně do databáze (prepared statements zvládnou speciální znaky)
- Zobrazí se ve správně escapované podobě v HTML
- Diakritika se zobrazí správně díky charset `utf8mb4`

---

## TASK-DEL-01: Úspěšné smazání vlastního úkolu

**Popis testu:**
Ověření happy path smazání: GET parametr `?delete=<id>`, confirm dialog, DELETE s podmínkou `WHERE id = ? AND user_id = ?`.

**Předpoklady:**
- Uživatel A je přihlášen
- Uživatel A má v databázi úkol s ID = X

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Klikni na "Odstranit" u požadovaného úkolu
3. V potvrzovacím dialogu "Smazat?" klikni na "OK"

**Očekávaný výsledek:**
- Proběhne GET požadavek na `system.php?delete=X`
- SQL: `DELETE FROM tasks WHERE id = X AND user_id = [ID uživatele A]`
- Proběhne redirect zpět na `system.php`
- Smazaný úkol se již nezobrazuje v seznamu
- Databáze neobsahuje záznam s ID = X

---

## TASK-DEL-02: Zrušení smazání úkolu (kliknutí "Zrušit" v dialogu)

**Popis testu:**
Ověření, že kliknutí "Zrušit" v confirm dialogu nezpůsobí smazání úkolu.

**Předpoklady:**
- Uživatel je přihlášen a má alespoň jeden úkol

**Kroky:**
1. Otevři http://localhost/test/system.php
2. Klikni na "Odstranit" u libovolného úkolu
3. V potvrzovacím dialogu "Smazat?" klikni na "Zrušit" (Cancel)

**Očekávaný výsledek:**
- `onclick="return confirm('Smazat?')"` vrátí `false`, odkaz se nevykoná
- Žádný GET požadavek na `?delete=<id>` nebyl odeslán
- Úkol zůstane v seznamu a v databázi
- Stránka zůstane nezměněna

---

## TASK-DEL-03: Pokus smazat cizí úkol manipulací URL (IDOR test)

**Popis testu:**
Ověření ochrany před Insecure Direct Object Reference (IDOR): pokus smazat úkol jiného uživatele přímou manipulací GET parametru.

**Předpoklady:**
- Uživatel A je přihlášen (user_id = 1)
- Uživatel B (user_id = 2) má v databázi úkol s ID = 99
- Uživatel A NEZNÁ přihlašovací údaje uživatele B

**Kroky:**
1. Uživatel A je přihlášen na http://localhost/test/system.php
2. Manuálně zadej do URL: `http://localhost/test/system.php?delete=99`
3. Potvrď požadavek

**Očekávaný výsledek:**
- SQL dotaz: `DELETE FROM tasks WHERE id = 99 AND user_id = 1`
- Podmínka `AND user_id = ?` zajistí, že DELETE neodpovídá žádnému záznamu (task 99 patří user_id = 2)
- Úkol uživatele B zůstane v databázi nedotčen
- Aplikace přesměruje na `system.php` bez chybové zprávy (tiché selhání — smazání neproběhlo)
- 0 řádků bylo ovlivněno DELETE příkazem

---

## TASK-DEL-04: Pokus smazat neexistující úkol

**Popis testu:**
Ověření chování při zadání ID úkolu, který v databázi vůbec neexistuje.

**Předpoklady:**
- Uživatel je přihlášen
- Úkol s ID = 99999 v databázi neexistuje

**Kroky:**
1. Přihlásí se uživatel
2. Manuálně zadej do URL: `http://localhost/test/system.php?delete=99999`

**Očekávaný výsledek:**
- SQL DELETE proběhne bez chyby, ale 0 řádků bude ovlivněno
- Proběhne redirect na `system.php`
- Nezobrazí se žádná chyba
- Stránka se načte normálně se stávajícím seznamem úkolů

---

## TASK-DEL-05: Parametr delete s nečíselnou hodnotou (SQL injection přes GET)

**Popis testu:**
Ověření, že prepared statement v DELETE dotazu ochrání databázi při zadání nečíselné hodnoty do `?delete=`.

**Předpoklady:**
- Uživatel je přihlášen

**Kroky:**
1. Přihlásí se uživatel
2. Manuálně zadej do URL: `http://localhost/test/system.php?delete=1+OR+1=1`
3. Alternativně: `http://localhost/test/system.php?delete='; DROP TABLE tasks; --`

**Očekávaný výsledek:**
- PDO prepared statement zachází s celou hodnotou jako s parametrem
- SQL injection se nevykoná
- Tabulka `tasks` zůstane neporušena
- Proběhne redirect na `system.php` bez chyby (0 řádků ovlivněno)

---

## TASK-DISP-01: Zobrazení prázdného stavu (uživatel bez úkolů)

**Popis testu:**
Ověření, že aplikace zobrazí správnou informační zprávu, pokud uživatel nemá žádné úkoly.

**Předpoklady:**
- Nový uživatel je registrován a přihlášen
- V tabulce `tasks` neexistuje žádný záznam s `user_id` tohoto uživatele

**Kroky:**
1. Přihlásí se nový uživatel bez úkolů
2. Otevři http://localhost/test/system.php

**Očekávaný výsledek:**
- Zobrazí se zpráva: "Zatím žádné úkoly. Zkuste nějaký přidat!"
- Seznam úkolů (`<ul>`) je prázdný
- Formulář pro přidání úkolu je zobrazen a funkční

---

## TASK-DISP-02: Uživatel vidí pouze vlastní úkoly (izolace dat)

**Popis testu:**
Ověření, že SELECT dotaz obsahuje podmínku `WHERE user_id = ?` a uživatel neuvidí tasky jiných uživatelů.

**Předpoklady:**
- Uživatel A (user_id = 1) má v databázi 3 úkoly
- Uživatel B (user_id = 2) má v databázi 2 úkoly

**Kroky:**
1. Přihlásí se uživatel A
2. Otevři http://localhost/test/system.php
3. Zkontroluj seznam úkolů

**Očekávaný výsledek:**
- Zobrazí se přesně 3 úkoly uživatele A
- Úkoly uživatele B se nezobrazí
- SQL dotaz: `SELECT * FROM tasks WHERE user_id = [ID uživatele A] ORDER BY created_at DESC`

---

## TASK-DISP-03: Pořadí zobrazení úkolů (nejnovější první)

**Popis testu:**
Ověření, že úkoly jsou řazeny sestupně dle `created_at` (ORDER BY created_at DESC).

**Předpoklady:**
- Uživatel je přihlášen a má alespoň 3 úkoly přidané v různých časech

**Kroky:**
1. Přidej úkol: `První úkol`
2. Přidej úkol: `Druhý úkol`
3. Přidej úkol: `Třetí úkol`
4. Otevři http://localhost/test/system.php

**Očekávaný výsledek:**
- V seznamu se jako první zobrazí "Třetí úkol" (nejnovější)
- Jako druhý "Druhý úkol"
- Jako třetí "První úkol" (nejstarší)
