import { test, expect } from '../../../fixtures/auth.fixture';
import { LoginPage } from '../../../pages/LoginPage';
import { DashboardPage } from '../../../pages/DashboardPage';
import users from '../../../data/users.json';

/**
 * login.spec.ts — Testovací scénáře pro přihlášení (login.php)
 *
 * Pokrývá: LOGIN-01 až LOGIN-06, SEC-AUTH-01, SEC-AUTH-02
 */
test.describe('Přihlášení (login.php)', () => {

  test.describe('Positive scénáře', () => {

    /**
     * LOGIN-01: Úspěšné přihlášení s validními údaji.
     * Očekává redirect na system.php a zobrazení "Vítej," v headingu.
     */
    test('LOGIN-01: Úspěšné přihlášení přesměruje na dashboard', async ({ page }) => {
      const loginPage = new LoginPage(page);
      const dashboardPage = new DashboardPage(page);

      await loginPage.goto();
      await loginPage.login(users.validUser.email, users.validUser.password);

      await dashboardPage.assertOnDashboard();
      await dashboardPage.assertWelcomeMessage(users.validUser.firstName);
    });

  });

  test.describe('Negative scénáře — serverová validace', () => {

    /**
     * LOGIN-02: Špatné heslo pro existující email.
     * Musí zobrazit "Špatné údaje!" bez přesměrování.
     */
    test('LOGIN-02: Špatné heslo zobrazí chybovou zprávu', async ({ loginPage }) => {
      await loginPage.login(users.validUser.email, 'SpatneHeslo999');

      await loginPage.assertLoginError();
      await loginPage.assertOnLoginPage();
    });

    /**
     * LOGIN-03: Neregistrovaný email.
     * Aplikace musí zobrazit stejnou chybu jako pro špatné heslo
     * (user enumeration protection — nelze poznat, zda email existuje).
     */
    test('LOGIN-03: Neregistrovaný email zobrazí stejnou chybovou zprávu (user enumeration protection)', async ({ loginPage }) => {
      await loginPage.login('neexistuje@priklad.cz', 'JakekoliHeslo1');

      await loginPage.assertLoginError();
      await loginPage.assertOnLoginPage();
    });

  });

  test.describe('HTML5 validace — client-side', () => {

    /**
     * LOGIN-04: Prázdný email — HTML5 required validace zabrání odeslání.
     */
    test('LOGIN-04: Prázdný email — HTML5 validace zabrání odeslání', async ({ loginPage }) => {
      await loginPage.fillPassword(users.validUser.password);
      await loginPage.clickSubmit();

      await loginPage.assertEmailInvalid();
      await loginPage.assertOnLoginPage();
    });

    /**
     * LOGIN-05: Prázdné heslo — HTML5 required validace zabrání odeslání.
     */
    test('LOGIN-05: Prázdné heslo — HTML5 validace zabrání odeslání', async ({ loginPage }) => {
      await loginPage.fillEmail(users.validUser.email);
      await loginPage.clickSubmit();

      await loginPage.assertPasswordInvalid();
      await loginPage.assertOnLoginPage();
    });

    /**
     * LOGIN-06: Obě pole prázdná — HTML5 validace prvního pole (email).
     */
    test('LOGIN-06: Obě pole prázdná — HTML5 validace prvního pole', async ({ loginPage }) => {
      await loginPage.clickSubmit();

      await loginPage.assertEmailInvalid();
      await loginPage.assertOnLoginPage();
    });

  });

  test.describe('Data-driven: Špatné přihlašovací údaje', () => {

    /**
     * Parametrizovaný test pro více kombinací nevalidních přihlašovacích údajů.
     * Všechny musí zobrazit "Špatné údaje!" bez přesměrování.
     */
    for (const testCase of users.invalidCredentials) {
      test(`Nevalidní přihlášení: ${testCase.description}`, async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();

        await loginPage.login(testCase.email, testCase.password);

        await loginPage.assertLoginError();
        await loginPage.assertOnLoginPage();
      });
    }

  });

  test.describe('Bezpečnostní testy', () => {

    /**
     * SEC-AUTH-01: Přímý přístup na system.php bez session.
     * Musí přesměrovat na login.php.
     */
    test('SEC-AUTH-01: Přímý přístup na system.php bez session přesměruje na login.php', async ({ page }) => {
      await page.goto('system.php');

      await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
      const loginPage = new LoginPage(page);
      await loginPage.assertFormVisible();
    });

    /**
     * SEC-AUTH-02: Podvržené PHPSESSID cookie.
     * Fiktivní session ID nesmí umožnit přístup na system.php.
     */
    test('SEC-AUTH-02: Podvržené PHPSESSID cookie neposkytne přístup na dashboard', async ({ context, page }) => {
      // Nastav fiktivní cookie před navigací
      // Playwright addCookies vyžaduje buď url nebo domain+path
      await context.addCookies([
        {
          name: 'PHPSESSID',
          value: 'fake_session_id_abc123xyz',
          domain: 'localhost',
          path: '/',
        },
      ]);

      await page.goto('system.php');

      await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
      const loginPage = new LoginPage(page);
      await loginPage.assertFormVisible();
    });

  });

});
