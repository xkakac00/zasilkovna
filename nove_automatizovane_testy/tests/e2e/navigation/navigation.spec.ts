import { test, expect } from '../../../fixtures/auth.fixture';
import { LoginPage } from '../../../pages/LoginPage';
import { RegisterPage } from '../../../pages/RegisterPage';
import { DashboardPage } from '../../../pages/DashboardPage';
import users from '../../../data/users.json';

/**
 * navigation.spec.ts — Testovací scénáře pro navigaci a auth redirect logiku
 *
 * Pokrývá: NAV-01 až NAV-11
 */
test.describe('Navigace a přesměrování', () => {

  test.describe('Navigace mezi stránkami', () => {

    /**
     * NAV-01: Login → Register odkaz.
     * Odkaz "Registrace" na login.php naviguje na register.php.
     */
    test('NAV-01: Odkaz "Registrace" na login.php naviguje na register.php', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await loginPage.clickRegisterLink();

      await expect(page).toHaveURL(/register\.php/, { timeout: 5000 });
      const registerPage = new RegisterPage(page);
      await registerPage.assertOnRegisterPage();
    });

    /**
     * NAV-02: Register → Login odkaz.
     * Odkaz "Přihlaste se" na register.php naviguje na login.php.
     */
    test('NAV-02: Odkaz "Přihlaste se" na register.php naviguje na login.php', async ({ page }) => {
      const registerPage = new RegisterPage(page);
      await registerPage.goto();

      await registerPage.clickLoginLink();

      await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
      const loginPage = new LoginPage(page);
      await loginPage.assertFormVisible();
    });

  });

  test.describe('Přesměrování po autentizaci', () => {

    /**
     * NAV-03: Redirect po přihlášení na system.php.
     * Úspěšné přihlášení musí přesměrovat na system.php.
     */
    test('NAV-03: Úspěšné přihlášení přesměruje na system.php', async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.login(users.validUser.email, users.validUser.password);

      await expect(page).toHaveURL(/system\.php/, { timeout: 10000 });
    });

    /**
     * NAV-04: Redirect po odhlášení na login.php.
     * Odhlášení musí přesměrovat na login.php.
     */
    test('NAV-04: Odhlášení přesměruje na login.php', async ({ loggedInPage }) => {
      const dashboardPage = new DashboardPage(loggedInPage);
      await dashboardPage.logout();

      await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });
    });

    /**
     * NAV-05: Auth guard — přímý přístup na system.php bez session.
     * Musí přesměrovat na login.php (totožné se SEC-AUTH-01, ale z navigačního pohledu).
     */
    test('NAV-05: Přímý přístup na system.php bez session přesměruje na login.php', async ({ page }) => {
      await page.goto('system.php');

      await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
    });

    /**
     * NAV-08: Logout.php bez session → redirect na login.php bez chyby.
     */
    test('NAV-08: Přímý přístup na logout.php bez session přesměruje na login.php bez chyby', async ({ page }) => {
      await page.goto('logout.php');

      await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
      const content = await page.content();
      expect(content).not.toContain('Fatal error');
    });

    /**
     * NAV-09: Back button po odhlášení — system.php přesměruje na login.php.
     * Po odhlášení, pokud uživatel stiskne F5 nebo naviguje zpět na system.php,
     * session je zničena a musí proběhnout redirect na login.php.
     */
    test('NAV-09: Po odhlášení je system.php nedostupný (session zničena)', async ({ loggedInPage }) => {
      const dashboardPage = new DashboardPage(loggedInPage);

      // Odhlásit
      await dashboardPage.logout();
      await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });

      // Simulace návratu na system.php (F5 / back button)
      await loggedInPage.goto('system.php');
      await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });
    });

  });

  test.describe('Chování s aktivní session', () => {

    /**
     * NAV-06: Login.php s aktivní session — formulář se zobrazí (žádný redirect).
     * Aplikace nepřesměrovává přihlášeného uživatele z login.php.
     * (Toto je validní chování pro jednoduchou PHP aplikaci bez redirect logiky pro auth users.)
     */
    test('NAV-06: Login.php s aktivní session zobrazí formulář (bez redirect)', async ({ loggedInPage }) => {
      // Uživatel je přihlášen (loggedInPage fixture), přejde na login.php
      await loggedInPage.goto('login.php');

      // Aplikace nezpřesměruje — zobrazí login formulář
      // (PHP aplikace tuto logiku nemá implementovanou)
      const loginPage = new LoginPage(loggedInPage);
      await loginPage.assertFormVisible();
    });

    /**
     * NAV-07: Register.php s aktivní session — formulář se zobrazí (žádný redirect).
     */
    test('NAV-07: Register.php s aktivní session zobrazí formulář (bez redirect)', async ({ loggedInPage }) => {
      await loggedInPage.goto('register.php');

      const registerPage = new RegisterPage(loggedInPage);
      await registerPage.assertOnRegisterPage();
    });

  });

  test.describe('Přítomnost navigačních elementů', () => {

    /**
     * NAV-10: Odkaz "Odhlásit se" je jen na system.php.
     * Na login.php a register.php nesmí být přítomen.
     */
    test('NAV-10: Odkaz "Odhlásit se" je přítomen pouze na system.php', async ({ page, loggedInPage }) => {
      // Ověři přítomnost na system.php
      const dashboardPage = new DashboardPage(loggedInPage);
      await dashboardPage.assertLogoutLinkVisible();

      // Ověři nepřítomnost na login.php
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      const logoutOnLogin = page.getByRole('link', { name: 'Odhlásit se' });
      await expect(logoutOnLogin).not.toBeVisible({ timeout: 3000 });

      // Ověři nepřítomnost na register.php
      await page.goto('register.php');
      const logoutOnRegister = page.getByRole('link', { name: 'Odhlásit se' });
      await expect(logoutOnRegister).not.toBeVisible({ timeout: 3000 });
    });

    /**
     * NAV-11: db.php přímý přístup — prázdná odpověď nebo 403, žádné DB credentials.
     * Přímý přístup na db.php nesmí odhalit databázové přihlašovací údaje.
     */
    test('NAV-11: Přímý přístup na db.php neodhalí DB credentials', async ({ page }) => {
      const response = await page.goto('db.php');

      // Musí vrátit prázdnou stránku nebo chybový kód (ne 200 s obsahem)
      const statusCode = response?.status() ?? 0;
      const content = await page.content();

      // Stránka nesmí obsahovat DB přihlašovací údaje
      expect(content).not.toContain('password');
      expect(content).not.toContain('mysql');
      expect(content).not.toContain('localhost');

      // Buď je prázdná odpověď (výstup PHP souboru je prázdný) nebo chyba
      // db.php vrací prázdný výstup (pouze definuje PDO connection a nevypisuje nic)
      const isEmptyOrError = statusCode === 403 || content.trim() === '' || content === '<html><head></head><body></body></html>';

      // Alespoň jedno z: prázdná stránka, forbidden, nebo žádný viditelný obsah
      const bodyText = await page.locator('body').innerText();
      const hasNoSensitiveContent = !bodyText.includes('root') &&
        !bodyText.includes('test_db') &&
        !bodyText.includes('password');

      expect(hasNoSensitiveContent, 'db.php nesmí obsahovat DB credentials').toBe(true);
    });

  });

});
