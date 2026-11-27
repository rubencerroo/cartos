// Modo fiesta de principio a fin (solo chromium): hub → transición → juegos → marcador → podio.
const { test, expect } = require('@playwright/test');

const P = ['Ana', 'Luis', 'Eva'];
const SKIP = (process.env.PENDING || '').split(',');
test.skip(({ browserName }) => browserName !== 'chromium', 'solo chromium');

const fiestaState = async page => {
  for (let i = 0; ; i++) try { return await page.evaluate(() => JSON.parse(localStorage.getItem('cartos.fiesta') || 'null')); }
  catch (e) { if (i > 5) throw e; await page.waitForLoadState().catch(() => {}); }
};
// Pone una fiesta en curso apuntando al juego `id` (sin pasar por la ruleta)
const seed = (page, s) => page.addInitScript(s => {
  if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('cartos.fiesta', JSON.stringify(s)); localStorage.setItem('cartos.players', JSON.stringify(s.players)); }
}, s);
const party = (games, extra = {}) => ({ players: P, games, limit: {}, round: 1, started: Date.now(), current: games[0].id, scores: {}, ...extra });

async function tables(page) {
  await page.goto('/');
  return page.evaluate(async () => { await C.ready; return { R: C.fiesta.RONDAS, games: await C.json('games.json') }; });
}

test('fiesta desde el hub: transición, puntos, +/−, nunca repite y termina desde el panel', async ({ page }) => {
  page.on('dialog', d => d.dismiss());   // si alguien usa confirm() falla: en el WebView Android devuelve false
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('cartos.players', '["Ana","Luis","Eva"]'));
  await page.reload();
  await page.click('.fiestah-card');
  await expect(page.locator('.fiestah-gn')).toContainText(/\d+ juegos/);
  await page.getByRole('button', { name: 'Sin límite' }).click();
  await page.click('.fiestah-go');
  await expect(page.locator('.fiesta-tr')).toBeVisible();
  await expect(page.locator('.fiesta-tr .fiesta-c')).toHaveText('5');
  await expect(page.locator('.fiesta-tr .fiesta-c')).toHaveText('4', { timeout: 2500 });
  await page.waitForURL(/\/games\/[^/]+\/\?fiesta=1$/, { timeout: 8000 });
  await expect(page.locator('.fiesta-fab')).toBeVisible();
  let s = await fiestaState(page);
  expect(s.players).toEqual(P);
  let prev = s.current;
  expect(page.url()).toContain(`/games/${prev}/`);

  // Fin de ronda: suma y transición; una segunda llamada (setTimeout + botón) no debe contar
  await page.evaluate(() => { C.fiesta.roundDone({ Ana: 3, Luis: 1 }); C.fiesta.roundDone({ Ana: 3, Luis: 1 }); });
  await expect(page.locator('.fiesta-tr')).toBeVisible();
  await expect(page.locator('.fiesta-bar').first()).toContainText('Ana');
  await expect(page.locator('.fiesta-bar').first()).toContainText('+3');
  s = await fiestaState(page);
  expect(s.scores).toEqual({ Ana: 3, Luis: 1 });
  expect(s.round).toBe(2);
  await page.waitForURL(u => !u.href.includes(`/games/${prev}/`), { timeout: 8000 });
  await expect(page.locator('.fiesta-fab')).toBeVisible();

  // Varias rondas seguidas: nunca repite el juego anterior
  for (let i = 0; i < 4; i++) {
    prev = (await fiestaState(page)).current;
    await page.evaluate(() => C.fiesta.roundDone({ Eva: 2 }));
    await page.click('.fiesta-tr [data-a=go]');
    await page.waitForURL(u => !u.href.includes(`/games/${prev}/`), { timeout: 8000 });
    expect((await fiestaState(page)).current).not.toBe(prev);
  }
  expect(await page.evaluate(() => C.fiesta.scores())).toEqual({ Eva: 8, Ana: 3, Luis: 1 });

  // Correcciones con +/− en el panel
  await expect(page.locator('.fiesta-fab')).toBeVisible();
  await page.click('.fiesta-fab');
  const row = n => page.locator(`.fiesta-row[data-p="${n}"]`);
  await row('Luis').locator('[data-d="1"]').click();
  await row('Luis').locator('[data-d="1"]').click();
  await row('Eva').locator('[data-d="-1"]').click();
  await expect(row('Luis').locator('.fiesta-t')).toHaveText('3');
  await expect(row('Eva').locator('.fiesta-t')).toHaveText('7');
  expect(await page.evaluate(() => C.fiesta.scores())).toEqual({ Eva: 7, Ana: 3, Luis: 3 });

  // Terminar desde el panel (doble toque, sin confirm)
  await page.click('.fiesta-panel [data-a=end]');
  await page.click('.fiesta-panel [data-a=end]');
  await expect(page.locator('.fiesta-pod')).toBeVisible();
  await expect(page.locator('.fiesta-pod > div')).toHaveText([/🥈.*(Ana|Luis).*3 pts/, /🥇.*Eva.*7 pts/, /🥉.*(Ana|Luis).*3 pts/]);
  await expect(page.locator('.fiesta-fab')).toHaveCount(0);
  expect(await page.evaluate(() => C.fiesta.active())).toBe(false);
  expect(await fiestaState(page)).toBeNull();
  // Después no reaparece ni el botón ni el modo fiesta
  await page.reload();
  await page.evaluate(() => C.ready);
  await expect(page.locator('.fiesta-fab')).toHaveCount(0);
  expect(await page.evaluate(() => C.fiesta.config('bomba'))).toBeNull();
  await page.goto('/');
  await expect(page.locator('.fiestah-card')).toContainText('Juegos encadenados');
});

