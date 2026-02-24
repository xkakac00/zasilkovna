import { test, expect } from '../../../fixtures/auth.fixture';
import { LoginPage } from '../../../pages/LoginPage';
import { DashboardPage } from '../../../pages/DashboardPage';
import users from '../../../data/users.json';

/**
 * logout.spec.ts — Testovací scénáře pro odhlášení (logout.php)
 *
 * Pokrývá: LOGOUT-01, LOGOUT-02
 */
test.describe('Odhlášení (logout.php)', () => {

  /**
   * LOGOUT-01: Odhlášení přihlášeného uživatele.
   * Kliknutí na "Odhlásit se" musí přesměrovat na login.php.
   */
  test('LOGOUT-01: Odhlášení přihlášeného uživatele přesměruje na login.php', async ({ loggedInPage }) => {
    const dashboardPage = new DashboardPage(loggedInPage);
    const loginPage = new LoginPage(loggedInPage);

    await dashboardPage.assertOnDashboard();
    await dashboardPage.logout();

    await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });
    await loginPage.assertFormVisible();
  });

  /**
   * LOGOUT-01 (rozšíření): Po odhlášení nelze přistoupit na dashboard bez opětovného přihlášení.
   */
  test('LOGOUT-01 (post-logout): Po odhlášení je system.php nedostupný bez přihlášení', async ({ loggedInPage }) => {
    const dashboardPage = new DashboardPage(loggedInPage);

    // Odhlásíme se
    await dashboardPage.logout();
    await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });

    // Pokus o přímý přístup na dashboard
    await loggedInPage.goto('system.php');
    await expect(loggedInPage).toHaveURL(/login\.php/, { timeout: 5000 });
  });

  /**
   * LOGOUT-02: Přímý přístup na logout.php bez aktivní session.
   * Nesmí způsobit chybu, musí přesměrovat na login.php.
   */
  test('LOGOUT-02: Přímý přístup na logout.php bez session přesměruje na login.php bez chyby', async ({ page }) => {
    const loginPage = new LoginPage(page);

    // Přistoupíme na logout.php bez jakékoliv session
    await page.goto('logout.php');

    await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });
    await loginPage.assertFormVisible();

    // Ověří, že stránka neobsahuje chybové hlášky
    const content = await page.content();
    expect(content).not.toContain('Fatal error');
    expect(content).not.toContain('Warning:');
  });

  /**
   * Ověří, že po odhlášení a opětovném přihlášení funguje session správně.
   */
  test('Session je správně obnovena po opětovném přihlášení', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    // Přihlásit
    await loginPage.goto();
    await loginPage.login(users.validUser.email, users.validUser.password);
    await dashboardPage.assertOnDashboard();

    // Odhlásit
    await dashboardPage.logout();
    await expect(page).toHaveURL(/login\.php/, { timeout: 5000 });

    // Znovu přihlásit
    await loginPage.login(users.validUser.email, users.validUser.password);
    await dashboardPage.assertOnDashboard();
    await dashboardPage.assertWelcomeMessage(users.validUser.firstName);
  });

});
