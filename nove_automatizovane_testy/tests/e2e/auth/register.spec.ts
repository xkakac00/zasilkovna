import { test, expect } from '@playwright/test';
import { RegisterPage } from '../../../pages/RegisterPage';
import { generateUniqueEmail, generateString, assertNoPhpError } from '../../../utils/helpers';
import users from '../../../data/users.json';

/**
 * register.spec.ts — Testovací scénáře pro registraci (register.php)
 *
 * Pokrývá: REG-01 až REG-07
 * Nepoužívá auth fixture (testy jsou bez přihlášení).
 */
test.describe('Registrace (register.php)', () => {

  test.describe('Positive scénáře', () => {

    /**
     * REG-01: Úspěšná registrace s unikátním emailem.
     * Ověří zelenou zprávu "Registrace úspěšná!" a prázdný formulář.
     */
    test('REG-01: Úspěšná registrace zobrazí zprávu o úspěchu a prázdný formulář', async ({ page }) => {
      const registerPage = new RegisterPage(page);
      const uniqueEmail = generateUniqueEmail('reg01');

      await registerPage.goto();
      await registerPage.register(
        users.newUser.firstName,
        users.newUser.lastName,
        uniqueEmail,
        users.newUser.password
      );

      await registerPage.assertRegistrationSuccess();
      await registerPage.assertFormIsEmpty();
    });

  });

  test.describe('Negative scénáře — serverová validace', () => {

    /**
     * REG-02: Pokus o registraci s duplicitním emailem.
     * Ověří červenou zprávu "Chyba: Email již existuje.".
     */
    test('REG-02: Duplicitní email zobrazí chybovou zprávu', async ({ page }) => {
      const registerPage = new RegisterPage(page);

      await registerPage.goto();
      await registerPage.register(
        users.duplicateUser.firstName,
        users.duplicateUser.lastName,
        users.duplicateUser.email,  // Tento email je seedován v DB
        users.duplicateUser.password
      );

      await registerPage.assertDuplicateEmailError();
    });

    /**
     * REG-07: Edge case — velmi dlouhé jméno (300 znaků).
     * Aplikace nesmí zobrazit PHP fatal error.
     * Poznámka: DB sloupec first_name je VARCHAR(50), takže INSERT může selhat,
     * ale musí to být elegantní selhání bez fatal error.
     */
    test('REG-07: Velmi dlouhé jméno (300 znaků) nezpůsobí PHP fatal error', async ({ page }) => {
      const registerPage = new RegisterPage(page);
      const uniqueEmail = generateUniqueEmail('reg07');
      const longName = generateString(300);

      await registerPage.goto();
      await registerPage.register(
        longName,
        users.newUser.lastName,
        uniqueEmail,
        users.newUser.password
      );

      // Ověří, že stránka neobsahuje PHP fatal error
      await assertNoPhpError(page);
      // Stránka musí zůstat na register.php nebo zobrazit zprávu
      const url = page.url();
      expect(url).toMatch(/register\.php|login\.php/);
    });

  });

  test.describe('HTML5 validace — client-side', () => {

    /**
     * REG-03: Prázdné pole Jméno — HTML5 required validace.
     * Formulář se neodesle.
     */
    test('REG-03: Prázdné pole Jméno — HTML5 validace zabrání odeslání', async ({ page }) => {
      const registerPage = new RegisterPage(page);

      await registerPage.goto();
      // Vyplní vše kromě jména
      await registerPage.fillPartial({
        lastName: users.newUser.lastName,
        email: generateUniqueEmail('reg03'),
        password: users.newUser.password,
      });
      await registerPage.clickSubmit();

      await registerPage.assertFirstNameInvalid();
      await registerPage.assertOnRegisterPage();
    });

    /**
     * REG-04: Prázdné pole Email — HTML5 required validace.
     */
    test('REG-04: Prázdné pole Email — HTML5 validace zabrání odeslání', async ({ page }) => {
      const registerPage = new RegisterPage(page);

      await registerPage.goto();
      await registerPage.fillPartial({
        firstName: users.newUser.firstName,
        lastName: users.newUser.lastName,
        password: users.newUser.password,
        // email záměrně vynecháno
      });
      await registerPage.clickSubmit();

      await registerPage.assertEmailInvalid();
      await registerPage.assertOnRegisterPage();
    });

    /**
     * REG-05: Neplatný formát emailu — HTML5 email type validace.
     * Zadání "neplatny-email-bez-zavinace" musí být odmítnuto.
     */
    test('REG-05: Neplatný formát emailu — HTML5 validace zabrání odeslání', async ({ page }) => {
      const registerPage = new RegisterPage(page);

      await registerPage.goto();
      await registerPage.fillPartial({
        firstName: users.newUser.firstName,
        lastName: users.newUser.lastName,
        email: 'neplatny-email-bez-zavinace',
        password: users.newUser.password,
      });
      await registerPage.clickSubmit();

      await registerPage.assertEmailInvalid();
      await registerPage.assertOnRegisterPage();
    });

    /**
     * REG-06: Prázdné pole Heslo — HTML5 required validace.
     */
    test('REG-06: Prázdné pole Heslo — HTML5 validace zabrání odeslání', async ({ page }) => {
      const registerPage = new RegisterPage(page);

      await registerPage.goto();
      await registerPage.fillPartial({
        firstName: users.newUser.firstName,
        lastName: users.newUser.lastName,
        email: generateUniqueEmail('reg06'),
        // password záměrně vynecháno
      });
      await registerPage.clickSubmit();

      await registerPage.assertPasswordInvalid();
      await registerPage.assertOnRegisterPage();
    });

  });

});
