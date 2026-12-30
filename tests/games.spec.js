// Cada juego en modo un móvil: carga limpia, todos los campos de texto y una partida completa.
const { test, unlock, expect, typeErase, GAMES, readJSON } = require('./helpers');

const back = async page => { await page.locator('a.home:visible, a[href="../../"]:visible').first().click(); await expect(page.locator('#hub')).toBeVisible(); };

// Juegos aún en construcción (otras sesiones): se marcan como pendientes
const PENDING = (process.env.PENDING || '').split(',');

// Los juegos de beber solo se abren con el +18 desbloqueado
const BEBER = GAMES.filter(g => g.beber).map(g => g.id + ':');
test.beforeEach(async ({ page }, info) => { if (BEBER.some(b => info.title.startsWith(b))) await unlock(page); });

for (const g of GAMES) {
  test.describe(g.id, () => {
  test.fixme(PENDING.includes(g.id), 'en construcción');
  test(`${g.id}: carga sin errores y con enlace al hub`, async ({ page }) => {
    await page.goto(`/games/${g.id}/`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('.screen.on')).toHaveCount(1);
    await expect(page.locator('a[href="../../"]').first()).toBeAttached();
  });

  // Recorre todas las pantallas y en cada <input> de texto visible: escribir, borrar con Backspace e Intro
  test(`${g.id}: todos los campos de texto permiten escribir, borrar e Intro`, async ({ page }) => {
    await page.goto(`/games/${g.id}/`);
    await page.waitForLoadState('networkidle');
    const screens = await page.$$eval('.screen', s => s.map(x => x.id));
    const first = await page.locator('.screen.on').getAttribute('id');
    let n = 0;
    for (const id of screens) {
      for (let i = 0; ; i++) {
        await page.goto(`/games/${g.id}/`);
        await page.waitForLoadState('networkidle');
        await page.evaluate(id => document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)), id);
        const inputs = page.locator(['input:not([type])', 'input[type=text]', 'textarea'].map(s => `#${id} ${s}:visible`).join(', '));
        if (i >= await inputs.count()) break;
        const inp = inputs.nth(i); n++;
        await inp.click();
        await inp.pressSequentially('ab');
        await expect(inp, `${id} input ${i}`).toHaveValue(/ab$/);
        const v = await inp.inputValue();
        await inp.press('Backspace');
        await expect(inp, `Backspace en ${id} input ${i}`).toHaveValue(v.slice(0, -1));
        await inp.press('ControlOrMeta+a');
        await inp.press('Backspace');
        await expect(inp, `borrar todo en ${id} input ${i}`).toHaveValue('');
        await inp.pressSequentially('Ana');
        // Intro solo en la pantalla inicial: las demás dependen de un flujo previo (lo cubren los recorridos)
        if (id === first) await inp.press('Enter');
      }
    }
    test.info().annotations.push({ type: 'inputs', description: String(n) });
  });
  });
}

test('headup: dos rondas y resumen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => localStorage.setItem('secs', '5'));
  await page.clock.install();
  await page.goto('/games/headup/');
  for (let r = 0; r < 2; r++) {
    if (r === 0) await page.locator('#decks .deck').first().click(); else await page.click('#again');
    await expect(page.locator('#ready')).toBeVisible();
    await page.clock.runFor(3500);
    await expect(page.locator('#game')).toBeVisible();
    await page.click('#zOk'); await page.clock.runFor(800);
    await page.click('#zPass'); await page.clock.runFor(800);
    await page.click('#zOk');
    await page.clock.runFor(6000);
    await expect(page.locator('#summary')).toBeVisible();
    await expect(page.locator('#sOk')).toHaveText('2');
    await expect(page.locator('#list .row').first()).toBeVisible();
  }
  await page.click('#toHome');
  await expect(page.locator('#home')).toBeVisible();
  await back(page);
});

test('queprefieres: elegir, saltar, resumen y volver', async ({ page }) => {
  await page.goto('/games/queprefieres/');
  await expect(page.locator('#decks .deck').first()).toBeVisible();
  await page.click('#none');
  await expect(page.locator('#start')).toBeDisabled();
  await page.click('#all');
  await page.click('#start');
  await page.click('#ha'); await page.click('#next');
  await page.click('#hb'); await page.click('#next');
  await page.click('#skip');
  await expect(page.locator('#prog')).toHaveText(/^4\//);
  await page.click('#quit');
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#list > *')).toHaveCount(2);
  await page.click('#again');
  await back(page);
});

test('tabu: equipos, turnos y ganador', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/tabu/');
  await expect(page.locator('#cats .chip').first()).toBeVisible();
  const teams = page.locator('#teams input');
  await typeErase(teams.nth(0), 'Rojos');
  await typeErase(teams.nth(1), 'Azules');
  await page.click('#addTeam');
  await expect(teams).toHaveCount(3);
  await page.locator('#teams .x').last().click();
  await expect(teams).toHaveCount(2);
  await page.locator('#goal .chip', { hasText: '10 pts' }).click();
  await page.click('#start');
  await expect(page.locator('#passTeam')).toHaveText('Rojos');
  await page.click('#go');
  for (let i = 0; i < 11; i++) await page.click('#hit');
  await page.click('#miss');
  await page.click('#skip');
  await expect(page.locator('#word')).not.toBeEmpty();
  await page.clock.fastForward(61_000);
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endSum')).toContainText('+10');
  await page.click('#next');
  await expect(page.locator('#passTeam')).toHaveText('Azules');
  await page.click('#go'); await page.click('#hit');
  await page.clock.fastForward(61_000);
  await page.click('#next');
  await expect(page.locator('#win')).toBeVisible();
  await expect(page.locator('#winner')).toHaveText('Rojos');
  await page.click('#menu');
  await back(page);
});

