// Salas multi-móvil: cada jugador es un contexto de navegador distinto (su propio clientId y nombre).
const { test, unlock, expect, watch, typeErase } = require('./helpers');

test.describe.configure({ timeout: 120_000 });

async function players(browser, n) {
  const errors = [], list = [];
  for (let i = 0; i < n; i++) {
    const ctx = await browser.newContext();
    ctx.on('page', p => watch(p, errors));
    list.push({ ctx, page: await ctx.newPage() });
  }
  return { list, errors, async done() { for (const p of list) await p.ctx.close().catch(() => {}); expect(errors, 'errores en consola').toEqual([]); } };
}
async function joinFromHub(page, code) {
  await page.goto('/');
  await page.click('#join');
  await page.locator('#code').pressSequentially(code.toLowerCase());
  await page.locator('#code').press('Enter');
}
// Reconexión: misma pestaña cerrada y vuelta a abrir con ?sala= (mismo clientId y nombre)
async function reopen(p, url) { await p.page.close(); p.page = await p.ctx.newPage(); await p.page.goto(url); return p.page; }
// Cualquiera de las páginas que cumpla la condición
async function whichOf(pages, sel) {
  await expect.poll(async () => { for (const p of pages) if (await p.locator(sel).first().isVisible()) return true; return false; }, { timeout: 15_000 }).toBe(true);
  for (const p of pages) if (await p.locator(sel).first().isVisible()) return p;
}

test('quien: sala con 3 móviles, cambio de anfitrión y reconexión', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  await A.page.goto('/games/quien/');
  await A.page.click('#hostBtn');
  await typeErase(A.page.locator('#nameIn'), 'Ana'); await A.page.locator('#nameIn').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#code').textContent()).trim();
  expect(code).toMatch(/^[A-Z]{4}$/);

  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/quien/\\?sala=${code}`));
  await typeErase(B.page.locator('#nameIn'), 'Bea'); await B.page.click('#nameOk');

  await Cc.page.goto('/games/quien/');
  await typeErase(Cc.page.locator('#joinCode'), code.slice(0, 2)); await Cc.page.locator('#joinCode').pressSequentially(code.slice(2));
  await Cc.page.click('#joinBtn');
  await Cc.page.fill('#nameIn', 'Carlos'); await Cc.page.click('#nameOk');

  for (const p of [A, B, Cc]) await expect(p.page.locator('#lobbyList .pl')).toHaveCount(3);
  await expect(B.page.locator('#startBtn')).toBeHidden();
  await A.page.click('#startBtn');
  for (let r = 1; r <= 2; r++) {
    for (const p of [A, B, Cc]) { await expect(p.page.locator('#vote')).toBeVisible(); await p.page.locator('#vList .pl', { hasText: 'Bea' }).click(); }
    for (const p of [A, B, Cc]) { await expect(p.page.locator('#result')).toBeVisible(); await expect(p.page.locator('#rWin')).toContainText('Bea'); }
    await expect(Cc.page.locator('#rScore .bar').first()).toContainText(String(r));
    if (r === 1) await A.page.click('#nextBtn');
  }
  await A.page.close();
  const host = await whichOf([B.page, Cc.page], '#nextBtn');
  await host.click('#nextBtn');
  for (const p of [B.page, Cc.page]) await expect(p.locator('#vote')).toBeVisible();
  const a = await reopen(A, `/games/quien/?sala=${code}`);
  await a.click('#nameOk');
  await expect(a.locator('#vote')).toBeVisible();
  for (const p of [a, B.page, Cc.page]) await p.locator('#vList .pl', { hasText: 'Bea' }).click();
  for (const p of [a, B.page, Cc.page]) await expect(p.locator('#rWin')).toContainText('Bea');
  await expect(a.locator('#nextBtn')).toBeHidden();
  await P.done();
});

test('escala: sala con 3 móviles, pistero rota, cambio de anfitrión y reconexión', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  await A.page.goto('/games/escala/');
  await A.page.click('#hostBtn');
  await typeErase(A.page.locator('#myName'), 'Ana'); await A.page.locator('#myName').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#lobbyCode').textContent()).trim();

  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/escala/\\?sala=${code}`));
  await typeErase(B.page.locator('#myName'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto('/games/escala/');
  await Cc.page.fill('#joinCode', code.toLowerCase()); await Cc.page.click('#joinBtn');
  await Cc.page.fill('#myName', 'Carlos'); await Cc.page.click('#nameOk');
  for (const p of [A, B, Cc]) await expect(p.page.locator('#lobbyList .row')).toHaveCount(3);
  await A.page.click('#lobbyGo');

  const round = async (pages, hostPage) => {
    for (const p of pages) await expect(p.locator('#clue')).toBeVisible();
    const pick = await whichOf(pages, '#cluePick button');
    await pick.locator('#cluePick button').first().click();
    const pist = await whichOf(pages, '#cluePist');
    await expect(pist.locator('#clueSecret')).toHaveText(/^\d+$/);
    const secret = +(await pist.locator('#clueSecret').textContent());
    for (const p of pages) if (p !== pist) { await p.locator(`#dial button[data-n="${secret}"]`).click(); await p.click('#voteBtn'); }
    await expect(hostPage.locator('#clueStatus')).toContainText(`Votos: ${pages.length - 1}/`);
    await hostPage.click('#revealBtn');
    for (const p of pages) await expect(p.locator('#revMsg')).toContainText(`Era el ${secret}`);
    return pist;
  };
  const p1 = await round([A.page, B.page, Cc.page], A.page);
  await A.page.click('#nextBtn');
  const p2 = await round([A.page, B.page, Cc.page], A.page);
  expect(p2).not.toBe(p1);
  await expect(B.page.locator('#revScores .row')).toHaveCount(3);

  await A.page.close();
  const host = await whichOf([B.page, Cc.page], '#nextBtn');
  await host.click('#nextBtn');
  for (const p of [B.page, Cc.page]) await expect(p.locator('#clue')).toBeVisible();
  const a = await reopen(A, `/games/escala/?sala=${code}`);
  await expect(a.locator('#clue')).toBeVisible();
  await expect(a.locator('#revealBtn')).toBeHidden();
  await P.done();
});

