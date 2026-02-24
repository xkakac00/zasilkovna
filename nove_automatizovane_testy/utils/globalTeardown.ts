import { FullConfig } from '@playwright/test';
import mysql from 'mysql2/promise';

/**
 * globalTeardown.ts — Vyčištění testovacích dat z databáze po testech.
 *
 * Smaže všechny testovací uživatele a jejich tasky (CASCADE DELETE).
 * Spouští se jednou po celé test suite.
 */
async function globalTeardown(_config: FullConfig): Promise<void> {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'test_db',
  });

  console.log('[globalTeardown] Připojeno k databázi test_db');

  try {
    // Smazání všech testovacích uživatelů (CASCADE smaže i jejich tasky)
    const [result] = await connection.execute(
      `DELETE FROM users WHERE email IN (
        'platny@example.com',
        'duplikat@example.com',
        'redirect.test@example.com',
        'user.b@example.com'
      )`
    );

    // Smazání dynamicky vytvořených uživatelů (z REG-01 testu)
    await connection.execute(
      `DELETE FROM users WHERE email LIKE 'test.%@example.com'`
    );

    const deleteResult = result as { affectedRows: number };
    console.log(`[globalTeardown] Smazáno ${deleteResult.affectedRows} testovacích uživatelů`);
    console.log('[globalTeardown] Teardown dokončen úspěšně');
  } catch (error) {
    console.error('[globalTeardown] Chyba při teardown:', error);
    throw error;
  } finally {
    await connection.end();
    console.log('[globalTeardown] Databázové připojení uzavřeno');
  }
}

export default globalTeardown;
