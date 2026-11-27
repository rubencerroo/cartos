// Valida rondas.json: node web/games/intruso/validar.js
// Fila: [cat, dif 1-3, intruso, [4 opciones], explicación, (trampa: otra opción válida, su explicación)]
const d = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'rondas.json'), 'utf8'));
const errs = [], seen = new Set(), count = {};
d.r.forEach((r, i) => {
  const at = `#${i} ${JSON.stringify(r[2])}`;
  const [c, dif, x, o, ex, t, ex2] = r;
  if (!d.cats[c]) errs.push(`${at}: categoría ${c}`);
  if (![1, 2, 3].includes(dif)) errs.push(`${at}: dificultad ${dif}`);
  if (typeof x !== 'string' || !x.trim()) errs.push(`${at}: intruso vacío`);
  if (!Array.isArray(o) || o.length !== 4 || o.some(v => typeof v !== 'string' || !v.trim())) errs.push(`${at}: hacen falta 4 opciones`);
  else if (new Set([x, ...o].map(v => v.toLowerCase())).size !== 5) errs.push(`${at}: opciones repetidas`);
  if (typeof ex !== 'string' || ex.length < 10) errs.push(`${at}: explicación corta`);
  if (r.length !== 5 && r.length !== 7) errs.push(`${at}: longitud ${r.length}`);
  if (r.length === 7 && (!o.includes(t) || typeof ex2 !== 'string' || ex2.length < 10)) errs.push(`${at}: trampa mal formada`);
  const key = [x, ...o].map(v => v.toLowerCase()).sort().join('|');
  if (seen.has(key)) errs.push(`${at}: ronda repetida`); seen.add(key);
  count[c] = (count[c] || 0) + 1;
});
if (d.r.length < 400) errs.push(`solo ${d.r.length} rondas`);
console.log(`${d.r.length} rondas, ${d.r.filter(r => r.length === 7).length} trampas`, count);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('OK');