test('mentira: sala con 3 móviles, cambio de anfitrión y reconexión', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  await A.page.goto('/games/mentira/');
  await A.page.locator('.mode[data-m="sala"]').click();
  await typeErase(A.page.locator('#nameIn'), 'Ana'); await A.page.locator('#nameIn').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#rCode').textContent()).trim();

  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/mentira/\\?sala=${code}`));
  await typeErase(B.page.locator('#nameIn'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto('/games/mentira/');
  await Cc.page.fill('#code', code); await Cc.page.click('#joinBtn');
  await Cc.page.fill('#nameIn', 'Carlos'); await Cc.page.locator('#nameIn').press('Enter');
  for (const p of [A, B, Cc]) await expect(p.page.locator('#rPlayers .pl')).toHaveCount(3);
  await expect(B.page.locator('#rStart')).toBeHidden();
  await A.page.click('#rStart');

  for (let r = 1; r <= 2; r++) {
    for (const p of [A, B, Cc]) { await expect(p.page.locator('#qN')).toHaveText(`Ronda ${r}/10`); await p.page.locator('#qVote button').first().click(); }
    for (const p of [A, B, Cc]) { await expect(p.page.locator('#qRev')).toBeVisible(); await expect(p.page.locator('#qBoard .pl')).toHaveCount(3); }
    if (r === 1) await A.page.click('#qNext');
  }
  await A.page.close();
  const host = await whichOf([B.page, Cc.page], '#qNext');
  await host.click('#qNext');
  for (const p of [B.page, Cc.page]) await expect(p.locator('#qN')).toHaveText('Ronda 3/10');
  const a = await reopen(A, `/games/mentira/?sala=${code}`);
  await expect(a.locator('#qN')).toHaveText('Ronda 3/10');
  for (const p of [a, B.page, Cc.page]) await p.locator('#qVote button').nth(1).click();
  for (const p of [a, B.page, Cc.page]) await expect(p.locator('#qRev')).toBeVisible();
  await P.done();
});

test('cadena: misiones secretas, confirmar, acusar, reconexión y cambio de anfitrión', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  for (const p of P.list) await unlock(p.page);
  for (const p of P.list) p.page.on('dialog', d => d.accept());
  await A.page.goto('/games/cadena/');
  await A.page.click('#ageOk');
  await A.page.click('#hostBtn');
  await typeErase(A.page.locator('#nameIn'), 'Ana'); await A.page.locator('#nameIn').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#code').textContent()).trim();
  expect(code).toMatch(/^[A-Z]{4}$/);

  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/cadena/\\?sala=${code}`));
  await B.page.click('#ageOk');
  await typeErase(B.page.locator('#nameIn'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/cadena/?sala=${code}`);
  await Cc.page.click('#ageOk');
  await Cc.page.fill('#nameIn', 'Carlos'); await Cc.page.locator('#nameIn').press('Enter');
  for (const p of P.list) await expect(p.page.locator('#lPlayers .pl')).toHaveCount(3);
  await expect(B.page.locator('#startBtn')).toBeHidden();
  await A.page.click('#startBtn');

  const mis = async page => { await expect(page.locator('#mText')).not.toHaveText('Esperando misión…'); return (await page.locator('#mText').textContent()).trim(); };
  const claim = async (page, others) => {
    const before = await mis(page);
    await page.click('#doneBtn');
    if (await page.locator('#pick').isVisible()) await page.locator('.claimWho').first().click();
    await expect(page.locator('#waitCf')).toBeVisible();
    const judge = await whichOf(others, '.cfOk');
    await judge.locator('.cfOk').first().click();
    await expect(page.locator('#doneBtn')).toBeVisible();
    await expect.poll(() => mis(page)).not.toBe(before);
  };
  const ana = await mis(A.page);
  expect(await mis(B.page)).not.toBe(ana);
  await claim(A.page, [B.page, Cc.page]);
  for (const p of P.list) await expect(p.page.locator('#board')).toContainText('✅ 1');

  // Bea acusa a Ana acertando su misión: se anula y Ana bebe
  const target = await mis(A.page);
  await B.page.click('#accBtn');
  await B.page.locator('.accWho', { hasText: 'Ana' }).click();
  await expect(B.page.locator('.opt')).toHaveCount(4);
  const opts = (await B.page.locator('.opt').allTextContents()).map(s => s.trim());
  await B.page.locator('.opt').nth(opts.indexOf(target)).click();
  for (const p of P.list) await expect(p.page.locator('#hist')).toContainText('Bea pilló a Ana');
  await expect.poll(() => mis(A.page)).not.toBe(target);

  // Reconexión: Bea cierra y vuelve, recupera su misión
  const bea = await mis(B.page);
  const b = await reopen(B, `/games/cadena/?sala=${code}`);
  b.on('dialog', d => d.accept());
  await b.click('#ageOk');
  expect(await mis(b)).toBe(bea);

  // Se va la anfitriona: otro hereda la sala y las misiones siguen
  await A.page.close();
  const host = await whichOf([b, Cc.page], '#endBtn');
  const other = host === b ? Cc.page : b;
  expect(await mis(b)).toBe(bea);
  await claim(other, [host]);
  await host.click('#endBtn');
  for (const p of [b, Cc.page]) await expect(p.locator('#winner')).toBeVisible();
  await P.done();
});

test('apuestas: sala, apuestas secretas, cerrar, resultado, fichas y cambio de anfitrión', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  for (const p of P.list) await unlock(p.page);
  for (const p of P.list) p.page.on('dialog', d => d.accept());
  const relay = p => process.env.RELAY && p.evaluate(u => Room.API = u, process.env.RELAY);
  await A.page.goto('/games/apuestas/'); await relay(A.page);
  await A.page.click('#ageOk');
  await A.page.click('#hostBtn');
  await typeErase(A.page.locator('#nameIn'), 'Ana'); await A.page.locator('#nameIn').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#code').textContent()).trim();
  if (process.env.RELAY) await B.page.goto(`/games/apuestas/?sala=${code}`);
  else { await joinFromHub(B.page, code); await expect(B.page).toHaveURL(new RegExp(`/games/apuestas/\\?sala=${code}`)); }
  await relay(B.page); await B.page.click('#ageOk');
  await typeErase(B.page.locator('#nameIn'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/apuestas/?sala=${code}`); await relay(Cc.page);
  await Cc.page.click('#ageOk');
  await Cc.page.fill('#nameIn', 'Carlos'); await Cc.page.locator('#nameIn').press('Enter');
  for (const p of P.list) await expect(p.page.locator('#lPlayers .pl')).toHaveCount(3);
  await A.page.locator('[data-mode=pts]').click();
  await A.page.click('#startBtn');
  await expect(B.page.locator('#waitBet')).toBeVisible();
  await A.page.locator('#kinds .chip[data-k=s]').click();
  await A.page.fill('#qIn', '¿Acertará Bea el próximo reto?');
  await A.page.click('#openBtn');
  const bet = async (page, opt, n) => {
    await page.locator('#opts .opt', { hasText: opt }).click();
    await page.locator(`#stakes .chip[data-n="${n}"]`).click();
    await page.click('#betBtn');
    await expect(page.locator('#betDone')).toBeVisible();
  };
  await bet(B.page, 'Sí', 3); await bet(Cc.page, 'No', 2); await bet(A.page, 'No', 1);
  // en secreto: nadie ve la apuesta de los demás hasta cerrar
  await expect(A.page.locator('#votedCount')).toHaveText('Han apostado 3 de 3');
  await expect(Cc.page.locator('#pBody')).not.toContainText('Bea 3');
  await A.page.click('#closeBtn');
  for (const p of P.list) await expect(p.page.locator('#reveal')).toContainText('Bea 3');
  await expect(B.page.locator('#waitRes')).toBeVisible();
  await A.page.locator('.win', { hasText: 'Sí' }).click();
  for (const p of P.list) await expect(p.page.locator('#last')).toContainText('Bea acierta (3 fichas ×3) → gana 6 fichas');
  await expect(B.page.locator('#last')).toContainText('Carlos falla (No) → pierde 2 fichas');
  // el anfitrión se va: Bea hereda la banca
  await A.page.close();
  await expect(B.page.locator('#openBtn')).toBeVisible({ timeout: 20_000 });
  await B.page.fill('#qIn', '¿Quién irá antes al baño?');
  await B.page.locator('#kinds .chip[data-k=p]').click();
  await B.page.click('#openBtn');
  await bet(Cc.page, 'Bea', 1);
  await B.page.click('#closeBtn');
  await B.page.locator('.win', { hasText: 'Bea' }).click();
  await expect(Cc.page.locator('#hist li')).toHaveCount(2);
  await B.page.click('#endBtn');
  await expect(Cc.page.locator('#winner')).toHaveText('Bea gana');
  await P.done();
});

