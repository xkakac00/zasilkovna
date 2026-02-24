import { test as base, Page, BrowserContext } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import users from '../data/users.json';

/**
 * auth.fixture.ts — Playwright fixtures pro sdílený autentizační stav.
 *
 * Poskytuje:
 * - `loggedInPage`: Page přihlášená jako validUser (platny@example.com)
 * - `dashboardPage`: DashboardPage instance pro přihlášeného uživatele
 * - `loggedInContext`: BrowserContext s platnou session
 * - `loginPage`: LoginPage instance (bez přihlášení)
 */

/** Typy pro custom fixtures */
type AuthFixtures = {
  loggedInPage: Page;
  dashboardPage: DashboardPage;
  loggedInContext: BrowserContext;
  loginPage: LoginPage;
};

/**
 * Rozšířená test instance se sdílenými auth fixtures.
 * Importuj tento `test` místo standardního z @playwright/test.
 */
export const test = base.extend<AuthFixtures>({
  /**
   * Fixture: přihlášená Page jako validUser.
   * Přihlásí uživatele přes UI, cache session pro rychlost.
   */
  loggedInPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(users.validUser.email, users.validUser.password);
    await page.waitForURL(/system\.php/, { timeout: 10000 });

    await use(page);
  },

  /**
   * Fixture: DashboardPage pro přihlášeného uživatele.
   * Automaticky přihlásí a naviguje na dashboard.
   */
  dashboardPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(users.validUser.email, users.validUser.password);
    await page.waitForURL(/system\.php/, { timeout: 10000 });

    const dashboard = new DashboardPage(page);
    await use(dashboard);
  },

  /**
   * Fixture: BrowserContext s aktivní session validUser.
   * Použití pro testy vyžadující manipulaci s kontextem (cookies, IDOR).
   */
  loggedInContext: async ({ context, page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(users.validUser.email, users.validUser.password);
    await page.waitForURL(/system\.php/, { timeout: 10000 });

    await use(context);
  },

  /**
   * Fixture: LoginPage instance (bez přihlášení).
   * Naviguje na login.php automaticky.
   */
  loginPage: async ({ page }, use) => {
    const loginPageObj = new LoginPage(page);
    await loginPageObj.goto();
    await use(loginPageObj);
  },
});

export { expect } from '@playwright/test';
