const { test: base, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', 'web');
const GAMES = JSON.parse(fs.readFileSync(path.join(WEB, 'games.json'), 'utf8'));
const readJSON = rel => JSON.parse(fs.readFileSync(path.join(WEB, rel), 'utf8'));

// Errores de consola y excepciones de cualquier página del contexto
function watch(page, errors) {
  page.on('pageerror', e => errors.push(`[pageerror] ${page.url()} ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(`[console] ${page.url()} ${m.text()}`); });
}

const test = base.extend({
  errors: [async ({ context }, use) => {
    const errors = [];
    context.pages().forEach(p => watch(p, errors));
    context.on('page', p => watch(p, errors));
    await use(errors);
    expect(errors, 'errores en consola').toEqual([]);
  }, { auto: true }],
});

// Escribe, comprueba que Backspace borra y deja `final` en el campo
async function typeErase(input, final) {
  await input.click();
  await input.press('ControlOrMeta+a');
  await input.press('Backspace');
  await input.pressSequentially(final + 'xy');
  await input.press('Backspace');
  await input.press('Backspace');
  await expect(input).toHaveValue(final);
}

// Desbloquea el +18 en todo el contexto. En producción hace falta la variable ADULT_PASSWORD
const PASS = process.env.ADULT_PASSWORD || (process.env.BASE_URL ? '' : 'prueba-tests-cartos');
async function unlock(page) {
  test.skip(!PASS, 'sin ADULT_PASSWORD');
  expect((await page.context().request.post('/api/adulto', { data: { pass: PASS } })).status(), 'desbloquear +18').toBe(200);
}

module.exports = { PASS, unlock, test, expect, watch, typeErase, GAMES, readJSON, WEB };