test('espia: sala con 3 móviles, cartas secretas, acusación rechazada y el espía adivina', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  // ROOMS_PROD=1: usa el relé de producción si el 8787 local no está
  if (process.env.ROOMS_PROD) for (const p of P.list) await p.ctx.route('**/shared/room.js', async r => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/API: [^\n]+,\n/, "API: 'https://cartjos.pages.dev',\n") });
  });
  for (const p of P.list) p.page.on('dialog', d => d.accept());
  await A.page.goto('/games/espia/');
  await A.page.locator('#modeSeg [data-m=sala]').click();
  await A.page.click('#go');
  await typeErase(A.page.locator('#myname'), 'Ana'); await A.page.locator('#myname').press('Enter');
  const code = (await A.page.locator('.code').first().textContent()).trim();
  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/espia/\\?sala=${code}`));
  await typeErase(B.page.locator('#myname'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/espia/?sala=${code}`);
  await typeErase(Cc.page.locator('#myname'), 'Carlos'); await Cc.page.click('#nameOk');
  const pages = P.list.map(p => p.page);
  for (const p of pages) await expect(p.locator('#lobbyList .pl')).toHaveCount(3);
  await expect(B.page.locator('#start')).toBeHidden();
  await A.page.click('#start');
  const cards = [];
  for (const p of pages) {
    const f = p.locator('#flip'); await expect(f).toBeVisible();
    cards.push((await p.locator('#flip .back .w').textContent()).trim());
    await f.dispatchEvent('pointerdown'); await f.dispatchEvent('pointerup');
    await p.click('#ready');
  }
  for (const p of pages) await expect(p.locator('#clock')).toBeVisible();
  const spyPage = await whichOf(pages, '#unmask');
  const crew = pages.filter(p => p !== spyPage);
  expect(cards[pages.indexOf(spyPage)]).toBe('Eres el espía');
  const place = cards[pages.indexOf(crew[0])];
  expect(cards[pages.indexOf(crew[1])]).toBe(place);
  // Un inocente acusa al otro inocente; el espía vota que no y se sigue jugando
  await crew[0].click('#accuse');
  await crew[0].locator('#vgrid .vp', { hasText: await crew[1].evaluate(() => C.myName()) }).click();
  await crew[0].click('#acc');
  for (const p of pages) await expect(p.locator('.big', { hasText: await crew[1].evaluate(() => C.myName()) })).toBeVisible();
  await spyPage.click('#ano');
  for (const p of pages) await expect(p.locator('#clock')).toBeVisible();
  await expect(crew[0].locator('#accuse')).toHaveCount(0);
  // El espía se revela y acierta el lugar
  await spyPage.click('#unmask');
  for (const p of crew) await expect(p.locator('#pv .big')).toContainText('se ha revelado');
  await spyPage.locator('#pgrid button', { hasText: new RegExp(`^${place}$`) }).click();
  await spyPage.click('#gsend');
  await expect(spyPage.locator('.stamp')).toHaveText('HAS GANADO');
  for (const p of crew) await expect(p.locator('.stamp')).toHaveText('HAS PERDIDO');
  for (const p of pages) await expect(p.locator('#score .pl')).toHaveCount(3);
  await P.done();
});

