import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * LoginPage — Page Object pro login.php
 *
 * Selektory jsou primárně přes placeholder a role, protože aplikace
 * nepoužívá data-testid ani explicitní ARIA labels.
 */
export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly registerLink: Locator;
  readonly pageHeading: Locator;

  constructor(page: Page) {
    super(page);
    // Primární selektory přes placeholder
    this.emailInput = page.getByPlaceholder('Email');
    this.passwordInput = page.getByPlaceholder('Heslo');
    this.submitButton = page.getByRole('button', { name: 'Vstoupit' });
    // Chybová zpráva je v <div class='error'>
    this.errorMessage = page.locator('.error');
    this.registerLink = page.getByRole('link', { name: 'Registrace' });
    this.pageHeading = page.getByRole('heading', { name: 'Přihlášení' });
  }

  /**
   * Naviguje na login.php.
   */
  async goto(): Promise<void> {
    await this.navigate('login.php');
    await this.pageHeading.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Vyplní přihlašovací formulář a odešle jej.
   */
  async login(email: string, password: string): Promise<void> {
    await this.safeFill(this.emailInput, email);
    await this.safeFill(this.passwordInput, password);
    await this.safeClick(this.submitButton);
  }

  /**
   * Vyplní pouze email (pro testy s prázdným heslem).
   */
  async fillEmail(email: string): Promise<void> {
    await this.safeFill(this.emailInput, email);
  }

  /**
   * Vyplní pouze heslo (pro testy s prázdným emailem).
   */
  async fillPassword(password: string): Promise<void> {
    await this.safeFill(this.passwordInput, password);
  }

  /**
   * Klikne na tlačítko submit bez vyplnění dat.
   */
  async clickSubmit(): Promise<void> {
    await this.safeClick(this.submitButton);
  }

  /**
   * Ověří, že je zobrazena chybová zpráva "Špatné údaje!".
   */
  async assertLoginError(): Promise<void> {
    await this.assertVisible(this.errorMessage, 'Chybová zpráva přihlášení');
    await this.assertContainsText(this.errorMessage, 'Špatné údaje!');
  }

  /**
   * Ověří, že chybová zpráva není zobrazena.
   */
  async assertNoError(): Promise<void> {
    await this.assertNotVisible(this.errorMessage, 'Chybová zpráva by neměla být viditelná');
  }

  /**
   * Ověří, že stránka je login.php (tzn. nedošlo k přesměrování).
   */
  async assertOnLoginPage(): Promise<void> {
    await this.assertURLContains('login.php');
    await this.assertVisible(this.pageHeading);
  }

  /**
   * Ověří, že login formulář je přítomen a viditelný.
   */
  async assertFormVisible(): Promise<void> {
    await this.assertVisible(this.emailInput);
    await this.assertVisible(this.passwordInput);
    await this.assertVisible(this.submitButton);
  }

  /**
   * Ověří HTML5 nativní validaci pro email input (prázdný nebo nevalidní).
   */
  async assertEmailInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('input[type="email"]');
    expect(isInvalid, 'Email input by měl být invalid').toBe(true);
  }

  /**
   * Ověří HTML5 nativní validaci pro password input.
   */
  async assertPasswordInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('input[type="password"]');
    expect(isInvalid, 'Password input by měl být invalid').toBe(true);
  }

  /**
   * Klikne na odkaz "Registrace".
   */
  async clickRegisterLink(): Promise<void> {
    await this.safeClick(this.registerLink);
    await this.waitForURL(/register\.php/);
  }
}
