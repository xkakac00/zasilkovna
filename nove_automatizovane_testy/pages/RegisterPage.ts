import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * RegisterPage — Page Object pro register.php
 *
 * Zprávy o úspěchu/chybě jsou v <p style='color:green/red'>,
 * nikoliv ve třídě jako na login.php — různé selektory.
 */
export class RegisterPage extends BasePage {
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly successMessage: Locator;
  readonly errorMessage: Locator;
  readonly loginLink: Locator;
  readonly pageHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.firstNameInput = page.getByPlaceholder('Jméno');
    this.lastNameInput = page.getByPlaceholder('Příjmení');
    this.emailInput = page.getByPlaceholder('Email');
    this.passwordInput = page.getByPlaceholder('Heslo');
    this.submitButton = page.getByRole('button', { name: 'Vytvořit účet' });
    // Úspěšná zpráva: <p style='color:green;'>Registrace úspěšná!</p>
    this.successMessage = page.locator('p[style*="color:green"]');
    // Chybová zpráva: <p style='color:red;'>Chyba: Email již existuje.</p>
    this.errorMessage = page.locator('p[style*="color:red"]');
    this.loginLink = page.getByRole('link', { name: 'Přihlaste se' });
    this.pageHeading = page.getByRole('heading', { name: 'Registrace' });
  }

  /**
   * Naviguje na register.php.
   */
  async goto(): Promise<void> {
    await this.navigate('register.php');
    await this.pageHeading.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Vyplní kompletní registrační formulář a odešle jej.
   */
  async register(
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ): Promise<void> {
    await this.safeFill(this.firstNameInput, firstName);
    await this.safeFill(this.lastNameInput, lastName);
    await this.safeFill(this.emailInput, email);
    await this.safeFill(this.passwordInput, password);
    await this.safeClick(this.submitButton);
  }

  /**
   * Vyplní pouze zadaná pole (pro testování validace s prázdnými poli).
   */
  async fillPartial(fields: {
    firstName?: string;
    lastName?: string;
    email?: string;
    password?: string;
  }): Promise<void> {
    if (fields.firstName !== undefined) {
      await this.safeFill(this.firstNameInput, fields.firstName);
    }
    if (fields.lastName !== undefined) {
      await this.safeFill(this.lastNameInput, fields.lastName);
    }
    if (fields.email !== undefined) {
      await this.safeFill(this.emailInput, fields.email);
    }
    if (fields.password !== undefined) {
      await this.safeFill(this.passwordInput, fields.password);
    }
  }

  /**
   * Klikne na submit bez předchozího vyplnění.
   */
  async clickSubmit(): Promise<void> {
    await this.safeClick(this.submitButton);
  }

  /**
   * Ověří zobrazení zelené zprávy "Registrace úspěšná!".
   */
  async assertRegistrationSuccess(): Promise<void> {
    await this.assertVisible(this.successMessage, 'Zpráva o úspěšné registraci');
    await this.assertContainsText(this.successMessage, 'Registrace úspěšná!');
  }

  /**
   * Ověří zobrazení červené zprávy "Chyba: Email již existuje.".
   */
  async assertDuplicateEmailError(): Promise<void> {
    await this.assertVisible(this.errorMessage, 'Zpráva o duplicitním emailu');
    await this.assertContainsText(this.errorMessage, 'Email již existuje');
  }

  /**
   * Ověří, že formulář je prázdný (po úspěšné registraci).
   */
  async assertFormIsEmpty(): Promise<void> {
    await expect(this.firstNameInput).toHaveValue('');
    await expect(this.lastNameInput).toHaveValue('');
    await expect(this.emailInput).toHaveValue('');
    await expect(this.passwordInput).toHaveValue('');
  }

  /**
   * Ověří, že stránka je register.php.
   */
  async assertOnRegisterPage(): Promise<void> {
    await this.assertURLContains('register.php');
    await this.assertVisible(this.pageHeading);
  }

  /**
   * Ověří HTML5 validaci pro input "Jméno" (prázdný).
   */
  async assertFirstNameInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('input[placeholder="Jméno"]');
    expect(isInvalid, 'Pole Jméno by mělo být invalid').toBe(true);
  }

  /**
   * Ověří HTML5 validaci pro input "Email".
   */
  async assertEmailInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('input[type="email"]');
    expect(isInvalid, 'Email input by měl být invalid').toBe(true);
  }

  /**
   * Ověří HTML5 validaci pro input "Heslo".
   */
  async assertPasswordInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('input[placeholder="Heslo"]');
    expect(isInvalid, 'Pole Heslo by mělo být invalid').toBe(true);
  }

  /**
   * Klikne na odkaz "Přihlaste se".
   */
  async clickLoginLink(): Promise<void> {
    await this.safeClick(this.loginLink);
    await this.waitForURL(/login\.php/);
  }
}