test('memes: sala con 3 móviles, remates, voto (no el propio), revelación y meme de la noche', async ({ browser }) => {
  const P = await players(browser, 3); const pages = P.list.map(p => p.page); const [A, B, Cc] = pages;
  // ROOMS_API=https://cartjos.pages.dev para usar el relé de producción si el 8787 local no responde
  const relay = p => process.env.ROOMS_API && p.evaluate(u => { Room.API = u; }, process.env.ROOMS_API);
  await A.goto('/games/memes/'); await relay(A);
  await A.fill('#myName', 'Ana'); await A.click('#hostBtn');
  await expect(A.locator('#lobby')).toBeVisible();
  const code = (await A.locator('#code').textContent()).trim();
  for (const [p, n] of [[B, 'Bea'], [Cc, 'Carlos']]) {
    await p.goto('/games/memes/'); await relay(p);
    await p.fill('#myName', n); await p.fill('#joinCode', code); await p.locator('#joinCode').press('Enter');
  }
  for (const p of pages) await expect(p.locator('#lobbyList .row')).toHaveCount(3);
  await expect(B.locator('#startBtn')).toBeHidden();
  await A.locator('#rounds .chip', { hasText: /^5$/ }).click();
  await A.click('#startBtn');

  for (let r = 1; r <= 2; r++) {
    for (const [k, p] of pages.entries()) {
      await expect(p.locator('#wProg')).toHaveText(`Meme ${r} de 5`);
      await expect(p.locator('#wMeme .meme .sc')).not.toBeEmpty();
      await p.locator('#ans').pressSequentially(`Remate ${r}${k}`);
      await expect(p.locator('#wMeme .bt')).toHaveText(`Remate ${r}${k}`);
      await p.locator('#ans').press('Enter');
    }
    for (const p of pages) {
      await expect(p.locator('#opts .opt')).toHaveCount(3);
      await expect(p.locator('#opts .opt:disabled')).toHaveCount(1);
      await p.locator('#opts .opt:not(:disabled)').first().click();
    }
    for (const p of pages) await expect(p.locator('#rv .rv')).toHaveCount(3);
    await A.click('#rNext');
    for (const p of pages) await expect(p.locator('#sList .row')).toHaveCount(3);
    const total = await A.$$eval('#sList .pts', e => e.reduce((s, x) => s + +x.textContent, 0));
    expect(total).toBeGreaterThanOrEqual(3 * r);
    if (r === 1) await A.click('#sNext');
  }
  // Se salta al final: el anfitrión publica la última ronda
  await A.evaluate(() => { S.round = S.rounds; publish({ phase: 'score' }); });
  for (const p of pages) { await expect(p.locator('#best')).toBeVisible(); await expect(p.locator('#bMeme .meme')).toBeVisible(); }
  const png = await A.evaluate(async () => { const b = await memePNG(S.best); return [b.type, b.size]; });
  expect(png[0]).toBe('image/png'); expect(png[1]).toBeGreaterThan(10_000);
  await P.done();
});

test('subastaciega: sala con 3 móviles, pistas secretas, pujas, empate, revelación y puntos', async ({ browser }) => {
  const P = await players(browser, 3); const pages = P.list.map(p => p.page); const [A, B, Cc] = pages;
  const relay = p => process.env.ROOMS_API && p.evaluate(u => { Room.API = u; }, process.env.ROOMS_API);
  await A.goto('/games/subastaciega/'); await relay(A);
  await A.fill('#myName', 'Ana'); await A.click('#hostBtn');
  await expect(A.locator('#lobby')).toBeVisible();
  const code = (await A.locator('#code').textContent()).trim();
  for (const [p, n] of [[B, 'Bea'], [Cc, 'Carlos']]) {
    await p.goto('/games/subastaciega/'); await relay(p);
    await p.fill('#myName', n); await p.fill('#joinCode', code); await p.locator('#joinCode').press('Enter');
  }
  for (const p of pages) await expect(p.locator('#lPlayers .pl')).toHaveCount(3);
  await expect(B.locator('#startBtn')).toBeHidden();
  await A.locator('#rounds .chip', { hasText: /^8$/ }).click();
  await A.click('#startBtn');
  for (const p of pages) await expect(p.locator('.lot .n')).not.toBeEmpty();
  // Pistas secretas: 3 por jugador, solo en su móvil
  await B.click('#mineBtn'); await expect(B.locator('.hints .card')).toHaveCount(3); await B.click('#hideHints');
  expect(await B.evaluate(() => typeof secret === 'object' && secret)).toBeFalsy();
  // Ronda 1: gana Bea con 30
  for (const [p, v] of [[A, 10], [B, 30], [Cc, 5]]) { await p.fill('#bidIn', String(v)); await p.locator('#bidIn').press('Enter'); }
  for (const p of pages) await expect(p.locator('.pl.win')).toContainText('Bea');
  await expect(B.locator('.coins')).toHaveText('70 🪙');
  await A.click('[data-next]');
  // Ronda 2: empate, nadie gana
  for (const [p, v] of [[A, 20], [B, 20], [Cc, 0]]) { await p.fill('#bidIn', String(v)); await p.click('#bidBtn'); }
  for (const p of pages) await expect(p.locator('.lot .big')).toContainText('Empate');
  await expect(A.locator('.coins')).toHaveText('100 🪙');
  // No se puede pujar más de lo que tienes
  await A.click('[data-next]');
  await B.fill('#bidIn', '500'); await B.click('#bidBtn');
  for (const [p, v] of [[A, 0], [Cc, 0]]) { await p.fill('#bidIn', String(v)); await p.click('#bidBtn'); }
  await expect(B.locator('.coins')).toHaveText('0 🪙');
  // Se salta al final
  await A.evaluate(() => { S.round = S.items.length - 1; });
  await A.click('[data-next]');
  for (const p of pages) { await p.click('#skipRev'); await expect(p.locator('.sc .pl')).toHaveCount(3); }
  const fin = await A.evaluate(() => S.final);
  const bea = Object.values(fin).find(f => f.money === 0);
  expect(bea.total).toBe(bea.objs + bea.bonus);
  expect(Object.values(fin).filter(f => f.money === 100)).toHaveLength(2);
  await A.click('[data-new]');
  for (const p of pages) await expect(p.locator('#lobby')).toBeVisible();
  await P.done();
});

