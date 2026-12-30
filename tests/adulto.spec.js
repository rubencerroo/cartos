// Bloqueo del +18: sin contraseña el servidor no entrega nada, por mucho que se toque el móvil.
const { test, expect, unlock, PASS, GAMES, readJSON } = require('./helpers');

const BEBER = GAMES.filter(g => g.beber).map(g => g.id);
const abrirCodigo = async page => {
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.locator('.set-sw[data-k=adult]').click();
  await expect(page.locator('#adultoS')).toBeVisible();
};
const marca = context => context.addCookies([{ name: 'cartos_18', value: '1', url: 'http://127.0.0.1:8788' }]);

test('bloqueado: ni juegos de beber ni categorías +18 en los datos', async ({ request }) => {
  const g = await (await request.get('/games.json')).json();
  expect(g.length).toBe(GAMES.length - BEBER.length);
  expect(JSON.stringify(g)).not.toContain('+18');
  const get = async f => (await request.get('/games/' + f)).json();
  expect(Object.keys(await get('yonunca/frases.json'))).toEqual(['suave', 'amor', 'pareja']);
  expect(Object.keys(await get('verdadreto/cartas.json'))).not.toContain('duo18');
  expect((await get('queprefieres/questions.json')).map(d => d.name)).not.toContain('Picante');
  expect((await get('impostor/palabras.json')).map(d => d.id)).not.toContain('noche');
  expect(await (await request.get('/games/headup/decks.js')).text()).not.toContain('Body shot');
  expect((await get('mimica/palabras.json')).cats.length).toBe(readJSON('games/mimica/palabras.json').cats.length);
});

test('bloqueado: rutas raras, cookies inventadas y ETag no lo saltan', async ({ request, baseURL }) => {
  for (const p of ['/games/ruleta/', '/games/ruleta', '/games/ruleta/index.html', '/games/ruleta/index', '/games//ruleta/', '//games/ruleta/', '/%67ames/ruleta/', '/games/%72uleta/', '/games/%2572uleta/', '/GAMES/ruleta/', '/shared/..%2fgames/ruleta/', '/shared/%2e%2e/games/ruleta/index.html', '/games/ruleta/castigos.json', '/games/%72uleta/castigos.json', '/games/crono/..%2fruleta/castigos.json'])
    for (const headers of [{}, { cookie: 'cartos_18=1; cartos_a18=1' }]) {
      const r = await request.get(baseURL + p, { headers, maxRedirects: 0 });
      expect(await r.text(), p).not.toMatch(/chupito|castigos"/i);
    }
  for (const p of ['/%67ames/yonunca/frases.json', '/games/yonunca/frases%2ejson', '/games//yonunca/frases.json', '/shared/..%2fgames/yonunca/frases.json', '/games/yonunca/frases.json/', '/games/yonunca/frases.json?x=1'])
    expect(await (await request.get(baseURL + p)).text(), p).not.toContain('"extremo"');
  const r = await request.get('/games/yonunca/frases.json');
  expect(r.headers().etag).toBeUndefined();
  expect(r.headers()['cache-control']).toBe('no-store');
});

test('activar el ajuste a mano en el móvil no sirve', async ({ page }) => {
  test.skip(!!process.env.BASE_URL);
  await marca(page.context());
  await page.addInitScript(() => localStorage.setItem('cartos.settings', JSON.stringify({ adult: true })));
  await page.goto('/');
  await expect(page.locator('#games a.game')).toHaveCount(GAMES.length - BEBER.length);
  expect(await page.evaluate(() => C.ready.then(() => C.setting('adult')))).toBe(false);
});

test('ajustes: contraseña mala avisa, la buena muestra todo y se puede volver a bloquear', async ({ page, errors }) => {
  test.skip(!PASS, 'sin ADULT_PASSWORD');
  await page.goto('/');
  await abrirCodigo(page);
  await page.fill('#adultoPass', 'no es esta');
  await page.press('#adultoPass', 'Enter');
  await expect(page.locator('#adultoErr')).toHaveText('Contraseña incorrecta');
  errors.length = 0; // el 403 sale en la consola
  await page.fill('#adultoPass', '  ' + PASS.toUpperCase() + ' ');
  await page.click('#adultoGo');
  await expect(page.locator('#games a.game')).toHaveCount(GAMES.length);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.locator('.set-sw[data-k=adult]')).toBeChecked();
  await page.locator('.set-sw[data-k=adult]').click();
  await expect(page.locator('#games a.game')).toHaveCount(GAMES.length - BEBER.length);
  expect((await page.request.get('/games/ruleta/castigos.json')).status()).toBe(404);
});

test('bloqueado: ningún texto visible delata el +18', async ({ page }) => {
  const TABU = /\+ ?18|beber|trago|chupito|picante|🔞|🍻/i;
  await page.goto('/games/ruleta/');
  await expect(page).toHaveURL(/:\d+\/$|\.dev\/$/);
  await expect(page.locator('#games a.game').first()).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(TABU);
  await abrirCodigo(page);
  expect(await page.locator('body').innerText()).not.toMatch(TABU);
  await page.goto('/');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.locator('#setS')).toBeVisible();
  await expect(page.locator('.set-sw[data-k=adult]')).not.toBeChecked();
  expect(await page.locator('body').innerText()).not.toMatch(TABU);
  const malos = [];
  for (const g of GAMES.filter(g => !g.beber)) {
    await page.goto(`/games/${g.id}/`);
    await page.waitForLoadState('networkidle');
    const m = (await page.locator('body').innerText()).match(TABU);
    if (m) malos.push(g.id + ': ' + m[0]);
  }
  expect(malos).toEqual([]);
});

test('con +18 los datos llegan enteros', async ({ page }) => {
  await unlock(page);
  expect(await (await page.request.get('/games/yonunca/frases.json')).json()).toEqual(readJSON('games/yonunca/frases.json'));
});
