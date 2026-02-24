import { Page, BrowserContext } from '@playwright/test';

/**
 * Helpers — sdílené utility funkce pro testovací suite.
 *
 * Obsahuje funkce pro generování testovacích dat, manipulaci s cookies,
 * a opakující se operace napříč testy.
 */

/**
 * Generuje unikátní email pro každý testovací běh.
 * Zabrání kolizi při paralelním spouštění testů.
 */
export function generateUniqueEmail(prefix = 'test'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 7);
  return `${prefix}.${timestamp}.${random}@example.com`;
}

/**
 * Generuje řetězec o zadané délce.
 * Použití: edge case testy pro délku polí.
 */
export function generateString(length: number, char = 'A'): string {
  return char.repeat(length);
}

/**
 * Ověří délku řetězce - vrátí true pokud má přesně danou délku.
 */
export function isExactLength(str: string, length: number): boolean {
  return str.length === length;
}

/**
 * Přihlásí uživatele přes UI a vrátí storage state pro reuse.
 * Použití: v fixtures pro sdílený auth stav.
 */
export async function loginViaUI(
  page: Page,
  email: string,
  password: string,
  baseURL = 'http://localhost/test/'
): Promise<void> {
  await page.goto(`${baseURL}login.php`);
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Heslo').fill(password);
  await page.getByRole('button', { name: 'Vstoupit' }).click();
  await page.waitForURL(/system\.php/, { timeout: 10000 });
}

/**
 * Nastaví fiktivní PHPSESSID cookie pro testování SEC-AUTH-02.
 */
export async function setFakeSessionCookie(
  context: BrowserContext,
  fakeSessionId = 'fake_session_id_12345',
  domain = 'localhost'
): Promise<void> {
  await context.addCookies([
    {
      name: 'PHPSESSID',
      value: fakeSessionId,
      domain: domain,
      path: '/',
    },
  ]);
}

/**
 * Vymaže všechny cookies z kontextu (pro čistý stav).
 */
export async function clearAllCookies(context: BrowserContext): Promise<void> {
  await context.clearCookies();
}

/**
 * Čeká na ustálení sítě (žádné pending requests) — alternativa k waitForTimeout.
 */
export async function waitForNetworkIdle(page: Page, timeout = 5000): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout });
}

/**
 * Přidá task přes přímý HTTP request (rychlejší než UI pro setup).
 * Vyžaduje aktivní session.
 */
export async function addTaskViaAPI(
  page: Page,
  taskText: string,
  baseURL = 'http://localhost/test/'
): Promise<void> {
  // Získá cookies ze stránky pro autentizaci
  const cookies = await page.context().cookies();
  const sessionCookie = cookies.find((c) => c.name === 'PHPSESSID');

  if (!sessionCookie) {
    throw new Error('Žádná session cookie — uživatel není přihlášen');
  }

  await page.request.post(`${baseURL}system.php`, {
    form: {
      task_text: taskText,
      add_task: '',
    },
  });
}

/**
 * Ověří, že stránka neobsahuje PHP fatal error.
 * Hledá typické PHP error vzory v obsahu stránky.
 * Bezpečně čeká na dokončení navigace před kontrolou obsahu.
 */
export async function assertNoPhpError(page: Page): Promise<void> {
  // Počkáme na dokončení navigace a načtení DOM
  try {
    await page.waitForLoadState('domcontentloaded', { timeout: 5000 });
  } catch {
    // Ignorujeme timeout — stránka může být již načtena
  }

  let content: string;
  try {
    content = await page.content();
  } catch {
    // Pokud stránka stále naviguje, počkáme navíc
    await page.waitForLoadState('load', { timeout: 5000 });
    content = await page.content();
  }

  const phpErrorPatterns = [
    'Fatal error',
    'Parse error',
    'Warning:',
    'Notice:',
    'Deprecated:',
  ];

  for (const pattern of phpErrorPatterns) {
    if (content.includes(pattern)) {
      throw new Error(`Stránka obsahuje PHP chybu: "${pattern}"`);
    }
  }
}

/**
 * Ověří, že žádný alert dialog nebyl zobrazen během operace.
 * Použití: XSS testy.
 */
export function setupAlertDetection(page: Page): { alertFired: boolean } {
  const result = { alertFired: false };
  page.on('dialog', (dialog) => {
    result.alertFired = true;
    dialog.dismiss();
  });
  return result;
}

/**
 * Typ pro uživatelská data z users.json.
 */
export interface UserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

/**
 * Typ pro testovací scénář přihlášení.
 */
export interface LoginTestCase {
  email: string;
  password: string;
  description: string;
}
