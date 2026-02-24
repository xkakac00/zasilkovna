# Testovací patterns — PHP Task Manager projekt

## Playwright URL routing s Apache

### Problém
Playwright `baseURL: 'http://localhost/test'` (bez trailing slash) + `goto('/register.php')` = navigace na `http://localhost/register.php` = Apache 404.

### Řešení
1. `baseURL: 'http://localhost/test/'` (s trailing slash)
2. `goto('register.php')` — bez úvodního `/`

### Proč
Playwright skládá URL jako: `baseURL` + relativní cesta. Úvodní `/` v goto() je interpretováno jako absolutní cesta (protocol-relative), ne jako relativní k baseURL.

## DB helper pattern

```js
// beforeEach
connection = await db.getConnection();
testUser = await db.createTestUser(connection, { overrides });

// afterEach
await db.cleanupTestUsers(connection);
await connection.end();
```

## HTML5 validace v Playwright

```js
// Správný způsob ověření required atributu
const isValid = await page.evaluate(() => {
  return document.querySelector('input[name="field"]').checkValidity();
});
expect(isValid).toBe(false);
```

## Obejití HTML5 required (pro server-side testy)

```js
await page.evaluate(() => {
  const input = document.querySelector('input[name="task_text"]');
  input.removeAttribute('required');
  input.value = '   '; // jen mezery
});
await page.locator('button[name="add_task"]').click();
```

## Dialog handling

```js
// Potvrzení
page.on('dialog', async (dialog) => { await dialog.accept(); });

// Zamítnutí (Cancel)
page.on('dialog', async (dialog) => { await dialog.dismiss(); });
```

## Nový browser context s baseURL

```js
const context = await browser.newContext({
  baseURL: 'http://localhost/test/',
});
const page = await context.newPage();
// Pak lze používat relativní cesty
await page.goto('system.php');
```

## XSS verifikace

```js
// Ověřit, že script tag je escapován v DOM
const taskListHTML = await page.locator('.task-list').innerHTML();
expect(taskListHTML).not.toContain('<script>');
expect(taskListHTML).toContain('&lt;script&gt;');
```
