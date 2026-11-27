// Compartir resultados: imagen PNG 1080x1350 + panel, y que cada juego integrado use C.shareButton.
const fs = require('fs');
const path = require('path');
const { test, expect, GAMES, WEB } = require('./helpers');

const SKIPPED = ['queprefieres'];   // sin marcador ni ranking final

test('share: genera PNG 1080x1350 y abre el panel', async ({ page }) => {
  await page.goto('/games/bomba/');
  const r = await page.evaluate(async () => {
    await C.ready;
    const rows = ['Ana', 'Luis', 'Eva', 'Pep', 'Sara', 'Leo'].map((name, i) => ({ name, value: 10 - i, label: 'pts' }));
    const blob = await C.shareResults({ game: 'bomba', subtitle: 'Ganadora: Ana', rows, note: 'Partida de prueba' });
    const b = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(b.buffer);
    return { type: blob.type, sig: [...b.slice(0, 8)], w: dv.getUint32(16), h: dv.getUint32(20) };
  });
  expect(r.type).toBe('image/png');
  expect(r.sig).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect([r.w, r.h]).toEqual([1080, 1350]);
  await expect(page.locator('.share-ov img')).toBeVisible();
  await expect(page.locator('.share-ov [data-a=share]')).toBeVisible();
  await expect(page.locator('.share-ov [data-a=save]')).toBeVisible();
  await page.locator('.share-ov [data-a=close]').click();
  await expect(page.locator('.share-ov')).toHaveCount(0);
  // shareButton añade un único botón
  const n = await page.evaluate(() => { const d = document.createElement('div'); C.shareButton(d, () => null); C.shareButton(d, () => null); return d.querySelectorAll('.share-btn').length; });
  expect(n).toBe(1);
});

for (const g of GAMES.filter(g => !SKIPPED.includes(g.id))) test(`share: integrado en ${g.id}`, async () => {
  expect(fs.readFileSync(path.join(WEB, 'games', g.id, 'index.html'), 'utf8')).toContain('C.shareButton?.(');
});

test('share: botón en el podio final del modo fiesta', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await C.ready;
    C.fiesta.start({ players: ['Ana', 'Luis', 'Eva'], games: [{ id: 'bomba' }], limit: {} });
    C.fiesta.addPoints({ Ana: 3, Luis: 1 }); C.fiesta.end();
  });
  await page.locator('.fiesta-panel .share-btn').click();
  await expect(page.locator('.share-ov img')).toBeVisible();
});