test('detective: sala con 3 móviles, pistas repartidas, notas, pista extra, voto dividido, fallo y caso resuelto', async ({ browser }) => {
  const P = await players(browser, 3); const pages = P.list.map(p => p.page); const [A, B, Cc] = pages;
  const relay = p => process.env.ROOMS_API && p.evaluate(u => { Room.API = u; }, process.env.ROOMS_API);
  await A.goto('/games/detective/'); await relay(A);
  await A.fill('#myName', 'Ana'); await A.click('#hostBtn');
  await expect(A.locator('#lobby')).toBeVisible();
  const code = (await A.locator('#code').textContent()).trim();
  for (const [p, n] of [[B, 'Bea'], [Cc, 'Carlos']]) {
    await p.goto('/games/detective/'); await relay(p);
    await p.fill('#myName', n); await p.fill('#joinCode', code); await p.locator('#joinCode').press('Enter');
  }
  for (const p of pages) await expect(p.locator('#lPlayers .pl')).toHaveCount(3);
  await expect(B.locator('#startBtn')).toBeHidden();
  await A.locator('[data-dif="1"]').click();
  await A.click('#startBtn');
  // Cada uno ve solo sus pistas y entre todos están todas
  const caso = await A.evaluate(() => caso());
  expect(caso.dificultad).toBe(1);
  let total = 0;
  for (const p of pages) {
    await expect(p.locator('.rule')).toContainText('No enseñes el móvil');
    await expect(p.locator('.clue:not(.x)').first()).toBeVisible();
    total += await p.locator('.clue:not(.x)').count();
  }
  expect(total).toBe(caso.pistas.length);
  // Notas locales: tachar y marcar
  await B.click('[data-tab="notas"]');
  await B.click('[data-note="s0"]'); await expect(B.locator('[data-note="s0"]')).toHaveClass(/\bx\b/);
  await B.click('[data-note="s0"]'); await expect(B.locator('[data-note="s0"]')).toHaveClass(/\bq\b/);
  await expect(A.locator('[data-note="s0"]')).toHaveCount(0);
  // Pista extra al pasar el tiempo
  await A.evaluate(() => { S.t0 -= 190e3; });
  for (const p of pages) { await p.click('[data-tab="pistas"]'); await expect(p.locator('.clue.x')).toHaveCount(1); }
  const [s, l, o] = caso.solucion, wrongS = (s + 1) % caso.sospechosos.length;
  const vote = async (p, t) => { await p.click('[data-tab="acusar"]'); for (let k = 0; k < 3; k++) await p.click(`[data-pick="${k}${t[k]}"]`); await p.click('#voteBtn'); };
  // Voto dividido: no cuenta como fallo
  await vote(A, [s, l, o]); await vote(B, [s, l, o]); await vote(Cc, [wrongS, l, o]);
  for (const p of pages) await expect(p.locator('.warn')).toContainText('No votasteis todos lo mismo');
  // Acusación conjunta equivocada: fallo con penalización
  for (const p of pages) await vote(p, [wrongS, l, o]);
  for (const p of pages) await expect(p.locator('.warn')).toContainText('Acertasteis 2 de 3');
  await expect(A.locator('.top')).toContainText('1/3');
  // Acusación correcta
  for (const p of pages) await vote(p, [s, l, o]);
  for (const p of pages) { await expect(p.locator('.big')).toContainText('resuelto'); await expect(p.locator('.case p')).toHaveText(caso.explicacion); }
  const pts = +(await A.locator('#pts').textContent());
  expect(pts).toBeGreaterThan(50); expect(pts).toBeLessThan(1000 - 200);
  expect(await B.evaluate(id => C.statsData().games.detective.max['caso.' + id], caso.id)).toBe(pts);
  await A.click('[data-new]');
  for (const p of pages) await expect(p.locator('#lobby')).toBeVisible();
  await P.done();
});

test('detective: un solo móvil, pistas por turnos y acusación', async ({ page }) => {
  await page.goto('/games/detective/');
  await page.evaluate(() => C.setPlayers(['Ana', 'Bea', 'Carlos']));
  await page.click('#soloBtn');
  await page.locator('#soloDif [data-dif="3"]').click();
  await page.click('#soloStart');
  const caso = await page.evaluate(() => caso());
  expect(caso.dificultad).toBe(3);
  let total = 0;
  for (const n of ['Ana', 'Bea', 'Carlos']) {
    await expect(page.locator('.pass .big')).toContainText(n);
    await page.click('#showClues'); total += await page.locator('.clue').count();
    await page.click('#hideClues');
  }
  expect(total).toBe(caso.pistas.length);
  await page.click('[data-tab="acusar"]');
  for (let k = 0; k < 3; k++) await page.click(`[data-pick="${k}${caso.solucion[k]}"]`);
  await page.click('#voteBtn');
  await expect(page.locator('.big')).toContainText('resuelto');
});