test('termina sola por número de juegos con el podio correcto', async ({ page }) => {
  const { games } = await tables(page);
  const g = games.filter(x => ['bomba', 'crono', 'tres'].includes(x.id));
  await seed(page, party(g, { limit: { juegos: 2 } }));
  await page.goto(`/games/${g[0].id}/?fiesta=1`);
  await page.evaluate(() => C.ready);
  await page.evaluate(() => C.fiesta.roundDone({ Ana: 1, Luis: 4 }));
  await page.click('.fiesta-tr [data-a=go]');
  await page.waitForURL(u => !u.href.includes(`/games/${g[0].id}/`));
  await page.evaluate(() => C.ready);
  await page.evaluate(() => C.fiesta.roundDone({ Eva: 2, Ana: 1 }));
  await expect(page.locator('.fiesta-tr')).toHaveCount(0);
  await expect(page.locator('.fiesta-pod > div')).toHaveText([/(Ana|Eva).*2 pts/, /Luis.*4 pts/, /(Ana|Eva).*2 pts/]);
  expect(await page.evaluate(() => C.fiesta.active())).toBe(false);
  await page.goto('/');
  await expect(page.locator('.fiestah-card')).toContainText('Juegos encadenados');
});

test('termina sola por tiempo', async ({ page }) => {
  const { games } = await tables(page);
  await seed(page, party(games.filter(x => ['bomba', 'crono'].includes(x.id)), { limit: { minutos: 30 }, started: Date.now() - 31 * 60000 }));
  await page.goto('/games/bomba/?fiesta=1');
  await page.evaluate(() => C.ready);
  await page.evaluate(() => C.fiesta.roundDone({ Luis: 5 }));
  await expect(page.locator('.fiesta-pod > div')).toHaveText([/Ana.*0 pts|Eva.*0 pts/, /Luis.*5 pts/, /Ana.*0 pts|Eva.*0 pts/]);
  expect(await page.evaluate(() => C.fiesta.active())).toBe(false);
});

