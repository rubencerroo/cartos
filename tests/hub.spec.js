const { test, unlock, expect, GAMES, readJSON, WEB } = require('./helpers');
const fs = require('fs');
const path = require('path');

test('el hub lista los juegos de games.json con enlaces que cargan', async ({ page }) => {
  await unlock(page);
  await page.goto('/');
  const cards = page.locator('#games a.game');
  await expect(cards).toHaveCount(GAMES.length);
  for (const [i, g] of GAMES.entries()) {
    await expect(cards.nth(i)).toHaveAttribute('href', `games/${g.id}/`);
    await expect(cards.nth(i)).toContainText(g.name);
    const r = await page.request.get(`/games/${g.id}/`);
    expect(r.ok(), g.id).toBeTruthy();
  }
  await cards.first().click();
  await expect(page).toHaveURL(new RegExp(`/games/${GAMES[0].id}/`));
});

test('games.json bien formado y cada juego tiene su carpeta', () => {
  const ids = GAMES.map(g => g.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const g of GAMES) {
    for (const k of ['id', 'name', 'emoji', 'color', 'desc', 'phones']) expect(String(g[k] || '').trim(), `${g.id}.${k}`).not.toBe('');
    expect(fs.existsSync(path.join(WEB, 'games', g.id, 'index.html')), g.id).toBeTruthy();
  }
});

test('manifest e iconos existen', async ({ request }) => {
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.name).toBeTruthy();
  for (const src of [...m.icons.map(i => i.src), 'icon-180.png', 'favicon.png']) {
    const r = await request.get('/' + src);
    expect(r.ok(), src).toBeTruthy();
    expect(r.headers()['content-type'], src).toContain('image/png');
  }
});

test.describe('service worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('se registra', async ({ page, browserName }) => {
    await page.goto('/');
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toMatch(/\/$/);
  });
});

test('«Unirme a una sala» valida el código y permite borrar', async ({ page }) => {
  await page.goto('/');
  await page.click('#join');
  const code = page.locator('#code');
  await expect(code).toBeFocused();
  await code.pressSequentially('abc');
  await code.press('Backspace');
  await expect(code).toHaveValue('ab');
  await code.press('Enter');
  await expect(page.locator('.toast')).toHaveText('El código son 4 letras');
  await page.click('#back');
  await expect(page.locator('#hub')).toBeVisible();
});

test('«Unirme» a una sala que no existe avisa', async ({ page }) => {
  await page.goto('/');
  await page.click('#join');
  await page.fill('#code', 'ZZQX');
  await page.click('#go');
  await expect(page.locator('.toast')).toContainText('no existe', { timeout: 10_000 });
});
