import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * DashboardPage — Page Object pro system.php (auth-gated dashboard).
 *
 * Obsahuje logiku pro přidávání a mazání úkolů, ověřování jejich
 * přítomnosti v seznamu a testování bezpečnostních scénářů.
 */
export class DashboardPage extends BasePage {
  readonly taskInput: Locator;
  readonly addTaskButton: Locator;
  readonly taskList: Locator;
  readonly logoutLink: Locator;
  readonly pageHeading: Locator;
  readonly emptyStateMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.taskInput = page.getByPlaceholder('Co dnes uděláte?');
    this.addTaskButton = page.getByRole('button', { name: 'Přidat' });
    this.taskList = page.locator('.task-list');
    this.logoutLink = page.getByRole('link', { name: 'Odhlásit se' });
    // Heading obsahuje dynamické jméno uživatele, proto partial match
    this.pageHeading = page.locator('h1');
    this.emptyStateMessage = page.locator('p', {
      hasText: 'Zatím žádné úkoly. Zkuste nějaký přidat!',
    });
  }

  /**
   * Naviguje na system.php.
   */
  async goto(): Promise<void> {
    await this.navigate('system.php');
  }

  /**
   * Přidá nový úkol přes formulář.
   */
  async addTask(taskText: string): Promise<void> {
    await this.safeFill(this.taskInput, taskText);
    await this.safeClick(this.addTaskButton);
    // Čeká na reload stránky po POST
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Klikne na tlačítko "Přidat" bez vyplnění (pro test HTML5 validace).
   */
  async clickAddWithoutText(): Promise<void> {
    await this.safeClick(this.addTaskButton);
  }

  /**
   * Vrátí všechny .task-item elementy v seznamu.
   */
  getTaskItems(): Locator {
    return this.page.locator('.task-item');
  }

  /**
   * Vrátí locator pro konkrétní task item obsahující zadaný text.
   */
  getTaskItemByText(text: string): Locator {
    return this.page.locator('.task-item', { hasText: text });
  }

  /**
   * Vrátí locator pro tlačítko "Odstranit" konkrétního tasku.
   */
  getDeleteButtonForTask(taskText: string): Locator {
    return this.page.locator('.task-item', { hasText: taskText }).getByRole('link', {
      name: 'Odstranit',
    });
  }

  /**
   * Smaže task s daným textem — přijme confirm dialog.
   */
  async deleteTask(taskText: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.safeClick(this.getDeleteButtonForTask(taskText));
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Pokusí se smazat task, ale zruší confirm dialog.
   */
  async cancelDeleteTask(taskText: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.dismiss());
    await this.safeClick(this.getDeleteButtonForTask(taskText));
  }

  /**
   * Ověří, že uživatel je na dashboard stránce (URL a heading).
   */
  async assertOnDashboard(): Promise<void> {
    await this.assertURLContains('system.php');
    await this.assertVisible(this.pageHeading);
  }

  /**
   * Ověří, že heading obsahuje jméno přihlášeného uživatele.
   */
  async assertWelcomeMessage(firstName: string): Promise<void> {
    await this.assertContainsText(this.pageHeading, `Vítej, ${firstName}`);
  }

  /**
   * Ověří, že task s daným textem je viditelný v seznamu.
   */
  async assertTaskVisible(taskText: string): Promise<void> {
    const taskItem = this.getTaskItemByText(taskText);
    await this.assertVisible(taskItem, `Task "${taskText}" by měl být viditelný`);
  }

  /**
   * Ověří, že task s daným textem není v seznamu.
   */
  async assertTaskNotVisible(taskText: string): Promise<void> {
    const taskItem = this.getTaskItemByText(taskText);
    await this.assertNotVisible(taskItem, `Task "${taskText}" by neměl být viditelný`);
  }

  /**
   * Ověří, že prázdný stav je zobrazen (žádné úkoly).
   */
  async assertEmptyState(): Promise<void> {
    await this.assertVisible(
      this.emptyStateMessage,
      'Zpráva o prázdném stavu by měla být viditelná'
    );
  }

  /**
   * Ověří, že prázdný stav není zobrazen (existují úkoly).
   */
  async assertNotEmptyState(): Promise<void> {
    await this.assertNotVisible(this.emptyStateMessage, 'Zpráva o prázdném stavu by neměla být viditelná');
  }

  /**
   * Ověří, že odkaz "Odstranit" je viditelný u daného tasku.
   */
  async assertDeleteButtonVisible(taskText: string): Promise<void> {
    const deleteBtn = this.getDeleteButtonForTask(taskText);
    await this.assertVisible(deleteBtn, `Tlačítko Odstranit pro "${taskText}" by mělo být viditelné`);
  }

  /**
   * Ověří pořadí tasků v seznamu (nejnovější první).
   * Přijme pole textů v očekávaném pořadí.
   */
  async assertTaskOrder(expectedOrder: string[]): Promise<void> {
    const taskSpans = this.page.locator('.task-item span');
    const count = await taskSpans.count();
    expect(count, `Očekáváno ${expectedOrder.length} tasků`).toBe(expectedOrder.length);

    for (let i = 0; i < expectedOrder.length; i++) {
      const text = await taskSpans.nth(i).textContent();
      expect(text?.trim(), `Task na pozici ${i} by měl být "${expectedOrder[i]}"`).toBe(
        expectedOrder[i]
      );
    }
  }

  /**
   * Vrátí počet tasků v seznamu.
   */
  async getTaskCount(): Promise<number> {
    return await this.getTaskItems().count();
  }

  /**
   * Ověří, že odkaz "Odhlásit se" je viditelný.
   */
  async assertLogoutLinkVisible(): Promise<void> {
    await this.assertVisible(this.logoutLink);
  }

  /**
   * Klikne na odkaz "Odhlásit se".
   */
  async logout(): Promise<void> {
    await this.safeClick(this.logoutLink);
    await this.waitForURL(/login\.php/);
  }

  /**
   * Ověří, že HTML5 validace brání odeslání prázdného tasku.
   */
  async assertTaskInputInvalid(): Promise<void> {
    const isInvalid = await this.assertInputInvalid('[name="task_text"]');
    expect(isInvalid, 'Task input by měl být invalid').toBe(true);
  }

  /**
   * Odstraní atribut 'required' z task input pole (pro serverovou validaci).
   */
  async removeTaskInputRequired(): Promise<void> {
    await this.removeRequiredAttribute('[name="task_text"]');
  }
}
