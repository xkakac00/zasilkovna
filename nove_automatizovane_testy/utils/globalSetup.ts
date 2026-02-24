import { FullConfig } from '@playwright/test';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

/**
 * globalSetup.ts — Seed testovací databáze před spuštěním testů.
 *
 * Vytvoří potřebné testovací uživatele a jejich data.
 * Spouští se jednou před celou test suite.
 *
 * DB: test_db na localhost, user: root, no password (dle CLAUDE.md)
 */
async function globalSetup(_config: FullConfig): Promise<void> {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'test_db',
  });

  console.log('[globalSetup] Připojeno k databázi test_db');

  try {
    // Smazání existujících testovacích dat (idempotentní setup)
    await connection.execute(
      `DELETE FROM users WHERE email IN (
        'platny@example.com',
        'duplikat@example.com',
        'redirect.test@example.com',
        'user.b@example.com'
      )`
    );
    console.log('[globalSetup] Existující testovací data smazána');

    // Hashování hesel pomocí bcrypt (stejný algoritmus jako PHP password_hash)
    const SALT_ROUNDS = 10;

    const users = [
      {
        firstName: 'Platný',
        lastName: 'Uživatel',
        email: 'platny@example.com',
        password: 'SpravneHeslo1',
      },
      {
        firstName: 'Pavel',
        lastName: 'Testovací',
        email: 'duplikat@example.com',
        password: 'JineHeslo456',
      },
      {
        firstName: 'Redirect',
        lastName: 'Test',
        email: 'redirect.test@example.com',
        password: 'Heslo123',
      },
      {
        firstName: 'User',
        lastName: 'Beta',
        email: 'user.b@example.com',
        password: 'HesloUserB1',
      },
    ];

    const insertedUserIds: Record<string, number> = {};

    for (const user of users) {
      const hashedPassword = await bcrypt.hash(user.password, SALT_ROUNDS);
      const [result] = await connection.execute(
        `INSERT INTO users (first_name, last_name, email, password) VALUES (?, ?, ?, ?)`,
        [user.firstName, user.lastName, user.email, hashedPassword]
      );
      const insertResult = result as { insertId: number };
      insertedUserIds[user.email] = insertResult.insertId;
      console.log(`[globalSetup] Uživatel vytvořen: ${user.email}`);
    }

    // Vytvoření tasků pro User B (pro IDOR testy - TASK-DEL-03)
    const userBId = insertedUserIds['user.b@example.com'];
    if (userBId) {
      const userBTasks = [
        'Úkol uživatele B - první',
        'Úkol uživatele B - druhý',
        'Úkol uživatele B - třetí',
      ];

      for (const taskText of userBTasks) {
        await connection.execute(
          `INSERT INTO tasks (user_id, task_text) VALUES (?, ?)`,
          [userBId, taskText]
        );
      }
      console.log(`[globalSetup] Tasky pro User B vytvořeny (user_id: ${userBId})`);
    }

    console.log('[globalSetup] Seed dokončen úspěšně');
  } catch (error) {
    console.error('[globalSetup] Chyba při seedování:', error);
    throw error;
  } finally {
    await connection.end();
    console.log('[globalSetup] Databázové připojení uzavřeno');
  }
}

export default globalSetup;