test('bomba: jugadores, rondas hasta ganador', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/bomba/');
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await page.click('#plist .pl-add button');
  await typeErase(inp, 'Eva'); await inp.press('Enter');
  await expect(page.locator('#plist .pl-row')).toHaveCount(3);
  await expect(inp).toHaveValue('');
  await page.locator('#lives .chip[data-k="1"]').click();
  await page.waitForLoadState('networkidle');
  await page.click('#go');
  for (let r = 0; r < 2; r++) {
    await expect(page.locator('#round')).toBeVisible();
    await expect(page.locator('#rprompt')).not.toBeEmpty();
    await page.click('#arm');
    await page.click('#play'); await page.click('#play');
    await page.clock.fastForward(75_000);
    await expect(page.locator('#boom')).toBeVisible();
    await expect(page.locator('#score .srow')).toHaveCount(3);
    await page.click('#next');
  }
  await expect(page.locator('#win')).toBeVisible();
  await expect(page.locator('#winner')).not.toBeEmpty();
  await page.locator('#win a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('cartasbeber: aviso, reglas editables, robar cartas y ranking', async ({ page }) => {
  await page.goto('/games/cartasbeber/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await page.click('#plist .pl-add button');
  await expect(page.locator('#plist .pl-row')).toHaveCount(2);
  await page.click('#editBtn');
  await expect(page.locator('#edList .erow')).toHaveCount(13);
  const t = page.locator('#edList .field[data-f=t]').nth(2);
  await typeErase(t, 'Para mí'); await t.fill('Mala pata');
  await page.click('#edOk');
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#decks .chip[data-k="26"]').click();
  await page.click('#go');
  await expect(page.locator('#score .srow')).toHaveCount(2);
  await expect(page.locator('#scoreLbl')).toContainText('Puntos');
  for (let i = 0; i < 8; i++) {
    await page.click('#deck');
    await expect(page.locator('#card')).toContainText(/[♥♦♣♠]/);
    await expect(page.locator('#rule h2')).not.toBeEmpty();
    await expect(page.locator('#rule')).not.toContainText(/\bbebe/i);
    if (await page.locator('#picks .chip').count()) await page.locator('#picks .chip').first().click();
    const nr = page.locator('#ruleTxt');
    if (await nr.count()) { await typeErase(nr, 'Prohibido decir sí'); await nr.press('Enter'); await expect(page.locator('#act')).toContainText('Prohibido'); }
  }
  await expect(page.locator('#left')).toHaveText('18 cartas');
  await page.locator('#score button[data-d="1"]').first().click();
  await page.click('#endBtn');
  await expect(page.locator('#fin')).toBeVisible();
  await expect(page.locator('#rank .srow')).toHaveCount(2);
  await expect(page.locator('#finSub')).toContainText('8 cartas');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('ruleta: aviso, casillas editables, girar nombres y castigos, ranking', async ({ page }) => {
  await page.goto('/games/ruleta/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await typeErase(inp, 'Eva'); await page.click('#plist .pl-add button');
  await expect(page.locator('#plist .pl-row')).toHaveCount(3);
  await page.click('#editBtn');
  await expect(page.locator('#edList .erow')).toHaveCount(16);
  const nt = page.locator('#edTxt');
  await typeErase(nt, 'Baila'); await nt.fill('Bebe sin manos'); await nt.press('Enter');
  await expect(page.locator('#edList .erow')).toHaveCount(17);
  await page.click('#edOk');
  await expect(page.locator('#casillas')).toBeVisible();
  for (const i of [0, 1]) await page.locator('#edList [type=checkbox]').nth(i).uncheck();
  await page.click('#edOk');
  await expect(page.locator('#setup')).toBeVisible();
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#whos .chip[data-k=ruleta]').click();
  await page.click('#go');
  await expect(page.locator('#score .srow')).toHaveCount(3);
  await expect(page.locator('#scoreLbl')).toContainText('Puntos');
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('#spin')).toHaveText('Girar nombres');
    await page.click('#spin');
    await expect(page.locator('#spin')).toHaveText('Girar castigo', { timeout: 15000 });
    await expect(page.locator('#who')).toContainText(/Ana|Luis|Eva/);
    await page.click('#spin');
    await expect(page.locator('#res')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#res')).not.toContainText(/\bbebe/i);
    if (await page.locator('#picks .chip').count()) await page.locator('#picks .chip').first().click();
    const nr = page.locator('#ruleTxt');
    if (await nr.count()) { await typeErase(nr, 'Prohibido decir sí'); await nr.press('Enter'); await expect(page.locator('#act')).toContainText('Prohibido'); }
    if (/otra/i.test(await page.locator('#spin').textContent())) { await page.click('#spin'); await page.click('#spin'); await expect(page.locator('#res')).toBeVisible({ timeout: 15000 }); }
    await page.click('#spin');
  }
  await expect(page.locator('#left')).toContainText(/giros/);
  const box = await page.locator('#cv').boundingBox();
  await page.mouse.move(box.x + box.width * .8, box.y + box.height * .3);
  await page.mouse.down();
  for (let k = 1; k <= 6; k++) await page.mouse.move(box.x + box.width * .8, box.y + box.height * (.3 + k * .07), { steps: 1 });
  await page.mouse.up();
  await expect(page.locator('#spin')).toHaveText('Girar castigo', { timeout: 15000 });
  await page.locator('#score button[data-d="1"]').first().click();
  await page.click('#endBtn');
  await expect(page.locator('#fin')).toBeVisible();
  await expect(page.locator('#rank .srow')).toHaveCount(3);
  await expect(page.locator('#finSub')).toContainText(/puntos?/);
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('reglas: aviso, reglas propias, reglas que caducan, pillado y ranking', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/reglas/');
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.click('#miasBtn');
  const mt = page.locator('#miTxt');
  await typeErase(mt, 'Prohibido'); await mt.fill('Prohibido decir pizza, quien lo diga bebe'); await mt.press('Enter');
  await expect(page.locator('#miList .erow')).toHaveCount(1);
  await page.click('#miBack');
  await page.locator('#everys .chip[data-k="2"]').click();
  await page.locator('#maxs .chip[data-k="3"]').click();
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.click('#go');
  await expect(page.locator('#pop')).toBeVisible();
  await page.click('#pop');
  await expect(page.locator('#rules .rule')).toHaveCount(1);
  for (let i = 0; i < 3; i++) { await page.click('#nowBtn'); await page.click('#pop'); }
  await expect(page.locator('#rules .rule')).toHaveCount(3);
  await expect(page.locator('#rules')).not.toContainText(/\bbebe/i);
  await page.clock.runFor(2 * 60000 + 2000);
  await expect(page.locator('#pop')).toBeVisible();
  await page.click('#pop');
  await expect(page.locator('#count')).toHaveText('5 reglas');
  await page.click('#pillBtn');
  await page.locator('#picks .chip', { hasText: 'Luis' }).click();
  await expect(page.locator('#score .srow').nth(1).locator('b')).toHaveText('1');
  await page.clock.runFor(7 * 60000);
  await page.click('#pop');
  await page.click('#endBtn');
  await expect(page.locator('#rank .srow')).toHaveCount(2);
  await expect(page.locator('#finSub')).toContainText('1 punto');
});

test('reyvaso: aviso, cartas editables, vaso que se llena, último rey y ranking', async ({ page }) => {
  await page.goto('/games/reyvaso/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.click('#editBtn');
  await expect(page.locator('#edList .erow')).toHaveCount(13);
  const t = page.locator('#edList .field[data-f=t]').nth(2);
  await typeErase(t, 'Para mí'); await t.fill('Mala pata');
  await page.click('#edOk');
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#decks .chip[data-k="26"]').click();
  await page.click('#go');
  await expect(page.locator('#kings')).toHaveText('👑 0/2');
  await expect(page.locator('#scoreLbl')).toContainText('Puntos');
  let n = 0;
  while (!(await page.locator('#rule.final').count())) {
    await page.click('#deck'); n++;
    await expect(page.locator('#card')).toContainText(/[♥♦♣♠]/);
    await expect(page.locator('#rule')).not.toContainText(/\bbebe|vaso del/i);
    if (await page.locator('#picks .chip').count()) await page.locator('#picks .chip').first().click();
    const nr = page.locator('#ruleTxt');
    if (await nr.count()) { await typeErase(nr, 'Prohibido decir sí'); await nr.press('Enter'); await expect(page.locator('#act')).toContainText('Prohibido'); }
  }
  expect(Number(await page.locator('#vaso').getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  await expect(page.locator('#kings')).toHaveText('👑 2/2');
  await expect(page.locator('#rule')).toContainText('bote del rey');
  await expect(page.locator('#deck')).toHaveText('Ver ranking');
  await page.click('#deck');
  await expect(page.locator('#rank .srow')).toHaveCount(2);
  await expect(page.locator('#finSub')).toContainText(`${n} cartas`);
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('mayormenor: aviso, probabilidades, racha, plantarse, fallo con tope y ranking', async ({ page }) => {
  await page.goto('/games/mayormenor/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#caps .chip[data-k="3"]').click();
  await page.click('#go');
  await expect(page.locator('#left')).toHaveText('51 cartas');
  await expect(page.locator('#card')).toContainText(/[♥♦♣♠]/);
  await expect(page.locator('#gMayor small')).toContainText('%');
  await expect(page.locator('#scoreLbl')).toContainText('Puntos');
  await expect(page.locator('#plant')).toBeDisabled();
  const seen = [];
  for (let i = 0; i < 10; i++) { seen.push(await page.locator('#card div').first().textContent()); await page.click('#gIgual'); }
  const rk = c => 'A,2,3,4,5,6,7,8,9,10,J,Q,K'.split(',').indexOf(c.slice(0, -1)) + 13 * '♥♠♦♣'.indexOf(c.slice(-1));
  const idx = seen.map(rk);
  expect(new Set(seen).size).toBe(10);
  expect(idx.every((v, i) => !i || Math.abs(v - idx[i - 1]) === 1)).toBe(false);
  let planted = false, failed = false;
  for (let i = 0; i < 40 && !(planted && failed); i++) {
    const pM = parseInt(await page.locator('#gMayor small').textContent()), pm = parseInt(await page.locator('#gMenor small').textContent());
    const racha = +(await page.locator('#racha').textContent());
    if (!planted && racha >= 1) { await page.click('#plant'); planted = true; await expect(page.locator('#msg')).toContainText('se planta'); continue; }
    await page.click(planted ? (pM >= pm ? '#gMenor' : '#gMayor') : (pM >= pm ? '#gMayor' : '#gMenor'));
    if (await page.locator('#msg.bad').count()) {
      failed = true;
      await expect(page.locator('#msg')).toContainText(/suma [1-3] punto/);
      await expect(page.locator('#msg')).not.toContainText(/bebe/);
    }
  }
  expect(failed).toBe(true);
  await page.click('#endBtn');
  await expect(page.locator('#rank .srow')).toHaveCount(2);
  await expect(page.locator('#finSub')).toContainText('cartas');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('bus: aviso, elegir pasajero, fallo vuelve a fila 1, llegada, récord y tope', async ({ page }) => {
  await page.goto('/games/bus/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.locator('#who .chip[data-k=Luis]').click();
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#caps .chip[data-k="5"]').click();
  await page.click('#go');
  await expect(page.locator('#rider')).toContainText('Luis');
  await expect(page.locator('#cards .bu-c.back')).toHaveCount(4);
  // respuesta correcta mirando la siguiente carta (null si no hay ninguna)
  const answer = () => page.evaluate(() => {
    const c = S.deck[S.deck.length - 1] || null, r = S.row, i = r.length;
    if (!c) return null;
    if (i === 0) return c.red ? 'roja' : 'negra';
    if (i === 1) return c.v > r[0].v ? 'mayor' : c.v < r[0].v ? 'menor' : null;
    if (i === 2) { const lo = Math.min(r[0].v, r[1].v), hi = Math.max(r[0].v, r[1].v); return c.v > lo && c.v < hi ? 'dentro' : c.v < lo || c.v > hi ? 'fuera' : null; }
    return c.s;
  });
  const wrong = await page.evaluate(() => S.deck[S.deck.length - 1].red ? 'negra' : 'roja');
  await page.click(`#opts [data-g=${wrong}]`);
  await expect(page.locator('#msg')).toContainText('suma 1 punto');
  await expect(page.locator('#msg')).not.toContainText('bebe');
  await expect(page.locator('#drinks')).toHaveText('1');
  await page.click('#retry');
  await expect(page.locator('#tries')).toHaveText('2');
  await expect(page.locator('#cards .bu-c.back')).toHaveCount(4);
  for (let k = 0; k < 40 && !(await page.locator('#off').count()); k++) {
    if (await page.locator('#retry').count()) { await page.click('#retry'); continue; }
    const a = await answer();
    if (a) await page.click(`#opts [data-g="${a}"]`);
    else await page.locator('#opts [data-g]').first().click();
  }
  await expect(page.locator('#msg')).toContainText('baja del bus');
  await expect(page.locator('#cards .bu-c:not(.back)')).toHaveCount(4);
  const tries = +(await page.locator('#tries').textContent());
  await page.click('#off');
  await expect(page.locator('#finSub')).toContainText(`Luis: ${tries} intentos`);
  expect(await page.evaluate(() => C.statsData().games.bus.max.intentos)).toBe(tries);
  // tope: 5 fallos seguidos te bajan del bus
  await page.click('#again');
  await page.click('#go');
  for (let k = 0; k < 5; k++) {
    const w = await page.evaluate(() => S.deck[S.deck.length - 1].red ? 'negra' : 'roja');
    await page.click(`#opts [data-g=${w}]`);
    if (k < 4) await page.click('#retry');
  }
  await expect(page.locator('#msg')).toContainText('Tope de 5');
  await page.click('#off');
  await expect(page.locator('#finT')).toHaveText('Tope alcanzado');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('reflejos: aviso, zonas, adelantarse, multitouch, último bebe, récord y fin', async ({ page }) => {
  await page.goto('/games/reflejos/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.locator('#counts .chip[data-k="2"]').click();
  await page.locator('#seats [data-s="0"] .chip[data-k=Luis]').click();
  await page.locator('#rounds .chip[data-k="3"]').click();
  await page.locator('#modes .chip[data-k=alc]').click();
  await page.click('#go');
  const z = page.locator('.rf-z');
  await expect(z).toHaveCount(2);
  await expect(z.nth(0)).toHaveClass(/up/);
  await expect(z.nth(0)).toContainText('Luis');
  const down = (i, id) => z.nth(i).dispatchEvent('pointerdown', { pointerId: id, isPrimary: id === 1, pointerType: 'touch' });
  // ronda 1: Ana se adelanta
  await page.click('#next');
  await down(1, 1);
  await expect(z.nth(1)).toContainText('Te adelantaste');
  await expect(z.nth(0)).toContainText('Ana se adelanta: bebe 1 trago');
  // ronda 2: señal, Luis toca antes que Ana (dos dedos a la vez)
  await expect(page.locator('#next')).toHaveText(/Ronda 2\/3/);
  await page.click('#next');
  await page.evaluate(() => fire());
  await down(0, 5); await page.waitForTimeout(30); await down(1, 6);
  await expect(z.nth(0)).toHaveClass(/win/);
  await expect(z.nth(1)).toHaveClass(/lose/);
  await expect(z.nth(1)).toContainText('Ana: bebe 1 trago');
  expect(await page.evaluate(() => C.statsData().games.reflejos.max.mejor)).toBeLessThan(0);
  // ronda 3: nadie toca y bebe todo el mundo
  await page.click('#next');
  await page.evaluate(() => fire());
  await expect(z.nth(0)).toContainText('Ni ha tocado', { timeout: 5000 });
  await expect(page.locator('#next')).toHaveText(/Resultados/);
  await page.click('#next');
  await expect(page.locator('#finT')).toContainText('Luis');
  await expect(page.locator('#finTbl tr').first()).toContainText('1 ⚡');
  await expect(page.locator('#finSub')).toContainText('Récord');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('piramide: aviso, reparto secreto, farol, demuéstralo, memoria y ranking', async ({ page }) => {
  await page.goto('/games/piramide/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.locator('#rowsC .chip[data-k="4"]').click();
  await page.click('#go');
  for (const who of ['Ana', 'Luis']) {
    await expect(page.locator('#dealWho')).toContainText(who);
    await expect(page.locator('#hand .pi-c')).toHaveCount(0);
    await expect(page.locator('#dealOk')).toBeDisabled();
    await page.locator('#hold').dispatchEvent('pointerdown');
    await expect(page.locator('#hand .pi-c')).toHaveCount(4);
    await page.locator('#hold').dispatchEvent('pointerup');
    await expect(page.locator('#hand .pi-c')).toHaveCount(0);
    await page.click('#dealOk');
  }
  await expect(page.locator('#pyr .pi-c')).toHaveCount(10);
  await page.click('#flip');
  await expect(page.locator('#rowLbl')).toContainText('Fila 1');
  const anaHas = await page.evaluate(() => S.hands.Ana.some(x => x.v === S.pyr[S.idx].v));
  await page.click('#opts [data-act=claim][data-p=Ana]');
  await page.click('#opts [data-act=target][data-p=Luis]');
  await page.click('#prove');
  await expect(page.locator('#msg')).toContainText(anaHas ? 'la tenía' : 'Farol pillado');
  await expect(page.locator('#msg')).toContainText(`${anaHas ? 'Luis' : 'Ana'} suma 2 puntos`);
  await expect(page.locator('#opts [data-act=claim]')).toHaveCount(1);
  for (let i = 0; i < 9; i++) await page.click('#flip');
  await expect(page.locator('#rowLbl')).toContainText('Fila 4');
  await page.click('#flip');
  for (const who of ['Ana', 'Luis']) {
    await expect(page.locator('#memWho')).toContainText(who);
    await page.click('#memShow');
    await expect(page.locator('#memHand .pi-c')).toHaveCount(4);
    await page.locator('#memHits .chip[data-k="3"]').click();
  }
  await expect(page.locator('#rank .srow')).toHaveCount(2);
  await expect(page.locator('#finSub')).toContainText('10 cartas');
  await expect(page.locator('#rank')).toContainText('🧠3/4');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('ranking: modo grupo y modo secreto', async ({ page }) => {
  await page.goto('/games/ranking/');
  await expect(page.locator('#cats .chip').first()).toBeVisible();
  await page.click('#start');
  await expect(page.locator('#list .it')).toHaveCount(5);
  const first = await page.locator('#list .it .t').first().textContent();
  await page.locator('#list .it').first().locator('[data-mv="1"]').click();
  await expect(page.locator('#list .it .t').nth(1)).toHaveText(first);
  await page.click('#done');
  await expect(page.locator('#roundLbl')).toHaveText('Ronda 2');
  await page.click('#histBtn');
  await expect(page.locator('#histList .card')).toHaveCount(1);
  await page.click('#newGame');
  await page.locator('#modes [data-m="secreto"]').click();
  const inp = page.locator('#pls .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await page.click('#pls .pl-add button');
  await expect(page.locator('#pls .pl-row')).toHaveCount(2);
  await page.click('#start');
  for (let r = 0; r < 2; r++) {
    // Empieza cada ronda un jugador distinto
    for (const who of r ? ['Luis', 'Ana'] : ['Ana', 'Luis']) {
      await expect(page.locator('#passWho')).toContainText(who);
      await page.click('#passGo');
      await page.locator('#list .it').nth(2).locator('[data-mv="-1"]').click();
      await page.click('#done');
    }
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#resScores .score')).toHaveCount(2);
    await expect(page.locator('#resAvg li')).toHaveCount(5);
    if (r === 0) await page.click('#next');
  }
  await page.click('#resHist');
  await expect(page.locator('#totals .score')).toHaveCount(2);
  await page.click('#newGame');
  await back(page);
});

test('quien: un móvil, varias frases y marcador', async ({ page }) => {
  await page.goto('/games/quien/');
  await expect(page.locator('#cats .chip').first()).toBeVisible();
  await page.click('#localBtn');
  const inp = page.locator('#lpPick .pl-add input');
  await expect(page.locator('#lpGo')).toBeDisabled();
  for (const n of ['Ana', 'Luis', 'Eva']) { await typeErase(inp, n); await inp.press('Enter'); }
  await expect(page.locator('#lpPick .pl-row')).toHaveCount(3);
  await page.locator('#lpPick .pl-row .pl-on').last().click();
  await expect(page.locator('#lpPick .pl-row.off')).toHaveCount(1);
  await page.click('#lpGo');
  for (let r = 1; r <= 3; r++) {
    await expect(page.locator('#lRound')).toContainText(`Ronda ${r}`);
    await expect(page.locator('#lText')).not.toBeEmpty();
    await page.locator('#lVote .pl').first().click();
    await expect(page.locator('#lWin')).toContainText('Ana');
    if (r < 3) await page.click('#lNext');
  }
  await expect(page.locator('#lScore .bar').first()).toContainText('3');
  await page.click('#lEnd');
  await back(page);
});

// Modo beber: solo visible con +18; aviso una vez; puntos → tragos y ranking final
const adultOn = async (page, url) => {
  await page.goto(url);
  await unlock(page);
  await page.reload();
  page.on('dialog', d => d.accept());
};

test('quien: modo beber con tragos y ranking', async ({ page }) => {
  await page.goto('/games/quien/');
  await expect(page.locator('#cats .chip').first()).toBeVisible();
  await expect(page.locator('#beberRow')).toBeHidden();
  await adultOn(page, '/games/quien/');
  await expect(page.locator('#beberRow')).toBeVisible();
  await page.check('#optBeber');
  await page.click('#localBtn');
  const inp = page.locator('#lpPick .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#lpGo');
  await expect(page.locator('#lHint')).toContainText('bebe 2');
  await page.locator('#lVote .pl').first().click();
  await expect(page.locator('#lWin')).toContainText('Ana bebe 2');
  await page.click('#lEnd');
  await expect(page.locator('#tragos')).toBeVisible();
  await expect(page.locator('#tList .bar').first()).toContainText('2 🍻');
});

test('yonunca: modo beber con tragos y ranking', async ({ page }) => {
  await page.goto('/games/yonunca/');
  await expect(page.locator('#lvls .chip').first()).toBeVisible();
  await expect(page.locator('#beberRow')).toBeHidden();
  await adultOn(page, '/games/yonunca/');
  await expect(page.locator('#beberRow')).toBeVisible();
  await page.check('#optBeber');
  const inp = page.locator('#plList .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#playBtn');
  await expect(page.locator('#lHint')).toContainText('bebe 1');
  await page.locator('#lPl .pl').first().click();
  await expect(page.locator('#lPl .pl').first()).toContainText('1 🍻');
  await page.click('#lEnd');
  await expect(page.locator('#endTitle')).toContainText('Ranking de tragos');
  await expect(page.locator('#endList .bar').first()).toContainText('1 🍻');
});

test('verdadreto: modo beber, negarse bebe 2 y ranking de tragos', async ({ page }) => {
  await page.goto('/games/verdadreto/');
  await expect(page.locator('#lvls .chip').first()).toBeVisible();
  await expect(page.locator('#beberRow')).toBeHidden();
  await adultOn(page, '/games/verdadreto/');
  await expect(page.locator('#beberRow')).toBeVisible();
  await page.check('#optBeber');
  await page.click('[data-m=grupo]');
  const inp = page.locator('#pList .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#start');
  await page.click('#spinBtn');
  await expect(page.locator('#chRules')).toContainText('Te niegas: bebes 2');
  await page.locator('#choose [data-c=v]').click();
  await page.click('#pass');
  await expect(page.locator('#mini')).toContainText('2 🍻');
  await page.click('#rankBtn');
  await expect(page.locator('#rTitle')).toContainText('Ranking de tragos');
  await expect(page.locator('#rList .rk').first()).toContainText('2 🍻');
});

test('bomba: modo beber, a quien le explota bebe y ranking de tragos', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/bomba/');
  await expect(page.locator('#extra [data-k=beber]')).toHaveCount(0);
  await adultOn(page, '/games/bomba/');
  await page.locator('#extra [data-k=beber]').click();
  await expect(page.locator('#extra [data-k=beber]')).toHaveClass(/sel/);
  const inp = page.locator('#plist .pl-add input');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.locator('#lives .chip[data-k="1"]').click();
  await page.waitForLoadState('networkidle');
  await page.click('#go');
  await page.click('#arm');
  await page.clock.fastForward(75_000);
  await expect(page.locator('#boomsub')).toContainText('bebe 1');
  await expect(page.locator('#score .srow.sel')).toContainText('1 🍻');
  await page.click('#next');
  await expect(page.locator('#win')).toBeVisible();
  await expect(page.locator('#wtragos')).toBeVisible();
  await expect(page.locator('#wlist .srow').first()).toContainText('1 🍻');
});

test('tres: modo beber, si no llegas bebes y ranking de tragos', async ({ page }) => {
  await page.goto('/games/tres/');
  await expect(page.locator('#beberBox')).toBeHidden();
  await adultOn(page, '/games/tres/');
  await page.click('#plays [data-k=local]');
  await page.click('#beberChip');
  await expect(page.locator('#beberChip')).toHaveClass(/sel/);
  const inp = page.locator('#plist .pl-add input');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#times [data-k="3"]');
  await page.click('#go');
  await expect(page.locator('#meta')).toContainText('si no llegas, bebes');
  await page.click('#start');
  await expect(page.locator('#vote')).toBeVisible({ timeout: 10000 });
  await page.click('#no');
  await expect(page.locator('#last')).toContainText('bebe 1');
  await page.click('#quit');
  await expect(page.locator('#winner')).toContainText('Ranking de tragos');
  await expect(page.locator('#rank .srow').first()).toContainText('1 🍻');
});

test('escala: un móvil, dos rondas', async ({ page }) => {
  await page.goto('/games/escala/');
  await page.click('#localBtn');
  const inp = page.locator('#pList .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await page.click('#pList .pl-add button');
  await expect(page.locator('#pList .pl-row')).toHaveCount(2);
  await page.click('#pGo');
  for (const who of ['Ana', 'Luis']) {
    await expect(page.locator('#passWho')).toHaveText(`Pistero: ${who}`);
    const pick = page.locator('#pick button');
    if (await pick.count()) await pick.first().click();
    const box = await page.locator('#hold').boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down();
    await expect(page.locator('#holdNum')).toBeVisible();
    const secret = +(await page.locator('#holdNum').textContent());
    await page.mouse.up();
    await page.click('#passOk');
    await page.locator('#guessRange').fill(String(secret));
    await expect(page.locator('#guessNum')).toHaveText(String(secret));
    await page.click('#guessOk');
    await expect(page.locator('#revMsg')).toContainText(`Era el ${secret}`);
    await expect(page.locator('#revScores .row')).toHaveCount(2);
    await page.click('#nextBtn');
  }
  await expect(page.locator('#passRound')).toHaveText('3');
  await page.goto('/');
});

test('mentira: grupo 10 rondas y contrarreloj', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/mentira/');
  await expect(page.locator('#temas .chip').first()).toBeVisible();
  await page.locator('.mode[data-m="grupo"]').click();
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('#hScore')).toContainText(`${i}/10`);
    await page.locator('#lVote button').nth(i % 2).click();
    await expect(page.locator('#lRev')).toBeVisible();
    await page.click('#lNext');
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#eSub')).toContainText('de 10');
  await page.locator('#end .btn.sec').click();
  // En WebKit el reloj falso no mueve requestAnimationFrame
  if (test.info().project.name === 'webkit') return;
  await page.locator('.mode[data-m="reloj"]').click();
  for (let i = 0; i < 3; i++) { await page.locator('#lVote button').first().click(); await page.clock.runFor(600); }
  await page.clock.runFor(61_000);
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#eSub')).toContainText('aciertos de 3');
  await page.click('#again');
  await expect(page.locator('#play')).toBeVisible();
  await page.click('#quit');
  await back(page);
});

test('mayoria: un móvil, votos en secreto y marcador', async ({ page }) => {
  await page.goto('/games/mayoria/');
  await page.click('#localBtn');
  while (await page.locator('#pList .pl-row').count()) await page.locator('#pList [data-a=del]').first().click();
  const inp = page.locator('#pList .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  for (const n of ['Luis', 'Eva']) { await typeErase(inp, n); await page.click('#pList .pl-add button'); }
  await expect(page.locator('#pList .pl-row')).toHaveCount(3);
  await page.click('#pGo');
  for (const [who, i] of [['Ana', 0], ['Luis', 0], ['Eva', 1]]) {
    await expect(page.locator('#passWho')).toContainText(who);
    await page.click('#passOk');
    await page.locator('#opts button').nth(i).click();
  }
  await expect(page.locator('#revOpts .res.win')).toHaveCount(1);
  await expect(page.locator('#revScores .row')).toHaveCount(3);
  await expect(page.locator('#revScores .row').first()).toContainText('1');
  await page.click('#nextBtn');
  await expect(page.locator('#passRound')).toHaveText('2');
  await page.goto('/');
});

test('brindis: aviso, brindis propios, variantes, marcar jugadores, sin repetir y ranking', async ({ page }) => {
  await page.goto('/games/brindis/');
  await expect(page.locator('#aviso')).toBeVisible();
  await page.click('#ageOk');
  await expect(page.locator('#cats .chip[data-k=adulto]')).toHaveCount(1);
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  await typeErase(inp, 'Ana'); await inp.press('Enter');
  await typeErase(inp, 'Luis'); await inp.press('Enter');
  await page.click('#miasBtn');
  const mt = page.locator('#miTxt');
  await typeErase(mt, 'Brindan los que hayan venido en bici'); await mt.press('Enter');
  await expect(page.locator('#miList .erow')).toHaveCount(1);
  await expect(page.locator('#miList')).toContainText('Brindan los que hayan venido en bici');
  await page.click('#miBack');
  await page.locator('#vars .chip[data-k=por]').click();
  await page.locator('#vars .chip[data-k=inverso]').click();
  await page.locator('#lims .chip[data-k="15"]').click();
  await page.locator('#modes .chip[data-k=puntos]').click();
  await page.click('#go');
  await expect(page.locator('#card')).toContainText('hayan venido en bici');
  await expect(page.locator('#count')).toHaveText('Brindis 1/15');
  await page.evaluate(() => { S.cur.k = 'doble'; render(); });
  await expect(page.locator('#tag')).toContainText('suman 2');
  await page.locator('#picks .chip', { hasText: 'Luis' }).click();
  await page.click('#next');
  await expect(page.locator('#sc')).toContainText('Luis 2');
  const seen = new Set();
  for (let i = 0; i < 13; i++) {
    const t = await page.locator('#card').innerText();
    expect(seen.has(t)).toBe(false); seen.add(t);
    if (i === 0) { await page.evaluate(() => { S.cur.k = 'normal'; render(); }); await page.locator('#picks .chip', { hasText: 'Ana' }).click(); }
    await page.click('#next');
  }
  await expect(page.locator('#count')).toHaveText('Brindis 15/15');
  await page.click('#next');
  await expect(page.locator('#fin')).toBeVisible();
  await expect(page.locator('#rank .srow').first()).toContainText('Luis');
  await expect(page.locator('#finSub')).toContainText('15 brindis · 3 puntos');
  await page.locator('#fin a[href="../../"]').click();
  await expect(page.locator('#hub')).toBeVisible();
});

test('apuestas: un móvil, apuestas secretas con tapado, cuotas, anular, fichas y fin', async ({ page }) => {
  page.on('dialog', d => d.accept());
  await page.goto('/games/apuestas/');
  await page.click('#ageOk');
  await page.click('#localBtn');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#localGo');
  expect(await page.evaluate(() => TPL.length)).toBeGreaterThanOrEqual(100);
  await page.click('#tplBtn');
  await page.locator('#kinds .chip[data-k=l]').click();
  await page.fill('#qIn', '¿Qué saldrá en la moneda?');
  await typeErase(page.locator('#optIn'), 'Cara, Cruz'); await page.locator('#optIn').press('Enter');
  const bet = async (who, opt, n) => {
    await expect(page.locator('#pass')).toBeVisible();
    await expect(page.locator('#passWho')).toHaveText(who);
    await page.click('#passOk');
    if (!opt) return page.click('#noBet');
    await page.locator('#opts .opt', { hasText: opt }).click();
    await page.locator(`#stakes .chip[data-n="${n}"]`).click();
    await page.click('#betBtn');
  };
  await bet('Ana', 'Cara', 2); await bet('Luis', 'Cruz', 3); await bet('Eva', 'Cruz', 1);
  await expect(page.locator('#reveal')).toContainText('Ana 2');
  await page.locator('.win', { hasText: 'Cara' }).click();
  // 3 apostantes, 1 acierta → cuota ×3, tope 6
  await expect(page.locator('#last')).toContainText('Ana acierta (2 tragos ×3) → reparte 6 tragos');
  await expect(page.locator('#last')).toContainText('Luis falla (Cruz) → bebe 3 tragos');
  // apuesta de jugadores, anulada
  await page.locator('#kinds .chip[data-k=p]').click();
  await page.fill('#qIn', '¿Quién irá antes al baño?');
  await page.click('#openBtn');
  await bet('Ana', 'Luis', 1); await bet('Luis', null); await bet('Eva', 'Ana', 1);
  await page.click('#voidBtn');
  await expect(page.locator('#last')).toContainText('anulada');
  await expect(page.locator('#hist li')).toHaveCount(2);
  await page.click('#endBtn');
  await expect(page.locator('#winner')).toHaveText('Ana gana');
  expect(await page.evaluate(() => C.statsData().games.apuestas.p.Luis.bebe)).toBe(3);
});

const espiaHold = async page => { const f = page.locator('#flip'); await f.dispatchEvent('pointerdown'); await f.dispatchEvent('pointerup'); };
const espiaSetup = async page => {
  await page.goto('/games/espia/');
  await page.locator('#modeSeg [data-m=local]').click();
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva']) { await typeErase(inp, n); await inp.press('Enter'); }
  await expect(page.locator('#plist .pl-row')).toHaveCount(3);
  await page.click('#go');
  for (const n of ['Ana', 'Luis', 'Eva']) {
    await expect(page.locator('#iam')).toContainText(n);
    await page.click('#iam');
    await expect(page.locator('#done')).toBeDisabled();
    await espiaHold(page);
    await page.click('#done');
  }
  await expect(page.locator('#clock')).toBeVisible();
};

test('espia: un móvil, preguntas, acusar, tachar lugares, el espía adivina y marcador', async ({ page }) => {
  page.on('dialog', d => d.accept());
  await espiaSetup(page);
  const asker = (await page.locator('.asker').textContent()).replace('🎤', '').trim();
  await page.locator('#targets button:not([disabled])').first().click();
  await expect(page.locator('.asker')).not.toContainText(asker);
  await expect(page.locator('#targets button[disabled]')).toHaveCount(1);
  await page.locator('#places summary').click();
  const pl = page.locator('#pgrid button').first();
  await pl.click(); await expect(pl).toHaveClass('x');
  await page.click('#accuse');
  await page.locator('#vgrid .vp').first().click();
  await page.click('#acc');
  await expect(page.locator('#ayes')).toBeVisible();
  await page.click('#ano');
  await expect(page.locator('#clock')).toBeVisible();
  await page.click('#unmask');
  const place = await page.evaluate(() => H.place);
  await page.locator('#pgrid button', { hasText: new RegExp(`^${place}$`) }).click();
  await page.click('#gsend');
  await expect(page.locator('.stamp')).toHaveText('GANA EL ESPÍA');
  await expect(page.locator('#score .pl')).toHaveCount(3);
  await expect(page.locator('#score .pl').first()).toContainText('4');
  await page.click('#again');
  await expect(page.locator('#iam')).toBeVisible();
});

test('espia: se acaba el tiempo y votación final', async ({ page }) => {
  await page.clock.install();
  await espiaSetup(page);
  await page.clock.runFor(8 * 60_000 + 2000);
  await expect(page.locator('#fv')).toBeVisible();
  const spy = await page.evaluate(() => H.spy);
  await page.locator(`#vgrid .vp[data-id="${spy}"]`).click();
  await page.click('#fv');
  await expect(page.locator('.stamp')).toHaveText('GANA EL GRUPO');
});

test('encuesta: un móvil, votos tapados, apuesta del grupo, recuento y ranking', async ({ page }) => {
  await page.goto('/games/encuesta/');
  await page.evaluate(() => { localStorage.setItem('cartos.encuesta.len', '5'); localStorage.setItem('cartos.settings', JSON.stringify({ reduceMotion: true })); });
  await page.reload();
  await page.click('#localBtn');
  while (await page.locator('#pList .pl-row').count()) await page.locator('#pList [data-a=del]').first().click();
  const inp = page.locator('#pList .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#pGo');
  const seen = new Set();
  for (let r = 1; r <= 5; r++) {
    for (const [who, v] of [['Ana', 0], ['Luis', 0], ['Eva', 1]]) {
      await expect(page.locator('#passWho')).toHaveText(who);
      await page.click('#passOk');
      const q = await page.locator('#voteQ').innerText();
      if (who === 'Ana') { expect(seen.has(q)).toBe(false); seen.add(q); }
      await page.locator('#yn button').nth(v).click();
    }
    await expect(page.locator('#gList .gr')).toHaveCount(3);
    if (r === 1) { await page.locator('#gList .gr').nth(0).locator('[data-d="-1"]').click(); await page.locator('#gList .gr').nth(1).locator('[data-d="1"]').click(); }
    await page.click('#guessOk');
    await expect(page.locator('#revN')).toHaveText('2');
    if (r === 1) {
      await expect(page.locator('#revYes')).toContainText('Ana, Luis');
      await expect(page.locator('#revScores .row').first()).toContainText('Eva');
      await expect(page.locator('#revScores .row').first()).toContainText('3');
    }
    await page.click('#nextBtn');
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endList .row')).toHaveCount(3);
  expect(await page.evaluate(() => C.statsData().games.encuesta.p.Eva.clava)).toBe(5);
});

test('pasa: jugadores, siguiente, no vale, pillado y ranking', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/pasa/');
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.locator('#pens .chip[data-k="castigos"]').click();
  await page.waitForLoadState('networkidle');
  await page.click('#go');
  for (let r = 0; r < 5; r++) {
    await expect(page.locator('#ready')).toBeVisible();
    await page.click('#start');
    await expect(page.locator('#q')).not.toBeEmpty();
    const q = await page.locator('#q').textContent();
    await expect(page.locator('#who')).toContainText('Ana');
    await page.click('#novale');
    await expect(page.locator('.nov')).toBeVisible();
    await page.click('#next');
    await expect(page.locator('#q')).toHaveText(q);   // bloqueado: tiene que decir otra
    await page.clock.runFor(1600);
    await page.click('#next');
    await expect(page.locator('#who')).toContainText('Luis');
    await page.clock.runFor(85_000);
    await expect(page.locator('#caught')).toBeVisible();
    await expect(page.locator('#score .srow.sel')).toContainText('Luis');
    await page.locator('#score .srow').first().click();
    await page.click('#cont');
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#winner')).toContainText('Luis');
  await expect(page.locator('#rank .srow')).toHaveCount(2);
});

test('selfie: sin cámara, categorías, votos y ranking', async ({ page }) => {
  await page.goto('/games/selfie/');
  await page.evaluate(() => localStorage.setItem('cartos.selfie.cfg', JSON.stringify({ cats: ['grupo'], cam: 'none', len: '5', vote: 'on' })));
  await page.reload();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await expect(page.locator('#cats .chip[data-k="adultos"]')).toHaveCount(0);
  await page.click('#go');
  const seen = new Set();
  for (let r = 0; r < 5; r++) {
    await expect(page.locator('#reto')).toBeVisible();
    await expect(page.locator('#shoot')).toBeHidden();
    await expect(page.locator('#rtag')).toHaveText('Grupo');
    await expect(page.locator('#who')).toContainText(r % 2 ? 'Luis' : 'Ana');
    seen.add(await page.locator('#q').textContent());
    await page.click('#done');
    await page.click('#pnext');
    await expect(page.locator('#photo')).toBeVisible();   // sin voto no avanza
    await page.locator('#stars button').nth(r % 2 ? 1 : 4).click();
    await page.click('#pnext');
  }
  expect(seen.size).toBe(5);
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#winner')).toContainText('Ana');
  await expect(page.locator('#rank .srow').first()).toContainText('15');
});

test.describe('selfie con cámara simulada', () => {
  test('selfie: cuenta atrás, foto con marco, álbum, borrar y collage', async ({ browserName, baseURL }) => {
    test.skip(browserName !== 'chromium', 'flags de cámara falsa solo en Chromium');
    test.setTimeout(90_000);
    const browser = await require('@playwright/test').chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, locale: 'es-ES', serviceWorkers: 'block', acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
    await page.goto('/games/selfie/');
    await page.evaluate(() => localStorage.setItem('cartos.selfie.cfg', JSON.stringify({ cats: ['absurdos', 'individual'], cam: 'environment', len: '5', vote: 'off' })));
    await page.reload();
    await page.click('#toAlbum');
    if (await page.locator('#wipe').isVisible()) await page.click('#wipe');
    await page.click('#albBack');
    await page.click('#go');
    for (let r = 0; r < 5; r++) {
      await page.click('#shoot');
      await expect(page.locator('#cam')).toBeVisible();
      await expect.poll(() => page.evaluate(() => C.$('#vid').videoWidth)).toBeGreaterThan(0);
      await page.click('#fire');
      await expect(page.locator('#cd')).toHaveText('5');
      await expect(page.locator('#photo')).toBeVisible({ timeout: 9000 });
      await expect(page.locator('#vbox')).toBeHidden();
      if (r === 0) {
        const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#psave')]);
        expect(dl.suggestedFilename()).toMatch(/^cartos-selfie-\d+\.jpg$/);
      }
      await page.click('#pnext');
    }
    await expect(page.locator('#end')).toBeVisible();
    await page.click('#endAlbum');
    await expect(page.locator('#grid .th')).toHaveCount(5);
    await page.locator('#grid .th').first().click();
    await expect(page.locator('#view')).toBeVisible();
    await page.click('#vdel');
    await expect(page.locator('#grid .th')).toHaveCount(4);
    await page.reload();   // el álbum sobrevive en IndexedDB
    await page.click('#toAlbum');
    await expect(page.locator('#grid .th')).toHaveCount(4);
    await page.click('#colBtn');
    for (let i = 0; i < 3; i++) await page.locator('#grid .th').nth(i).click();
    await expect(page.locator('#mkCol')).toBeDisabled();
    await page.locator('#grid .th').nth(3).click();
    await page.click('#mkCol');
    await expect(page.locator('#view')).toBeVisible();
    await expect(page.locator('#vdel')).toBeHidden();
    const w = await page.evaluate(() => new Promise(r => { const i = C.$('#vimg'); i.complete ? r(i.naturalWidth) : i.onload = () => r(i.naturalWidth); }));
    expect(w).toBe(2 * 480 + 3 * 18);
    expect(errors).toEqual([]);
    await browser.close();
  });
});

test('acentos: contenido, adivina el acento, puntos y ranking', async ({ page }) => {
  const d = await (await page.request.get('/games/acentos/frases.json')).json();
  expect(d.acentos.length).toBeGreaterThanOrEqual(40);
  expect(d.frases.length).toBeGreaterThanOrEqual(300);
  expect(new Set(d.frases).size).toBe(d.frases.length);
  await page.goto('/games/acentos/');
  await page.evaluate(() => { localStorage.setItem('cartos.acentos.cfg', JSON.stringify({ mode: 'adivina', laps: '2', rec: 'off' })); localStorage.setItem('cartos.settings', JSON.stringify({ reduceMotion: true })); });
  await page.reload();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#go');
  const seenA = new Set(), seenF = new Set();
  for (let t = 0; t < 4; t++) {
    await expect(page.locator('#pname')).toContainText(t % 2 ? 'Luis' : 'Ana');
    await page.click('#toWheel');
    await page.click('#spin');
    await expect(page.locator('#spin')).toHaveText(/frase/);
    const acc = (await page.locator('#acc .n').textContent()).replace(/^\S+ /, '');
    seenA.add(acc);
    await page.click('#spin');
    await expect(page.locator('#rtag')).toContainText(acc);
    await expect(page.locator('#recBox')).toBeHidden();
    seenF.add(await page.locator('#q').textContent());
    await page.click('#readDone');
    await expect(page.locator('#opts .opt')).toHaveCount(4);
    await page.locator('#opts .opt', { hasText: acc }).click();   // Ana y Luis aciertan: +2
    await page.click('#guessNext');
    await page.locator('#stars button').nth(t % 2 ? 1 : 4).click();
  }
  expect(seenA.size).toBe(4); expect(seenF.size).toBe(4);
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#winner')).toContainText('Ana');
  await expect(page.locator('#rank .srow').first()).toContainText('14');
});

test('intruso: contenido, por turnos, todos a la vez con trampa y ranking', async ({ page }) => {
  const d = await (await page.request.get('/games/intruso/rondas.json')).json();
  expect(d.r.length).toBeGreaterThanOrEqual(400);
  for (const r of d.r) {
    expect(d.cats[r[0]], JSON.stringify(r)).toBeTruthy();
    expect([1, 2, 3]).toContain(r[1]);
    expect(new Set([r[2], ...r[3]]).size, JSON.stringify(r)).toBe(5);
    if (r.length === 7) expect(r[3]).toContain(r[5]);
  }
  expect(d.r.filter(r => r.length === 7).length).toBeGreaterThanOrEqual(8);
  await page.goto('/games/intruso/');
  await page.evaluate(() => { localStorage.setItem('cartos.intruso.opts', JSON.stringify({ dif: '0', num: '10', time: '0' })); localStorage.setItem('cartos.settings', JSON.stringify({ reduceMotion: true })); });
  await page.reload();
  await page.click('[data-m=turnos]');
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#go');
  const difs = [];
  for (let t = 0; t < 10; t++) {
    await expect(page.locator('#pN')).toHaveText(`Ronda ${t + 1}/10`);
    await expect(page.locator('#pTurn')).toContainText(t % 2 ? 'Luis' : 'Ana');
    await expect(page.locator('#pAns button')).toHaveCount(5);
    const { k, dif } = await page.evaluate(() => ({ k: G.q.k, dif: G.q.d }));
    difs.push(dif);
    const pick = t % 2 ? [0, 1, 2, 3, 4].find(i => !k.includes(i)) : k[0];
    await page.locator('#pAns button').nth(pick).click();
    await expect(page.locator('#pMsg')).toContainText(t % 2 ? 'No era' : 'Bien visto');
    await expect(page.locator('#pWhy div').first()).not.toBeEmpty();
    await page.click('#pBtn');
  }
  expect(difs[0]).toBe(1); expect(difs[9]).toBe(3);   // progresiva
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#eWin')).toContainText('Ana');
  await expect(page.locator('#eBoard .row').last()).toContainText('0 pts');
  // Todos a la vez: ronda trampa forzada, se revelan las dos y el grupo marca quién acertó primero
  await page.click('#eHome');
  await page.click('[data-m=todos]');
  await page.click('#go');
  await page.evaluate(() => { G.q = deal(R.findIndex(r => r.t)); paintPlay(); });
  await page.click('#pBtn');
  await expect(page.locator('#pAns button.ok')).toHaveCount(2);
  await expect(page.locator('.trapb')).toBeVisible();
  await expect(page.locator('#pWhy div')).toHaveCount(2);
  await page.locator('#pWho button', { hasText: 'Luis' }).click();
  await expect(page.locator('#pMsg')).toContainText('Luis');
  expect(await page.evaluate(() => G.scores.Luis)).toBeGreaterThan(0);
  // Partida guardada
  await page.click('#pBtn');
  await page.reload();
  await expect(page.locator('.screen.on')).not.toHaveId('play');
  expect(await page.evaluate(() => C.loadGame()?.G?.n)).toBe(1);
});

test('dnis: un móvil, DNIs sin repetirse, preguntas, voto pasando el móvil, vergüenza y ranking', async ({ page }) => {
  page.on('dialog', d => d.accept());
  await page.goto('/games/dnis/');
  await page.locator('#modeSeg [data-m=local]').click();
  await page.locator('#voteSeg [data-v=pasar]').click();
  await page.locator('#roundSeg [data-v="1"]').click();
  await page.locator('#qprSeg [data-v="3"]').click();
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva', 'Pau']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#go');
  const seen = {};
  for (const n of ['Ana', 'Luis', 'Eva', 'Pau']) {
    await expect(page.locator('#pv .big')).toContainText(n);
    await expect(page.locator('#ready')).toBeDisabled();
    const f = page.locator('#flip'); await f.dispatchEvent('pointerdown'); await f.dispatchEvent('pointerup');
    seen[n] = (await page.locator('#flip .who').textContent()).trim();
    await page.click('#ready');
  }
  expect(Object.entries(seen).every(([a, b]) => a !== b)).toBe(true);
  expect(new Set(Object.values(seen)).size).toBe(4);
  const qs = new Set();
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('#pv .q')).toContainText(`Pregunta ${i}/3`);
    qs.add(await page.locator('#pv .q').textContent());
    await page.click(i < 3 ? '#nextQ' : '#toVote');
  }
  expect(qs.size).toBe(3);
  // Ana acierta todo, el resto vota al azar (lo primero)
  for (const n of ['Ana', 'Luis', 'Eva', 'Pau']) {
    await expect(page.locator('#pv .sub').first()).toContainText(n);
    for (const o of ['Ana', 'Luis', 'Eva', 'Pau'].filter(x => x !== n)) {
      const card = page.locator('#pv .ans', { hasText: o + ' imita' });
      await card.locator('.chip', { hasText: n === 'Ana' ? seen[o] : /./ }).first().click();
    }
    await page.click('#sendV');
  }
  await page.click('#nextR');
  await page.locator('.shame').first().click();
  await expect(page.locator('.rev').first()).toContainText('le ha dolido: +1');
  for (let i = 1; i < 4; i++) await page.click('#nextR');
  await expect(page.locator('.rev')).toHaveCount(4);
  await page.click('#nextR');
  await expect(page.locator('#tag')).toHaveText('Final');
  await expect(page.locator('#pv .pl')).toHaveCount(4);
  const pts = await page.evaluate(() => S.scores);
  expect(pts.Ana).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#pd .share-btn')).toBeVisible();
  expect(await page.evaluate(() => C.loadGame())).toBeNull();
});

test('famoso: un móvil, famosos elegidos con tapado, preguntas, fallo, acierto tolerante, rendirse y ranking', async ({ page }) => {
  page.on('dialog', d => d.accept());
  await page.goto('/games/famoso/');
  await page.locator('#modeSeg [data-m=local]').click();
  await page.locator('#repSeg [data-v=elegir]').click();
  await page.locator('#qSeg [data-v="3"]').click();
  await page.locator('#vSeg [data-v="2"]').click();
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.click('#go');
  for (const f of ['Lionel Messi', 'Rosalía', 'Mi abuela Paca']) {
    await expect(page.locator('#pkForm')).toBeHidden();
    await page.click('#pkMe');
    await typeErase(page.locator('#pkIn'), f); await page.locator('#pkIn').press('Enter');
  }
  const S0 = await page.evaluate(() => S);
  const [a, b, c] = S0.ids, fam = id => S0.fam[id].n;
  expect(Object.values(S0.fam).map(f => f.n).sort()).toEqual(['Lionel Messi', 'Mi abuela Paca', 'Rosalía']);
  // Turno 1: falla
  await expect(page.locator('#pv .big')).toContainText(a);
  await page.click('#show');
  await expect(page.locator('#pv .fam .n')).toHaveText(fam(a));
  await page.click('#pv .yn .si'); await page.click('#pv .yn .no');
  await page.click('#know');
  await typeErase(page.locator('#gIn'), 'Nadie Nunca'); await page.locator('#gIn').press('Enter');
  await expect(page.locator('#pv .banner.ko')).toContainText('no es');
  await expect(page.locator('#pv .banner')).not.toContainText(fam(a));
  await page.click('#next');
  // Turno 2: acierta sin tildes ni mayúsculas, con el apellido o parte del nombre
  await page.click('#show');
  await page.click('#know');
  const g = { 'Lionel Messi': 'MESSI', 'Rosalía': 'rosalia', 'Mi abuela Paca': 'abuela paca' }[fam(b)];
  await typeErase(page.locator('#gIn'), g); await page.locator('#gIn').press('Enter');
  await expect(page.locator('#pv .big')).toHaveText('¡Correcto!');
  await page.click('#next');
  // Turno 3: se rinde
  await page.click('#show'); await page.click('#know'); await page.click('#gGive');
  await expect(page.locator('#pv .banner')).toContainText(fam(c));
  await page.click('#next');
  // Vuelta 2: agota las preguntas y pasa → fin
  await expect(page.locator('#tag')).toHaveText('Vuelta 2/2');
  await page.click('#show');
  for (let i = 0; i < 3; i++) await page.click('#pv .yn .mm');
  await expect(page.locator('#pv .big')).toHaveText('Se acabaron las preguntas');
  await page.click('#pass');
  await expect(page.locator('#tag')).toHaveText('Final');
  const sc = await page.evaluate(() => S.scores);
  expect(sc[b]).toBe(10); expect(sc[a]).toBe(0); expect(sc[c]).toBe(0);
  for (const id of [a, b, c]) await expect(page.locator('#pv')).toContainText(fam(id));
  await expect(page.locator('#pd .share-btn')).toBeVisible();
  expect(await page.evaluate(() => C.loadGame())).toBeNull();
});

test('retos1: equipos, filtro de material, cuenta atrás, bonus, retos de contar, sin repetir y ranking', async ({ page }) => {
  await page.clock.install();
  await page.goto('/games/retos1/');
  while (await page.locator('#plist .pl-row').count()) await page.locator('#plist [data-a=del]').first().click();
  const inp = page.locator('#plist .pl-add input');
  for (const n of ['Ana', 'Luis', 'Eva', 'Pepe']) { await typeErase(inp, n); await inp.press('Enter'); }
  await page.locator('#modes .chip', { hasText: 'equipos' }).click();
  await page.locator('#nteams .chip', { hasText: '2 equipos' }).click();
  await page.locator('#rounds .chip', { hasText: '3 rondas' }).click();
  for (const m of ['Vasos', 'Papel', 'Cucharas', 'Galletas', 'Nada']) {
    const c = page.locator('#mats .chip', { hasText: m });
    if (await c.evaluate(e => e.classList.contains('sel'))) await c.click();
  }
  if (!await page.locator('#mats .chip', { hasText: 'Monedas' }).evaluate(e => e.classList.contains('sel'))) await page.locator('#mats .chip', { hasText: 'Monedas' }).click();
  await expect(page.locator('#pool')).toContainText('retos posibles');
  expect(await page.evaluate(() => poolIdx().every(i => RETOS[i].m.length && RETOS[i].m.every(m => m === 'monedas')))).toBe(true);
  await page.click('#start');
  await expect(page.locator('#card')).toBeVisible();
  const cur = () => page.evaluate(() => ({ r: RETOS[G.cur], i: G.cur, sc: G.teams.map(t => t.score) }));
  // Turno 1: conseguido a los 10 s (bonus) o, si es de contar, 3 toques y parar
  let c = await cur();
  await page.click('#ready');
  await expect(page.locator('#cnt')).toHaveText('3');
  await page.clock.runFor(3100);
  await expect(page.locator('#play')).toBeVisible();
  await page.clock.runFor(10000);
  await expect(page.locator('#clock')).toHaveText('50');
  if (c.r.c) {
    for (let i = 0; i < 3; i++) await page.click('#plus');
    await page.click('#giveUp');
    await expect(page.locator('#rN')).toHaveText('3');
    await page.click('#rPlus');
    await page.locator('#rDock .btn', { hasText: 'Apuntar' }).click();
    expect((await cur()).sc[0]).toBe(Math.min((c.r.d + 1) * 2, Math.floor(4 / c.r.c * (c.r.d + 1))));
  } else {
    await page.click('#done');
    await expect(page.locator('#rTitle')).toHaveText('¡Conseguido!');
    await page.locator('#rDock .btn').click();
    expect((await cur()).sc[0]).toBe(c.r.d + 1 + 5);
  }
  // Turno 2: cambia de reto y deja acabar el tiempo
  c = await cur();
  await page.click('#change');
  expect((await cur()).i).not.toBe(c.i);
  c = await cur();
  await page.click('#ready');
  await page.clock.runFor(3100 + 60000);
  await expect(page.locator('#res')).toBeVisible();
  if (c.r.c) await page.locator('#rDock .btn', { hasText: 'Apuntar' }).click();
  else { await expect(page.locator('#rTitle')).toHaveText('¡Tiempo!'); await page.locator('#rDock .btn', { hasText: 'Sí' }).click(); expect((await cur()).sc[1]).toBe(c.r.d + 1); }
  await expect(page.locator('#scores')).toBeVisible();
  await expect(page.locator('#ssub')).toHaveText('Ronda 2 de 3');
  expect(await page.evaluate(() => C.loadGame()?.G.round)).toBe(2);
  await page.click('#sback');
  // Resto: rendirse/parar en cada turno
  for (let t = 0; t < 4; t++) {
    if (await page.locator('#scores').isVisible()) await page.click('#sback');
    await page.click('#ready'); await page.clock.runFor(3100);
    await page.click('#giveUp');
    await page.locator('#rDock .btn').last().click();
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#elist .srow')).toHaveCount(2);
  await expect(page.locator('#end .share-btn')).toBeVisible();
  expect(await page.evaluate(() => new Set(G.used).size === G.used.length)).toBe(true);
  expect(await page.evaluate(() => C.loadGame())).toBeNull();
});

test('retos1: contenido suficiente y seguro', async () => {
  const { retos } = readJSON('games/retos1/retos.json');
  expect(retos.length).toBeGreaterThanOrEqual(200);
  expect(new Set(retos.map(r => r.t)).size).toBe(retos.length);
  for (const r of retos) {
    expect(r.e && r.t && r.i && [1, 2, 3].includes(r.d), r.t).toBeTruthy();
    expect(r.m.every(m => ['vasos', 'monedas', 'papel', 'cucharas', 'galletas'].includes(m)), r.t).toBe(true);
    expect(/fuego|cuchillo|mechero|vela|subirse|súbete/i.test(r.i), r.t).toBe(false);
  }
});