test('encuesta: sala con 3 móviles, sí/no y apuesta secreta, recuento, anónimo y ranking', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  await A.page.goto('/games/encuesta/');
  await A.page.evaluate(() => { localStorage.setItem('cartos.encuesta.len', '5'); localStorage.setItem('cartos.settings', JSON.stringify({ reduceMotion: true })); });
  await A.page.reload();
  await A.page.click('#hostBtn');
  await typeErase(A.page.locator('#myName'), 'Ana'); await A.page.locator('#myName').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  await expect(A.page.locator('#lobbyList .row')).toHaveCount(1);
  const code = (await A.page.locator('#lobbyCode').textContent()).trim();
  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/encuesta/\\?sala=${code}`));
  await typeErase(B.page.locator('#myName'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/encuesta/?sala=${code}`);
  await typeErase(Cc.page.locator('#myName'), 'Carlos'); await Cc.page.click('#nameOk');
  for (const p of [A, B, Cc]) await expect(p.page.locator('#lobbyList .row')).toHaveCount(3);
  await expect(B.page.locator('#lobbyGo')).toBeHidden();
  await A.page.click('#lobbyGo');
  // Ana: sí, apuesta 2 (1→2) · Bea: sí, 1→0 · Carlos: no, se queda en 2
  const plan = [[A, 0, 1], [B, 0, -1], [Cc, 1, 0]];
  for (const [p, v, d] of plan) {
    await expect(p.page.locator('#vote')).toBeVisible();
    await expect(p.page.locator('#betN')).toHaveText('2');
    await p.page.locator('#yn button').nth(v).click();
    for (let k = 0; k < Math.abs(d); k++) await p.page.click(d > 0 ? '#betPlus' : '#betMinus');
    await p.page.click('#sendBtn');
  }
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#reveal')).toBeVisible(); await expect(p.page.locator('#revN')).toHaveText('2'); }
  await expect(B.page.locator('#revYes')).toContainText('Ana');
  await expect(B.page.locator('#revYes')).toContainText('Bea');
  await expect(Cc.page.locator('#revScores .row').first()).toContainText('3');
  await expect(B.page.locator('#nextBtn')).toBeHidden();
  for (let r = 2; r <= 5; r++) {
    await A.page.click('#nextBtn');
    for (const p of [A, B, Cc]) { await expect(p.page.locator('#voteInfo')).toContainText(`Pregunta ${r} de 5`); await p.page.locator('#yn button').nth(1).click(); await p.page.click('#sendBtn'); }
    for (const p of [A, B, Cc]) await expect(p.page.locator('#revN')).toHaveText('0');
  }
  await expect(A.page.locator('#nextBtn')).toHaveText('Ver ranking');
  await A.page.click('#nextBtn');
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#end')).toBeVisible(); await expect(p.page.locator('#endList .row')).toHaveCount(3); }
  // Nueva partida en anónimo total: no se ve quién dijo sí
  await A.page.evaluate(() => localStorage.setItem('cartos.encuesta.anon', 'true'));
  await A.page.click('#againBtn');
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#voteInfo')).toContainText('anónimo'); await p.page.locator('#yn button').nth(0).click(); await p.page.click('#sendBtn'); }
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#revN')).toHaveText('3'); await expect(p.page.locator('#revYes')).toContainText('Anónimo'); await expect(p.page.locator('#revYes')).not.toContainText('Bea'); }
  await P.done();
});

test('intruso: sala con 3 móviles, el más rápido gana más, explicación y ranking', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  if (process.env.ROOM_API) for (const p of P.list) await p.ctx.addInitScript(api => addEventListener('DOMContentLoaded', () => { Room.API = api; }), process.env.ROOM_API);
  await A.page.goto('/games/intruso/');
  await A.page.evaluate(() => { localStorage.setItem('cartos.intruso.opts', JSON.stringify({ dif: '1', num: '10', time: '30' })); localStorage.setItem('cartos.settings', JSON.stringify({ reduceMotion: true })); });
  await A.page.reload();
  await A.page.click('[data-m=sala]');
  await typeErase(A.page.locator('#nameIn'), 'Ana'); await A.page.locator('#nameIn').press('Enter');
  await expect(A.page.locator('#lobby')).toBeVisible();
  const code = (await A.page.locator('#rCode').textContent()).trim();
  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/intruso/\\?sala=${code}`));
  await typeErase(B.page.locator('#nameIn'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/intruso/?sala=${code}`);
  await typeErase(Cc.page.locator('#nameIn'), 'Carlos'); await Cc.page.click('#nameOk');
  for (const p of [A, B, Cc]) await expect(p.page.locator('#rPlayers .row')).toHaveCount(3);
  await expect(B.page.locator('#rStart')).toBeHidden();
  await A.page.click('#rStart');
  for (const p of [A, B, Cc]) await expect(p.page.locator('#rqAns button')).toHaveCount(5);
  const k = await A.page.evaluate(() => S.x.map(x => dec(x, S.n)));
  const wrong = [0, 1, 2, 3, 4].find(i => !k.includes(i));
  // Bea acierta primero, luego Ana; Carlos falla
  await B.page.locator('#rqAns button').nth(k[0]).click();
  await expect(A.page.locator('#rqMsg')).toContainText('1/3');
  await A.page.locator('#rqAns button').nth(k[0]).click();
  await Cc.page.locator('#rqAns button').nth(wrong).click();
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#rqWhy div').first()).not.toBeEmpty(); await expect(p.page.locator('#rqAns button.ok')).toHaveCount(k.length); }
  await expect(B.page.locator('#rqMsg')).toContainText('+1000');
  await expect(A.page.locator('#rqMsg')).toContainText('+800');
  await expect(Cc.page.locator('#rqMsg')).toContainText('No era');
  await expect(Cc.page.locator('#rqBoard .row').first()).toContainText('Bea');
  await expect(B.page.locator('#rqDock')).toBeHidden();
  await A.page.evaluate(() => { S.total = S.n; });
  await A.page.click('#rqNext');
  for (const p of [A, B, Cc]) { await expect(p.page.locator('#rend')).toBeVisible(); await expect(p.page.locator('#reWin')).toContainText('Bea'); }
  await P.done();
});