// Cada juego de la tabla: arranca solo con config() y, jugando a ciegas, acaba llamando a roundDone con los nombres de la fiesta
test.describe('cada juego en modo fiesta', () => {
  test.describe.configure({ mode: 'parallel' });
  const ids = ['headup', 'queprefieres', 'tabu', 'quien', 'bomba', 'escala', 'mentira', 'ranking', 'impostor', 'yonunca', 'verdadreto', 'mimica',
    'tres', 'subasta', 'dilema', 'emojis', 'mayoria', 'trivial', 'tararea', 'precio', 'crono', 'cartasbeber', 'ruleta', 'reglas', 'reyvaso', 'mayormenor', 'piramide', 'bus', 'reflejos', 'brindis', 'espia', 'encuesta', 'pasa', 'selfie', 'acentos', 'intruso', 'dnis', 'famoso', 'retos1'];
  for (const id of ids) test(`fiesta: ${id}`, async ({ page }) => {
    test.skip(SKIP.includes(id), 'juego a medias');
    test.setTimeout(90_000);
    if (id === 'headup') await page.setViewportSize({ width: 844, height: 390 });   // ¿Quién soy? solo se juega en horizontal
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    const { R, games } = await tables(page);
    expect(R[id], `${id} está en la tabla RONDAS`).toBeTruthy();
    const others = games.filter(g => g.id !== id && R[g.id]?.fiesta !== false).slice(0, 2);
    await seed(page, party([games.find(g => g.id === id), ...others]));
    await page.clock.install();
    await page.goto(`/games/${id}/?fiesta=1`);
    await page.evaluate(() => C.ready);
    await page.clock.runFor(1500);
    expect((await fiestaState(page)).cfg, 'el juego pide C.fiesta.config').toBe(id);
    // Sin configuración: no debe verse un botón de "Empezar"/"Jugar" ni campos de nombres
    const setup = page.locator('.screen.on').filter({ has: page.locator('input.field:visible') });
    expect(await setup.count(), 'no pide nombres').toBe(0);

    // Jugar a ciegas: pulsa botones visibles de la pantalla activa y avanza el reloj hasta que haya roundDone
    for (let i = 0; i < 900; i++) {
      const s = await fiestaState(page);
      if (s?.log?.length) break;
      if (await page.locator('.fiesta-tr').count()) break;
      const btns = page.locator('.screen.on button:visible, .screen.on .btn:visible, .screen.on [data-i]:visible, .screen.on .opt:visible, .screen.on .card[onclick]:visible')
        .filter({ hasNotText: /Salir|Terminar|Volver|Cartos|Cambiar|Reiniciar|Historial|Otras|Ajustes/ });
      const n = await btns.count();
      if (i % 4 === 3 || !n) await page.mouse.click(195, 420).catch(() => {});   // pantallas de "toca para seguir"
      else await btns.nth(i % 3 === 0 ? 0 : Math.floor(Math.random() * n)).click({ timeout: 1000, force: true }).catch(() => {});
      await page.clock.runFor(i % 5 === 4 ? 20000 : 1200);
    }
    const s = await fiestaState(page);
    const scr = await page.evaluate(() => (C.$('.screen.on')?.id || '?') + ': ' + (C.$('.screen.on')?.innerText || document.body.innerText).slice(0, 300)).catch(() => '');
    expect(s.log?.length, 'roundDone llegó; pantalla ' + scr).toBe(1);
    const { pts } = s.log[0];
    for (const [k, v] of Object.entries(pts)) {
      expect(P, `nombre "${k}" es de la fiesta`).toContain(k);
      expect(typeof v === 'number' && Number.isFinite(v), `puntos de ${k} numéricos (${v})`).toBe(true);
    }
    expect(s.players).toEqual(P);
    expect(errors).toEqual([]);
  });
});

