import { test, expect } from '../../../fixtures/auth.fixture';
import { DashboardPage } from '../../../pages/DashboardPage';
import { LoginPage } from '../../../pages/LoginPage';
import { generateUniqueEmail, assertNoPhpError, setupAlertDetection } from '../../../utils/helpers';
import tasks from '../../../data/tasks.json';
import users from '../../../data/users.json';

/**
 * task-management.spec.ts — Testovací scénáře pro správu úkolů (system.php)
 *
 * Pokrývá: TASK-ADD-01 až TASK-ADD-08, TASK-DEL-01 až TASK-DEL-05,
 *          TASK-DISP-01 až TASK-DISP-03
 *
 * Všechny testy vyžadující přihlášení používají `dashboardPage` fixture.
 */
test.describe('Správa úkolů (system.php)', () => {

  test.describe('Přidání úkolu', () => {

    /**
     * TASK-ADD-01: Úspěšné přidání tasku.
     * Task musí být viditelný v seznamu s odkazem "Odstranit".
     */
    test('TASK-ADD-01: Úspěšné přidání tasku zobrazí task v seznamu', async ({ dashboardPage }) => {
      const taskText = tasks.basicTasks[0].text;

      await dashboardPage.addTask(taskText);

      await dashboardPage.assertTaskVisible(taskText);
      await dashboardPage.assertDeleteButtonVisible(taskText);
    });

    /**
     * TASK-ADD-02: Prázdný text — HTML5 required validace.
     * Formulář se neodesle, stránka zůstane nezměněna.
     */
    test('TASK-ADD-02: Prázdný task text — HTML5 validace zabrání odeslání', async ({ dashboardPage }) => {
      const taskCountBefore = await dashboardPage.getTaskCount();

      await dashboardPage.clickAddWithoutText();

      await dashboardPage.assertTaskInputInvalid();
      const taskCountAfter = await dashboardPage.getTaskCount();
      expect(taskCountAfter, 'Počet tasků se nesmí změnit').toBe(taskCountBefore);
    });

    /**
     * TASK-ADD-03: Pouze mezery — serverová validace (trim + empty check).
     * Odstraníme required atribut přes JS, odešleme samé mezery.
     * Server volá trim() a empty() — task nesmí být přidán.
     */
    test('TASK-ADD-03: Task s pouze mezerami je odmítnut serverovou validací', async ({ dashboardPage }) => {
      // Odstraníme required atribut pro obejití HTML5 validace
      await dashboardPage.removeTaskInputRequired();

      // Odešleme task s pouze mezerami
      const spacesInput = dashboardPage.page.getByPlaceholder('Co dnes uděláte?');
      await spacesInput.fill('   ');
      await dashboardPage.addTaskButton.click();
      await dashboardPage.page.waitForLoadState('domcontentloaded');

      // Ověříme, že v seznamu neexistuje task s prázdným nebo whitespace textem
      // system.php volá trim() + empty() — prázdný task nebude vložen do DB
      const taskSpans = dashboardPage.page.locator('.task-item span');
      const allTaskTexts = await taskSpans.allTextContents();
      const hasWhitespaceOnlyTask = allTaskTexts.some((text) => text.trim() === '');
      expect(hasWhitespaceOnlyTask, 'Seznam nesmí obsahovat task s prázdným textem').toBe(false);

      // Ověříme input je zpět prázdný (stránka se reloadovala bez INSERT)
      const inputValue = await spacesInput.inputValue();
      expect(inputValue, 'Task input by měl být prázdný po odmítnutém odeslání').toBe('');
    });

    /**
     * TASK-ADD-04: Task o přesně 255 znacích.
     * Musí být úspěšně uložen a zobrazen (VARCHAR(255) limit).
     */
    test('TASK-ADD-04: Task o přesně 255 znacích je úspěšně přidán', async ({ dashboardPage }) => {
      const taskText = tasks.edgeCases.exactly255chars;
      expect(taskText.length, 'Test data musí mít přesně 255 znaků').toBe(255);

      await dashboardPage.addTask(taskText);

      await dashboardPage.assertTaskVisible(taskText.substring(0, 50));
      await assertNoPhpError(dashboardPage.page);
    });

    /**
     * TASK-ADD-05: Task o 256 znacích — překračuje VARCHAR(255).
     * Aplikace nesmí zobrazit PHP fatal error. Chování závisí na MySQL strict mode.
     */
    test('TASK-ADD-05: Task o 256 znacích nezpůsobí PHP fatal error', async ({ dashboardPage }) => {
      const taskText = tasks.edgeCases.exactly256chars;
      expect(taskText.length, 'Test data musí mít přesně 256 znaků').toBe(256);

      await dashboardPage.removeTaskInputRequired();
      await dashboardPage.page.getByPlaceholder('Co dnes uděláte?').fill(taskText);
      await dashboardPage.addTaskButton.click();
      await dashboardPage.page.waitForLoadState('domcontentloaded');

      await assertNoPhpError(dashboardPage.page);
    });

    /**
     * TASK-ADD-06: XSS pokus — <script>alert('XSS')</script>.
     * Skript se nesmí spustit. PHP používá htmlspecialchars() pro výstup.
     */
    test('TASK-ADD-06: XSS pokus je escapován a script se nespustí', async ({ dashboardPage }) => {
      // Nastav detekci alertů PŘED přidáním tasku
      const alertStatus = setupAlertDetection(dashboardPage.page);

      await dashboardPage.addTask(tasks.edgeCases.xssAttempt);

      // Ověř, že žádný alert dialog se nespustil
      expect(alertStatus.alertFired, 'XSS alert nesmí být spuštěn').toBe(false);

      // Ověř, že task je zobrazen jako escaped text (ne spuštěný script)
      const taskItem = dashboardPage.getTaskItemByText('<script>');
      await expect(taskItem).toBeVisible({ timeout: 5000 });

      // Ověř pomocí DOM, že script tag neexistuje jako skutečný element
      const scriptElements = await dashboardPage.page.evaluate(
        () => document.querySelectorAll('.task-item script').length
      );
      expect(scriptElements, 'V task-item nesmí být script element').toBe(0);
    });

    /**
     * TASK-ADD-07: SQL injection — '; DROP TABLE tasks; --
     * Task musí být zobrazen jako literální text, tabulka tasks musí existovat.
     */
    test('TASK-ADD-07: SQL injection je uložen jako literál, tabulka tasks existuje', async ({ dashboardPage }) => {
      await dashboardPage.addTask(tasks.edgeCases.sqlInjection);

      // Task musí být viditelný jako text
      await dashboardPage.assertTaskVisible("'; DROP TABLE tasks");

      // Ověř, že tabulka tasks stále existuje (nové přidání proběhne bez chyby)
      await dashboardPage.addTask('Ověření existence tabulky po SQL injection');
      await dashboardPage.assertTaskVisible('Ověření existence tabulky');
      await assertNoPhpError(dashboardPage.page);
    });

    /**
     * TASK-ADD-08: Speciální znaky a diakritika.
     * Task s apostrofy, uvozovkami, ampersandem a lomítky musí být správně uložen.
     */
    test('TASK-ADD-08: Speciální znaky a diakritika jsou správně uloženy a zobrazeny', async ({ dashboardPage }) => {
      await dashboardPage.addTask(tasks.edgeCases.specialChars);

      await dashboardPage.assertTaskVisible('Úkol');
      await dashboardPage.assertTaskVisible('důležitý');
      await assertNoPhpError(dashboardPage.page);
    });

  });

  test.describe('Smazání úkolu', () => {

    /**
     * TASK-DEL-01: Úspěšné smazání tasku.
     * Kliknutí "Odstranit", potvrzení dialogu → task zmizí ze seznamu.
     */
    test('TASK-DEL-01: Úspěšné smazání tasku po potvrzení dialogu', async ({ dashboardPage }) => {
      const taskText = 'Task pro smazání DEL-01';

      // Nejprve přidej task
      await dashboardPage.addTask(taskText);
      await dashboardPage.assertTaskVisible(taskText);

      // Smaž task (přijme dialog)
      await dashboardPage.deleteTask(taskText);

      await dashboardPage.assertTaskNotVisible(taskText);
    });

    /**
     * TASK-DEL-02: Zrušení smazání tasku.
     * Kliknutí "Odstranit", dismiss dialogu → task zůstane v seznamu.
     */
    test('TASK-DEL-02: Zrušení smazání — task zůstane v seznamu po odmítnutí dialogu', async ({ dashboardPage }) => {
      const taskText = 'Task pro zrušení DEL-02';

      await dashboardPage.addTask(taskText);
      await dashboardPage.assertTaskVisible(taskText);

      // Dismiss dialog — task nesmí být smazán
      await dashboardPage.cancelDeleteTask(taskText);

      await dashboardPage.assertTaskVisible(taskText);
    });

    /**
     * TASK-DEL-03: IDOR test — User A se pokusí smazat task User B.
     * Použití dvou oddělených browser contexts pro izolaci sessions.
     * Aplikace musí tiše ignorovat neautorizovaný delete (WHERE user_id = ?).
     */
    test('TASK-DEL-03: IDOR — User A nemůže smazat tasky User B', async ({ browser }) => {
      // Context pro User A (validUser)
      const contextA = await browser.newContext();
      const pageA = await contextA.newPage();

      // Context pro User B
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();

      try {
        // Přihlásit User B a zjistit ID jeho tasku
        const loginPageB = new LoginPage(pageB);
        await loginPageB.goto();
        await loginPageB.login(users.userB.email, users.userB.password);
        await pageB.waitForURL(/system\.php/, { timeout: 10000 });

        // Přidat task za User B a zjistit jeho ID z URL
        const dashboardB = new DashboardPage(pageB);
        const taskTextB = 'IDOR test task User B';
        await dashboardB.addTask(taskTextB);

        // Získat ID tasku User B z DOM (href atribut delete linku)
        // Použijeme .first() protože strict mode zabrání selhání při více matchích
        const deleteHref = await pageB.locator('.task-item', { hasText: taskTextB })
          .first()
          .getByRole('link', { name: 'Odstranit' })
          .getAttribute('href');

        const taskIdMatch = deleteHref?.match(/\?delete=(\d+)/);
        const userBTaskId = taskIdMatch ? taskIdMatch[1] : '99';

        // Přihlásit User A
        const loginPageA = new LoginPage(pageA);
        await loginPageA.goto();
        await loginPageA.login(users.validUser.email, users.validUser.password);
        await pageA.waitForURL(/system\.php/, { timeout: 10000 });

        // User A se pokusí smazat task User B přes přímou URL
        await pageA.goto(`system.php?delete=${userBTaskId}`);
        await pageA.waitForLoadState('domcontentloaded');

        // Žádná PHP chyba nesmí nastat
        await assertNoPhpError(pageA);

        // Ověřit, že task User B stále existuje (přihlásit se zpět jako User B)
        await pageB.reload();
        await pageB.waitForLoadState('domcontentloaded');
        const dashboardBAfter = new DashboardPage(pageB);
        // Použijeme first() pro případ, že je stejný task přidán vícekrát
        const taskLocator = pageB.locator('.task-item', { hasText: taskTextB }).first();
        await expect(taskLocator).toBeVisible({ timeout: 5000 });

      } finally {
        await contextA.close();
        await contextB.close();
      }
    });

    /**
     * TASK-DEL-04: Smazání neexistujícího ID.
     * URL ?delete=99999 musí přesměrovat bez PHP chyby.
     */
    test('TASK-DEL-04: Pokus o smazání neexistujícího ID nepůsobí chybu', async ({ loggedInPage }) => {
      await loggedInPage.goto('system.php?delete=99999');
      await loggedInPage.waitForURL(/system\.php/, { timeout: 5000 });

      await assertNoPhpError(loggedInPage);
    });

    /**
     * TASK-DEL-05: SQL injection přes GET parametr ?delete=.
     * URL ?delete=1+OR+1=1 musí být zpracována bezpečně.
     * Aplikace používá prepared statements — injection musí selhat.
     */
    test('TASK-DEL-05: SQL injection přes GET delete parametr nezpůsobí chybu', async ({ loggedInPage }) => {
      const dashboard = new DashboardPage(loggedInPage);

      // Přidej referenční task
      await dashboard.goto();
      const referenceTask = `Reference task DEL-05 ${Date.now()}`;
      await dashboard.addTask(referenceTask);
      await dashboard.assertTaskVisible(referenceTask);

      // Pokus o SQL injection přes GET parametr
      // PHP DELETE query: DELETE FROM tasks WHERE id = ? AND user_id = ?
      // Prepared statement zabrání injekci — PDO přijme nevalidní hodnotu, smaže 0 řádků
      // page.goto() posílá session cookies z browser contextu
      // PHP pak redirectuje header("Location: system.php") — Playwright toto sleduje
      // page.goto() s default waitUntil: 'load' — sleduje i PHP redirecty (302)
      await loggedInPage.goto('http://localhost/test/system.php?delete=1%2BOR%2B1%3D1');

      // Po PHP redirect (header Location: system.php) jsme na system.php bez query stringu
      // Playwright waitUntil:'load' (default) počká na finální stránku po všech redirectech
      await loggedInPage.waitForLoadState('load');
      const currentURL = loggedInPage.url();

      // Stránka nesmí zobrazit PHP chybu
      const pageContent = await loggedInPage.content();
      expect(pageContent, 'Stránka nesmí obsahovat Fatal error').not.toContain('Fatal error');
      expect(pageContent, 'Stránka nesmí obsahovat Parse error').not.toContain('Parse error');
      // URL musí být buď system.php nebo login.php
      expect(currentURL, 'URL musí být system.php nebo login.php').toMatch(/system\.php|login\.php/);

      // Pokud jsme na system.php, ověříme funkčnost tabulky tasks
      if (currentURL.includes('system.php') && !currentURL.includes('delete=')) {
        const verifyTask = `Ověření post SQL injection DEL-05 ${Date.now()}`;
        await dashboard.addTask(verifyTask);
        await dashboard.assertTaskVisible(verifyTask);
      }
    });

  });

  test.describe('Zobrazení úkolů', () => {

    /**
     * TASK-DISP-01: Prázdný stav — nový uživatel bez tasků.
     * Musí zobrazit text "Zatím žádné úkoly. Zkuste nějaký přidat!"
     */
    test('TASK-DISP-01: Nový uživatel bez tasků vidí zprávu o prázdném stavu', async ({ browser }) => {
      // Registrujeme nového unikátního uživatele
      const newEmail = generateUniqueEmail('disp01');
      const context = await browser.newContext();
      const page = await context.newPage();

      try {
        // Registrace
        await page.goto('http://localhost/test/register.php');
        await page.getByPlaceholder('Jméno').fill('Prázdný');
        await page.getByPlaceholder('Příjmení').fill('Uživatel');
        await page.getByPlaceholder('Email').fill(newEmail);
        await page.getByPlaceholder('Heslo').fill('HesloTest123');
        await page.getByRole('button', { name: 'Vytvořit účet' }).click();

        // Přihlášení
        await page.goto('http://localhost/test/login.php');
        await page.getByPlaceholder('Email').fill(newEmail);
        await page.getByPlaceholder('Heslo').fill('HesloTest123');
        await page.getByRole('button', { name: 'Vstoupit' }).click();
        await page.waitForURL(/system\.php/, { timeout: 10000 });

        const dashboardPage = new DashboardPage(page);
        await dashboardPage.assertEmptyState();

      } finally {
        await context.close();
      }
    });

    /**
     * TASK-DISP-02: Izolace dat — User A vidí jen své tasky.
     * User A nesmí vidět tasky User B.
     */
    test('TASK-DISP-02: Uživatel vidí pouze své vlastní tasky', async ({ browser }) => {
      // Context pro User A
      const contextA = await browser.newContext();
      const pageA = await contextA.newPage();

      // Context pro User B
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();

      try {
        // Přihlásit User B a přidat unikátní task
        const loginPageB = new LoginPage(pageB);
        await loginPageB.goto();
        await loginPageB.login(users.userB.email, users.userB.password);
        await pageB.waitForURL(/system\.php/, { timeout: 10000 });

        const userBTaskText = `Privátní task User B - ${Date.now()}`;
        const dashboardB = new DashboardPage(pageB);
        await dashboardB.addTask(userBTaskText);

        // Přihlásit User A
        const loginPageA = new LoginPage(pageA);
        await loginPageA.goto();
        await loginPageA.login(users.validUser.email, users.validUser.password);
        await pageA.waitForURL(/system\.php/, { timeout: 10000 });

        // User A nesmí vidět task User B
        const dashboardA = new DashboardPage(pageA);
        await dashboardA.assertTaskNotVisible(userBTaskText);

      } finally {
        await contextA.close();
        await contextB.close();
      }
    });

    /**
     * TASK-DISP-03: Pořadí tasků — nejnovější první.
     * Přidej 3 úkoly, ověř pořadí: Třetí, Druhý, První.
     */
    test('TASK-DISP-03: Tasky jsou zobrazeny v pořadí nejnovější první', async ({ dashboardPage }) => {
      // Použij unikátní suffix aby nedošlo ke kolizi s tasky z jiných testů
      const ts = Date.now();
      const prvniText = `První-${ts}`;
      const druhyText = `Druhý-${ts}`;
      const tretiText = `Třetí-${ts}`;

      await dashboardPage.addTask(prvniText);
      // Krátká pauza pro zajištění různých created_at timestamps
      await dashboardPage.page.waitForTimeout(1100);
      await dashboardPage.addTask(druhyText);
      await dashboardPage.page.waitForTimeout(1100);
      await dashboardPage.addTask(tretiText);

      // Očekávané pořadí (ORDER BY created_at DESC): Třetí, Druhý, První
      const taskItems = dashboardPage.page.locator('.task-item span');
      const allTexts = await taskItems.allTextContents();

      // Najdi indexy přidaných tasků
      const tretiIndex = allTexts.indexOf(tretiText);
      const druhyIndex = allTexts.indexOf(druhyText);
      const prvniIndex = allTexts.indexOf(prvniText);

      expect(tretiIndex, `"${tretiText}" by měl být před "${druhyText}"`).toBeGreaterThanOrEqual(0);
      expect(druhyIndex, `"${druhyText}" by měl být nalezen`).toBeGreaterThanOrEqual(0);
      expect(prvniIndex, `"${prvniText}" by měl být nalezen`).toBeGreaterThanOrEqual(0);

      expect(tretiIndex, 'Třetí task by měl být před Druhým').toBeLessThan(druhyIndex);
      expect(druhyIndex, 'Druhý task by měl být před Prvním').toBeLessThan(prvniIndex);
    });

  });

});
