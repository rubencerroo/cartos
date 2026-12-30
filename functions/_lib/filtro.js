// Quita el contenido +18 de los datos de los juegos antes de enviarlos a un móvil sin desbloquear.
// Se considera +18:
//   - un objeto con adult / adulto / adultos / beber a true, o con id "picante";
//   - una clave (categoría) de CLAVES o con "+18" en el nombre;
//   - una frase o carta suelta de una lista larga que contenga alguna palabra de PALABRAS.
const CLAVES = /\+18|^(picante|extremo|adultos?|duo18)$/i;
const LARGA = 10; // las listas más cortas son opciones de una pregunta: no se tocan una a una

const L = '(?<![\\p{L}])', R = '(?![\\p{L}])';
const PALABRAS = new RegExp(L + '(?:' + [
  // alcohol y drogas
  'alcoh[oó]l\\p{L}*', 'juegos? de beber', '(?:una|la|segunda|tercera|primera) copa', 'copa a', 'cuando bebes', 'bebida de batalla', 'que (?:no )?bebe', 'apuestas online', 'apuestas? deportivas?', 'loter[ií]as y apuestas', 'cervezas?', 'cervecitas?', 'birras?', 'cubatas?', 'chupitos?', 'gin[- ]?tonics?', 'ginebra', 'vodka', 'tequila', 'whisk(?:y|ey)s?', 'g[üu]isqui',
  'ron', 'mojitos?', 'calimocho', 'kalimotxo', 'sangr[ií]a', 'vinos?', 'champ[aá]n', 'cava', 'verm[uú]t?', '[🍺🍻🍷🍸🍹🥂🍾🥃]', 'cañas?', 'garraf[oó]n', 'licor(?:es)?', 'orujo', 'absenta', 'c[oó]cteles', 'c[oó]ctel', 'carajillos?',
  'botell[oó]n(?:es)?', 'borrach\\p{L}*', 'emborrach\\p{L}*', 'resac[oa]s?', 'beer pong', 'barra libre', 'de copas', 'unas copas', 'dos copas', 'tres copas', 'after', 'afters',
  'porros?', 'marihuana', 'coca[ií]na', 'drogas?', 'drogad\\p{L}*', 'hach[ií]s', 'tabaco', 'cigarr\\p{L}*', 'fumar', 'fumado', 'vapear', 'vapeadores', 'casinos?',
  // sexo
  'sex', 'sexo', 'bragas', 'liarte', 'liad[oa]s? con', 'en la cama', 'l[ií]e con', 'liarse', 'ligues?', 'sexual\\p{L}*', 'sext\\p{L}ng', 'sexys?', 'er[oó]tic\\p{L}*', 'porno\\p{L}*', 'cond[oó]n(?:es)?', 'preservativos?', 'org[ií]as?', 'orgasmos?', 'masturb\\p{L}*', 'follar\\p{L}*', 'follad\\p{L}*',
  'strip\\p{L}*', 'stripper\\p{L}*', 'striptease', 'desnud\\p{L}*', 'en pelotas', 'en bolas', 'nudista', 'nudismo', 'kamasutra', 'tr[ií]os', 'hacer un tr[ií]o', 'un tr[ií]o', 'l[ií]o de una noche', 'rollo de una noche',
  'acost(?:ado|ada|arte|arme|arse|arías|aste) con', 'en la cama con', 'subid[oa]s? de tono', 'picantes? de', 'mensajes? picantes?', 'fotos? picantes?', 'tinder', 'bumble', 'onlyfans', 'lencer[ií]a', 'tangas?', 'prostitu\\p{L}*', 'put[oa]s?', 'putero',
  'polvos? r[aá]pidos?', 'echar un polvo', 'enrollad[oa]s? con', 'enrollarte', 'enrollarme', 'enrollarse', 'infiel(?:es)?', 'infidelidad\\p{L}*', 'amantes?', 'cuernos', 'fantas[ií]as? sexual\\p{L}*', 'pezon(?:es)?', 'tetas?', 'pene', 'vagina', 'viagra', 'ligue de una noche',
].join('|') + ')' + R, 'iu');

const paquete = v => typeof v === 'string' && v.split('|').length >= LARGA; // "A|B|C…": lista en una sola cadena
const larga = v => paquete(v) || (Array.isArray(v) && v.length >= LARGA);
const contieneLista = v => larga(v) || (v && typeof v === 'object' && Object.values(v).some(contieneLista));
const marcado = v => !!v && typeof v === 'object' && !Array.isArray(v) && !!(v.adult || v.adulto === true || v.adulto === 1 || v.adultos === true || v.adultos === 1 || v.beber === true || v.id === 'picante' || /\+18|^picante$/i.test(v.name || v.n || '') || v.t === 'adultos');
const texto = v => typeof v === 'string' ? v : JSON.stringify(v);

export const esAdulto = s => PALABRAS.test(s);

export function limpiar(v) {
  // Un caso de Detective sin alguna de sus pistas no tiene solución: se quita entero
  if (Array.isArray(v) && v[0]?.pistas) return v.filter(x => !PALABRAS.test(texto(x).replace(/vino (?=a |al |de |con |en )/gi, '')));
  if (paquete(v)) return v.split('|').filter(x => !PALABRAS.test(x)).join('|');
  if (Array.isArray(v)) {
    const suelta = larga(v);
    return v.filter(x => !marcado(x) && (!suelta || contieneLista(x) || !PALABRAS.test(texto(x)))).map(limpiar);
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k, x]) => !CLAVES.test(k) && !marcado(x)).map(([k, x]) => [k, limpiar(x)]));
  return v;
}

// decks.js de ¿Quién soy? es "const DECKS = [...];" en vez de JSON
export function limpiarFichero(txt) {
  const m = txt.match(/^(\s*const \w+\s*=\s*)([\s\S]*?)(;?\s*)$/);
  return m ? m[1] + JSON.stringify(limpiar(JSON.parse(m[2]))) + m[3] : JSON.stringify(limpiar(JSON.parse(txt)));
}