test('fiesta con modo beber: config trae beber y los juegos lo usan', async ({ page }) => {
  const { games } = await tables(page);
  const g = id => games.find(x => x.id === id);
  await seed(page, party([g('quien'), g('yonunca')], { beber: true }));
  await page.goto('/games/quien/?fiesta=1');
  expect(await page.evaluate(async () => { await C.ready; return C.fiesta.config('quien').beber; })).toBe(true);
  await expect(page.locator('#lHint')).toContainText('bebe 2');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('cartos.fiesta')); s.current = 'yonunca'; localStorage.setItem('cartos.fiesta', JSON.stringify(s)); });
  await page.goto('/games/yonunca/?fiesta=1');
  await expect(page.locator('#lHint')).toContainText('bebe 1');
});

// ── Modo tragos (idea 11) ──
const adult = page => page.addInitScript(() => localStorage.setItem('cartos.settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('cartos.settings') || '{}'), adult: true })));

test('tragos: sin +18 no hay opción ni juegos de beber; con +18 aviso y entran', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('cartos.players', '["Ana","Luis","Eva"]'));
  await page.reload();
  await page.click('.fiestah-card');
  await expect(page.locator('.fiestah-beber')).toHaveCount(0);
  const sinBeber = +(await page.locator('.fiestah-gn').textContent()).match(/\d+/)[0];
  // start() descarta los juegos de beber si no hay modo tragos
  await page.evaluate(() => { location.hash = ''; });
  await adult(page);
  await page.reload();
  await page.click('.fiestah-card');
  await expect(page.locator('.fiestah-aviso')).toBeHidden();
  await page.click('.fiestah-beber');
  await expect(page.locator('.fiestah-aviso')).toBeVisible();
  await expect(page.locator('.fiestah-aviso')).toContainText('18');
  await expect(page.locator('.fiestah-aviso')).toContainText('moderación');
  const conBeber = +(await page.locator('.fiestah-gn').textContent()).match(/\d+/)[0];
  expect(conBeber).toBeGreaterThan(sinBeber);
  await page.click('.fiestah-go');
  await expect(page.locator('.fiesta-tr h2')).toContainText('🍻');
  const s = await fiestaState(page);
  expect(s.beber).toBe(true);
  expect(s.games.some(g => g.beber)).toBe(true);
});

test('tragos: start() sin +18 no activa tragos ni mete juegos de beber', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => C.ready);
  const s = await page.evaluate(() => { C.fiesta.start({ players: ['Ana', 'Luis'], games: [{ id: 'crono', name: 'c', emoji: 'x' }, { id: 'ruleta', name: 'r', emoji: 'y', beber: true }, { id: 'tres', name: 't', emoji: 'z' }], beber: true }); return C.fiesta.state(); });
  expect(s.beber).toBe(false);
  expect(s.games.map(g => g.id)).toEqual(['crono', 'tres']);
});

