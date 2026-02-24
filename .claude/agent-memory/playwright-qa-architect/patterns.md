# Playwright Patterns a Anti-patterny

## PHP Redirect Handling

### Problem
`page.goto(url, { waitUntil: 'domcontentloaded' })` dokončí PŘED PHP `header("Location: ...")` redirect.
URL v `page.url()` je stále původní URL.

### Řešení
Používej default `waitUntil` (= 'load') nebo explicitní 'load':
```typescript
await page.goto('system.php?delete=123'); // default waitUntil:'load' sleduje redirecty
await page.waitForLoadState('load');
```

## page.content() Race Condition

### Problem
`page.content()` volané ihned po navigaci hodí:
`Error: page.content: Unable to retrieve content because the page is navigating`

### Řešení
```typescript
await page.waitForLoadState('domcontentloaded');
try {
  content = await page.content();
} catch {
  await page.waitForLoadState('load', { timeout: 5000 });
  content = await page.content();
}
```

## addCookies() API

### Problem
`context.addCookies([{ name: 'PHPSESSID', value: 'x', url: 'http://localhost' }])` hodí:
`Error: Cookie should have either url or path`

### Řešení
Použij `domain` + `path`, ne `url`:
```typescript
await context.addCookies([{
  name: 'PHPSESSID',
  value: 'fake123',
  domain: 'localhost',
  path: '/',
}]);
```

## Strict Mode Violation

### Problem
`locator('.task-item', { hasText: 'text' })` hodí strict mode error pokud matchuje více elementů.

### Řešení
```typescript
await page.locator('.task-item', { hasText: taskText }).first().getByRole('link').getAttribute('href');
```

## TASK-DISP-03 Timestamp Ordering

### Problem
MySQL `created_at TIMESTAMP` má přesnost na sekundy. Rychlé INSERT operace mohou mít stejný timestamp.

### Řešení
```typescript
await dashboardPage.addTask('První');
await dashboardPage.page.waitForTimeout(1100); // >1s pro různý timestamp
await dashboardPage.addTask('Druhý');
await dashboardPage.page.waitForTimeout(1100);
await dashboardPage.addTask('Třetí');
```

## Session Cookies a page.request

### Problem
`page.request.get(url)` NESDÍLÍ session cookies z browser contextu → dostane 500 nebo redirect na login.

### Řešení
Pro session-aware requesty vždy používej `page.goto()`:
```typescript
await page.goto('http://localhost/test/system.php?delete=...'); // posílá browser cookies
```

## Data Isolation v Testech

### Problem
Testy sdílí DB stav. Task přidaný v testu X je viditelný v testu Y pokud použijí stejného uživatele.

### Řešení
- Používej unikátní texty s `Date.now()` suffix: `` `Task DEL-05 ${Date.now()}` ``
- Pro izolaci uživatelů použij `browser.newContext()` a `browser.newPage()`
- Každý test přidá vlastní tasky — neočekávej čistý stav

## tsconfig pro Playwright

```json
{
  "compilerOptions": {
    "lib": ["ES2022", "DOM"],  // DOM nutné pro document v page.evaluate()
    "strict": true,
    "module": "commonjs"
  }
}
```