test('dnis: sala con 3 móviles, DNI secreto por móvil, respuestas, votos y revelación', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  if (process.env.ROOMS_PROD) for (const p of P.list) await p.ctx.route('**/shared/room.js', async r => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/API: [^\n]+,\n/, "API: 'https://cartjos.pages.dev',\n") });
  });
  for (const p of P.list) p.page.on('dialog', d => d.accept());
  await A.page.goto('/games/dnis/');
  await A.page.locator('#modeSeg [data-m=sala]').click();
  await A.page.locator('#qprSeg [data-v="3"]').click();
  await A.page.locator('#roundSeg [data-v="1"]').click();
  await A.page.click('#go');
  await typeErase(A.page.locator('#myname'), 'Ana'); await A.page.locator('#myname').press('Enter');
  await expect(A.page.locator('#pv .code')).toHaveText(/^[A-Z]{4}$/);
  const code = (await A.page.locator('#pv .code').textContent()).trim();
  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/dnis/.*sala=${code}`));
  await typeErase(B.page.locator('#myname'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/dnis/?sala=${code}`);
  await typeErase(Cc.page.locator('#myname'), 'Carlos'); await Cc.page.click('#nameOk');
  const pages = P.list.map(p => p.page), N = ['Ana', 'Bea', 'Carlos'];
  for (const p of pages) await expect(p.locator('#pv .pl')).toHaveCount(3);
  await expect(B.page.locator('#start')).toHaveCount(0);
  await A.page.click('#start');
  const dni = {};
  for (const [i, p] of pages.entries()) {
    const f = p.locator('#flip'); await expect(f).toBeVisible();
    await expect(p.locator('#flip .who')).not.toHaveText('…');
    dni[N[i]] = (await p.locator('#flip .who').textContent()).trim();
    expect(dni[N[i]]).not.toBe(N[i]);
    await f.dispatchEvent('pointerdown'); await f.dispatchEvent('pointerup');
    await p.click('#ready');
  }
  expect(new Set(Object.values(dni)).size).toBe(3);
  expect(JSON.stringify(await B.page.evaluate(() => S))).not.toContain('asg');
  for (let q = 1; q <= 3; q++) {
    for (const [i, p] of pages.entries()) {
      await expect(p.locator('#write')).toBeVisible();
      await expect(p.locator('#wAs')).toContainText(dni[N[i]]);
      await p.locator('#wText').fill(`Soy ${dni[N[i]]} ${q}`); await p.locator('#wText').press('Enter');
    }
    for (const p of pages) await expect(p.locator('#pv .ans')).toHaveCount(3);
    await expect(B.page.locator('#pv .ans', { hasText: `Soy ${dni.Bea} ${q}` }).locator('.h')).toContainText('Bea');
    await A.page.click(q < 3 ? '#nextQ' : '#toVote');
  }
  for (const [i, p] of pages.entries()) {
    for (const o of N.filter(x => x !== N[i])) await p.locator('#pv .ans', { hasText: o + ' imita' }).locator('.chip', { hasText: dni[o] }).click();
    await p.click('#sendV');
  }
  for (let k = 0; k < 3; k++) await A.page.click('#nextR');
  for (const p of pages) await expect(p.locator('.rev')).toHaveCount(3);
  const victim = Object.keys(dni).find(k => dni[k] === 'Bea');
  await B.page.locator('.shame').first().click();
  await expect(A.page.locator('.rev', { hasText: 'le ha dolido' })).toHaveCount(1);
  await A.page.click('#nextR');
  for (const p of pages) await expect(p.locator('#tag')).toHaveText('Final');
  const sc = await A.page.evaluate(() => S.scores);
  expect(sc).toBeTruthy();
  for (const id of Object.keys(sc)) expect(sc[id]).toBeGreaterThanOrEqual(4);   // 2 aciertos dados + 2 recibidos
  expect(Object.values(sc).reduce((a, b) => a + b, 0)).toBe(13);
  expect(victim).toBeTruthy();
  await P.done();
});

test('famoso: sala con 3 móviles, cada uno ve los famosos de los demás, votos con mayoría y adivinar', async ({ browser }) => {
  const P = await players(browser, 3); const [A, B, Cc] = P.list;
  if (process.env.ROOMS_PROD) for (const p of P.list) await p.ctx.route('**/shared/room.js', async r => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace(/API: [^\n]+,\n/, "API: 'https://cartjos.pages.dev',\n") });
  });
  for (const p of P.list) p.page.on('dialog', d => d.accept());
  await A.page.goto('/games/famoso/');
  await A.page.locator('#modeSeg [data-m=sala]').click();
  await A.page.locator('#qSeg [data-v="3"]').click();
  await A.page.locator('#vSeg [data-v="2"]').click();
  await A.page.click('#go');
  await typeErase(A.page.locator('#myname'), 'Ana'); await A.page.locator('#myname').press('Enter');
  await expect(A.page.locator('#pv .code')).toHaveText(/^[A-Z]{4}$/);
  const code = (await A.page.locator('#pv .code').textContent()).trim();
  await joinFromHub(B.page, code);
  await expect(B.page).toHaveURL(new RegExp(`/games/famoso/.*sala=${code}`));
  await typeErase(B.page.locator('#myname'), 'Bea'); await B.page.click('#nameOk');
  await Cc.page.goto(`/games/famoso/?sala=${code}`);
  await typeErase(Cc.page.locator('#myname'), 'Carlos'); await Cc.page.click('#nameOk');
  const pages = P.list.map(p => p.page);
  for (const p of pages) await expect(p.locator('#pv .pl')).toHaveCount(3);
  await expect(B.page.locator('#start')).toHaveCount(0);
  await A.page.click('#start');
  const fam = await A.page.evaluate(() => Object.fromEntries(Object.entries(P.fam).map(([k, v]) => [k, v.n])));
  const { ids, names } = await A.page.evaluate(() => ({ ids: S.ids, names: S.names }));
  const byId = {};
  for (const p of pages) byId[await p.evaluate(() => Room.clientId())] = p;
  for (const [id, p] of Object.entries(byId)) {
    for (const o of ids) {
      const row = p.locator(`#pv2 .pl[data-id="${o}"]`);
      if (o === id) await expect(row).not.toContainText(fam[o]); else await expect(row).toContainText(fam[o]);
    }
    expect(JSON.stringify(await p.evaluate(() => S))).not.toContain(fam[ids[0]]);
  }
  const ask = byId[ids[0]], others = ids.slice(1).map(i => byId[i]);
  await expect(others[0].locator('#pv .fam .n')).toHaveText(fam[ids[0]]);
  await expect(ask.locator('#pv .fam')).toHaveCount(0);
  await others[0].click('#pv .yn .si'); await others[1].click('#pv .yn .si');
  await expect(ask.locator('#pv .maj')).toContainText('Sí');
  await ask.click('#nextQ');
  for (const o of others) await expect(o.locator('#pv .yn .sel')).toHaveCount(0);
  await others[0].click('#pv .yn .no'); await others[1].click('#pv .yn .mm');
  await expect(ask.locator('#pv .maj')).toContainText('Empate');
  await ask.locator('#notes').fill('sé que: famoso');
  await ask.click('#know');
  await ask.locator('#gIn').fill(fam[ids[0]].toUpperCase()); await ask.locator('#gIn').press('Enter');
  for (const p of pages) await expect(p.locator('#pv .banner.ok')).toContainText(fam[ids[0]]);
  // 2º falla, 3º se rinde, en la vuelta 2 el 2º pasa → fin
  await byId[ids[1]].click('#know'); await byId[ids[1]].locator('#gIn').fill('Nadie Nunca'); await byId[ids[1]].click('#gOk');
  for (const p of pages) await expect(p.locator('#pv .banner.ko')).toContainText('no es');
  await byId[ids[2]].click('#know'); await byId[ids[2]].click('#gGive');
  await expect(byId[ids[1]].locator('#tag')).toHaveText('Vuelta 2/2');
  await byId[ids[1]].click('#pass');
  for (const p of pages) await expect(p.locator('#tag')).toHaveText('Final');
  for (const f of Object.values(fam)) await expect(B.page.locator('#pv')).toContainText(f);
  expect((await A.page.evaluate(() => S.scores))[ids[0]]).toBe(8);
  await P.done();
});