test('tragos: conversión de puntos, tragos nativos, tope, estadísticas y podio bebido/sobrio', async ({ page }) => {
  await adult(page);
  const { games } = await tables(page);
  const pickG = ids => ids.map(id => games.find(g => g.id === id));
  await seed(page, party(pickG(['crono', 'cartasbeber', 'bomba', 'tres']), { beber: true }));
  await page.goto('/games/crono/?fiesta=1');
  await page.evaluate(() => C.ready);
  // crono no es de beber: puntos → tragos para los que pierden (último 2, resto por debajo 1)
  await page.evaluate(() => C.fiesta.roundDone({ Ana: 5, Luis: 2, Eva: 0 }));
  expect(await page.evaluate(() => C.fiesta.scores())).toEqual({ Eva: 2, Luis: 1, Ana: 0 });
  await expect(page.locator('.fiesta-tr h2')).toContainText('tragos');
  // juego de beber: los tragos van tal cual (con tope de 9 por ronda)
  await page.evaluate(() => { const s = C.fiesta.state(); s.current = 'cartasbeber'; localStorage.setItem('cartos.fiesta', JSON.stringify(s)); C.fiesta.roundDone({ Ana: 4, Luis: 50 }); });
  expect(await page.evaluate(() => C.fiesta.scores())).toEqual({ Luis: 10, Ana: 4, Eva: 2 });
  // juego con modo beber (bomba): también nativos
  await page.evaluate(() => { const s = C.fiesta.state(); s.current = 'bomba'; localStorage.setItem('cartos.fiesta', JSON.stringify(s)); C.fiesta.roundDone({ Eva: 3 }); });
  // todos empatados en un juego normal: nadie bebe
  await page.evaluate(() => { const s = C.fiesta.state(); s.current = 'crono'; localStorage.setItem('cartos.fiesta', JSON.stringify(s)); C.fiesta.roundDone({ Ana: 1, Luis: 1, Eva: 1 }); });
  expect(await page.evaluate(() => C.fiesta.scores())).toEqual({ Luis: 10, Eva: 5, Ana: 4 });
  const stats = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('cartos.')).map(k => localStorage.getItem(k)).join('\n'));
  expect(stats).toContain('tragosFiesta');
  await page.evaluate(() => C.fiesta.end());
  await expect(page.locator('.fiesta-pod > div')).toHaveText([/El más bebido.*Luis.*10 tragos/, /El más sobrio.*Ana.*4 tragos/]);
  await expect(page.locator('.fiesta-conf').first()).toBeAttached();
  expect(await page.evaluate(() => C.fiesta.active())).toBe(false);
});

test('tragos: los juegos de beber salen más en el sorteo', async ({ page }) => {
  await adult(page);
  await page.goto('/');
  await page.evaluate(() => C.ready);
  const n = await page.evaluate(() => {
    const games = [{ id: 'crono', name: 'c', emoji: 'x' }, { id: 'tres', name: 't', emoji: 'y' }, { id: 'ruleta', name: 'r', emoji: 'z', beber: true }];
    let beb = 0;
    for (let i = 0; i < 200; i++) {
      localStorage.setItem('cartos.fiesta', JSON.stringify({ players: ['A', 'B'], games, limit: {}, beber: true, round: 1, started: Date.now(), current: 'bomba', scores: {} }));
      C.fiesta.go(); if (/Ruleta|^r$/.test(document.querySelector('.fiesta-tr .fiesta-n').textContent)) beb++;
    }
    document.querySelector('.fiesta-tr')?.remove(); localStorage.removeItem('cartos.fiesta');
    return beb;
  });
  expect(n).toBeGreaterThan(80);   // peso ×3 → ~60 % (sin peso sería ~33 %)
});

// Una fiesta guardada no debe secuestrar los juegos abiertos a mano desde el menú (fallo visto en iPhone)
test('abrir un juego a mano con una fiesta guardada lo juega normal', async ({ page }) => {
  const { games } = await tables(page);
  await seed(page, party([games.find(g => g.id === 'bomba'), games.find(g => g.id === 'tres')]));
  await page.goto('/games/tres/');
  expect(await page.evaluate(async () => { await C.ready; return [C.fiesta.active(), C.fiesta.config('tres')]; })).toEqual([false, null]);
  await page.goto('/games/bomba/');
  expect(await page.evaluate(async () => { await C.ready; return C.fiesta.config('bomba'); })).toBe(null);
  await page.goto('/games/bomba/?fiesta=1');
  expect(await page.evaluate(async () => { await C.ready; return !!C.fiesta.config('bomba'); })).toBe(true);
});

test('una fiesta abandonada caduca a las 6 horas', async ({ page }) => {
  const { games } = await tables(page);
  await seed(page, party([games.find(g => g.id === 'bomba')], { started: Date.now() - 7 * 3600e3, touched: Date.now() - 7 * 3600e3 }));
  await page.goto('/games/bomba/?fiesta=1');
  expect(await page.evaluate(async () => { await C.ready; return [C.fiesta.active(), localStorage.getItem('cartos.fiesta')]; })).toEqual([false, 'null']);
});
