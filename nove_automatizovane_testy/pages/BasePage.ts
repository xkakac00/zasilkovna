import { Page, Locator, expect } from '@playwright/test';

/**
 * BasePage — základ pro všechny Page Object třídy.
 * Poskytuje sdílené utility metody, self-healing selector strategie
 * a standardní assertion helpers.
 */
export abstract class BasePage {
  readonly page: Page;

  /** Výchozí timeout pro čekání na elementy (ms) */
  protected readonly DEFAULT_TIMEOUT = 5000;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Naviguje na zadanou URL (relativní k baseURL).
   */
  async navigate(path: string): Promise<void> {
    await this.page.goto(path);
  }

  /**
   * Čeká na URL s podporou partial match.
   */
  async waitForURL(urlPattern: string | RegExp): Promise<void> {
    await this.page.waitForURL(urlPattern, { timeout: 10000 });
  }

  /**
   * Získá aktuální URL stránky.
   */
  getCurrentURL(): string {
    return this.page.url();
  }

  /**
   * Ověří, že aktuální URL obsahuje zadaný řetězec.
   */
  async assertURLContains(substring: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(substring));
  }

  /**
   * Self-healing helper: zkusí první selektor, pokud selže, použije fallback.
   * Umožňuje odolnost vůči drobným změnám DOM struktury.
   */
  protected async getLocatorWithFallback(
    primaryLocator: Locator,
    fallbackLocator: Locator,
    timeout = this.DEFAULT_TIMEOUT
  ): Promise<Locator> {
    try {
      await primaryLocator.waitFor({ state: 'visible', timeout });
      return primaryLocator;
    } catch {
      await fallbackLocator.waitFor({ state: 'visible', timeout });
      return fallbackLocator;
    }
  }

  /**
   * Bezpečné vyplnění inputu — čeká na viditelnost a teprve pak vyplní.
   */
  protected async safeFill(locator: Locator, value: string): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout: this.DEFAULT_TIMEOUT });
    await locator.fill(value);
  }

  /**
   * Bezpečný click — čeká na viditelnost a klikatelnost.
   */
  protected async safeClick(locator: Locator): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout: this.DEFAULT_TIMEOUT });
    await locator.click();
  }

  /**
   * Ověří, že element je viditelný na stránce.
   */
  async assertVisible(locator: Locator, description?: string): Promise<void> {
    await expect(locator, description).toBeVisible({ timeout: this.DEFAULT_TIMEOUT });
  }

  /**
   * Ověří, že element není viditelný na stránce.
   */
  async assertNotVisible(locator: Locator, description?: string): Promise<void> {
    await expect(locator, description).not.toBeVisible({ timeout: this.DEFAULT_TIMEOUT });
  }

  /**
   * Ověří text elementu.
   */
  async assertText(locator: Locator, expectedText: string): Promise<void> {
    await expect(locator).toHaveText(expectedText, { timeout: this.DEFAULT_TIMEOUT });
  }

  /**
   * Ověří, že element obsahuje text.
   */
  async assertContainsText(locator: Locator, expectedText: string): Promise<void> {
    await expect(locator).toContainText(expectedText, { timeout: this.DEFAULT_TIMEOUT });
  }

  /**
   * Ověří title stránky.
   */
  async assertTitle(expectedTitle: string): Promise<void> {
    await expect(this.page).toHaveTitle(expectedTitle, { timeout: this.DEFAULT_TIMEOUT });
  }

  /**
   * Odstraní atribut 'required' z elementu (pro testování serverové validace).
   */
  async removeRequiredAttribute(selector: string): Promise<void> {
    await this.page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (el) {
        el.removeAttribute('required');
      }
    }, selector);
  }

  /**
   * Ověří, že element je invalid podle HTML5 Constraint Validation API.
   */
  async assertInputInvalid(selector: string): Promise<boolean> {
    return await this.page.evaluate((sel) => {
      const el = document.querySelector(sel) as HTMLInputElement | null;
      return el ? !el.validity.valid : false;
    }, selector);
  }

  /**
   * Čeká na síťový response pro danou URL pattern.
   */
  async waitForResponse(urlPattern: string | RegExp): Promise<void> {
    await this.page.waitForResponse(urlPattern, { timeout: 10000 });
  }
}
