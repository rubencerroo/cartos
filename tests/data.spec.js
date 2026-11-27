// Ficheros de datos de cada juego: JSON válido, sin entradas vacías ni duplicadas.
const { test, expect, readJSON, WEB } = require('./helpers');
const fs = require('fs');
const path = require('path');

const norm = s => String(s).trim().toLowerCase();
function noEmpty(list, what) {
  const bad = list.filter(s => typeof s !== 'string' || !s.trim());
  expect(bad, `${what}: entradas vacías`).toEqual([]);
}
function noDups(list, what) {
  const seen = new Set(), dups = [];
  for (const s of list) { const k = norm(s); if (seen.has(k)) dups.push(s); seen.add(k); }
  expect(dups, `${what}: duplicados`).toEqual([]);
}

test('headup: decks.js', () => {
  const DECKS = new Function(fs.readFileSync(path.join(WEB, 'games/headup/decks.js'), 'utf8') + ';return DECKS')();
  expect(DECKS.length).toBeGreaterThan(0);
  noDups(DECKS.map(d => d.name), 'mazos');
  for (const d of DECKS) {
    expect(d.color, d.name).toMatch(/^#[0-9a-f]{6}$/i);
    expect(d.words.length, d.name).toBeGreaterThan(10);
    noEmpty(d.words, d.name); noDups(d.words, d.name);
  }
});

test('queprefieres: questions.json', () => {
  const D = readJSON('games/queprefieres/questions.json');
  noDups(D.map(d => d.name), 'temas');
  const all = D.flatMap(d => d.q);
  for (const d of D) {
    expect(d.q.length, d.name).toBeGreaterThan(0);
    for (const q of d.q) {
      const p = q.split('|');
      expect(p.length, q).toBe(2);
      noEmpty(p, q);
    }
  }
  noDups(all, 'preguntas');
});

test('tabu: cards.json', () => {
  const D = readJSON('games/tabu/cards.json').categorias;
  noDups(D.map(c => c.id), 'categorías');
  for (const c of D) {
    expect(c.cartas.length, c.id).toBeGreaterThan(0);
    for (const k of c.cartas) {
      const p = k.split('|');
      expect(p.length, k).toBeGreaterThanOrEqual(4);
      noEmpty(p, k); noDups(p, k);
    }
  }
  noDups(D.flatMap(c => c.cartas.map(k => k.split('|')[0])), 'palabras');
});

test('quien: frases.json', () => {
  const D = readJSON('games/quien/frases.json');
  for (const [id, c] of Object.entries(D)) {
    expect(c.nombre, id).toBeTruthy();
    expect(c.frases.length, id).toBeGreaterThan(0);
    noEmpty(c.frases, id);
  }
  noDups(Object.values(D).flatMap(c => c.frases), 'frases');
});

test('bomba: categorias.json', () => {
  const D = readJSON('games/bomba/categorias.json').categorias;
  noEmpty(D.map(c => c.c), 'categorías'); noDups(D.map(c => c.c), 'categorías');
  for (const c of D) if (c.l) expect(c.l, c.c).toMatch(/^[A-ZÑ]+$/);
  expect(D.filter(c => c.l).length).toBeGreaterThan(0);
});

test('escala: temas.json', () => {
  const J = readJSON('games/escala/temas.json');
  const D = Array.isArray(J) ? J : Object.values(J).flat();
  if (!Array.isArray(J)) for (const [k, v] of Object.entries(J)) expect(v.length, k).toBeGreaterThan(0);
  for (const t of D) { expect(t.length, String(t)).toBe(3); noEmpty(t, String(t)); }
  noDups(D.map(t => t[0] + '|' + t[1] + '|' + t[2]), 'temas');
});

test('mentira: datos.json', () => {
  const { temas, datos } = readJSON('games/mentira/datos.json');
  noDups(temas.map(t => t[0]), 'temas');
  const ids = new Set(temas.map(t => t[0]));
  for (const d of datos) {
    expect(ids.has(d[0]), `tema de: ${d[2]}`).toBeTruthy();
    expect([0, 1, true, false], d[2]).toContain(d[1]);
    noEmpty([d[2], d[3]], String(d[2]));
  }
  for (const t of ids) expect(datos.some(d => d[0] === t), `tema sin datos: ${t}`).toBeTruthy();
  noDups(datos.map(d => d[2]), 'datos');
});

test('ranking: cosas.json', () => {
  const D = readJSON('games/ranking/cosas.json');
  noDups(D.categorias.map(c => c.id), 'categorías');
  for (const c of D.categorias) {
    expect(c.cosas.length, c.id).toBeGreaterThanOrEqual(5);
    noEmpty(c.cosas, c.id); noDups(c.cosas, c.id);
  }
  expect(D.criterios.length).toBeGreaterThan(1);
  noEmpty(D.criterios, 'criterios'); noDups(D.criterios, 'criterios');
});