test('termina: sala con 3 móviles, palabra obligatoria, al revés, voto (no el propio), revelación y libro de oro', async ({ browser }) => {
  const P = await players(browser, 3); const pages = P.list.map(p => p.page); const [A, B, Cc] = pages;
  const relay = p => process.env.ROOMS_API && p.evaluate(u => { Room.API = u; }, process.env.ROOMS_API);
  await A.goto('/games/termina/'); await relay(A);
  await A.fill('#myName', 'Ana'); await A.click('#hostBtn');
  await expect(A.locator('#lobby')).toBeVisible();
  const code = (await A.locator('#code').textContent()).trim();
  for (const [p, n] of [[B, 'Bea'], [Cc, 'Carlos']]) {
    await p.goto('/games/termina/'); await relay(p);
    await p.fill('#myName', n); await p.fill('#joinCode', code); await p.locator('#joinCode').press('Enter');
  }
  for (const p of pages) await expect(p.locator('#lobbyList .row')).toHaveCount(3);
  await expect(B.locator('#startBtn')).toBeHidden();
  await A.locator('#rounds .chip', { hasText: /^5$/ }).click();
  await A.click('#startBtn');
  await expect(A.locator('#wProg')).toHaveText('Frase 1 de 5');
  const q = await A.evaluate(() => S.q);
  expect(q.ini || q.fin).toBeTruthy();
  // Ronda 1 forzada: palabra obligatoria
  await A.evaluate(() => publish({ q: { v: 'palabra', ini: 'Mi abuela siempre dice que', w: 'gato' } }));
  for (const [k, p] of pages.entries()) {
    await expect(p.locator('#wVar')).toContainText('palabra');
    await p.locator('#ans').pressSequentially(`sin nada ${k}`); await p.locator('#ans').press('Enter');
    await expect(p.locator('#wForm')).toBeVisible();
    await p.locator('#ans').fill(''); await p.locator('#ans').pressSequentially(`el gato ${k}`);
    await expect(p.locator('#wSheet .wr')).toHaveText(`el gato ${k}`);
    await p.locator('#ans').press('Enter');
  }
  for (const p of pages) {
    await expect(p.locator('#opts .strip')).toHaveCount(3);
    await expect(p.locator('#opts .strip:disabled')).toHaveCount(1);
    await p.locator('#opts .strip:not(:disabled)').first().click();
  }
  for (const p of pages) { await expect(p.locator('#rv .flip')).toHaveCount(3); await expect(p.locator('#rv .flip.open')).toHaveCount(3, { timeout: 8000 }); }
  await A.click('#rNext');
  for (const p of pages) await expect(p.locator('#sList .row')).toHaveCount(3);
  expect(await A.$$eval('#sList .pts', e => e.reduce((s, x) => s + +x.textContent, 0))).toBeGreaterThanOrEqual(6);
  // Ronda 2: al revés
  await A.click('#sNext');
  await expect(A.locator('#wProg')).toHaveText('Frase 2 de 5');
  await A.evaluate(() => publish({ q: { v: 'reves', fin: 'y por eso ya no me dejan entrar en el Mercadona.' } }));
  for (const p of pages) await expect(p.locator('#wSheet')).toContainText('Mercadona');
  await expect(B.locator('#ans')).toHaveAttribute('placeholder', 'Tu principio');
  // Final: frase de la noche al libro de oro
  await A.evaluate(() => { S.round = S.rounds; publish({ phase: 'score' }); });
  for (const p of pages) { await expect(p.locator('#best')).toBeVisible(); await expect(p.locator('#bSheet .wr')).toContainText('gato'); }
  await expect(A.locator('#sList button')).toHaveCount(1);
  expect(await B.evaluate(() => C.get('terminaLibro', []).length)).toBe(1);
  const png = await A.evaluate(async () => { const b = await phrasePNG({ q: S.best.q, t: S.best.t, by: 'Ana', v: 2 }); return [b.type, b.size]; });
  expect(png[0]).toBe('image/png'); expect(png[1]).toBeGreaterThan(10_000);
  await P.done();
});
