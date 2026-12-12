// Registro rápido por texto: "3 huevos, 1 marraqueta, 150 g pollo, 1 scoop proteína".
import type { Food } from '../types';
import { norm, singular, STATE_WORDS, STOPWORDS, tokenMatch, tokens } from './normalize';
import { findUnit } from './nutrition';

const NUM_WORDS: Record<string, number> = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, doce: 12, medio: 0.5, media: 0.5, cuarto: 0.25, tercio: 1 / 3,
  par: 2, docena: 12
};

/** Sinónimos de unidades → nombre canónico (como se guarda en el alimento). */
const UNIT_WORDS: Record<string, string> = {
  g: 'g', gr: 'g', grs: 'g', gramo: 'g', gramos: 'g',
  kg: 'kg', kilo: 'kg', kilos: 'kg',
  ml: 'ml', cc: 'ml', mililitro: 'ml', mililitros: 'ml',
  l: 'l', litro: 'l', litros: 'l',
  taza: 'taza', tazas: 'taza', tazon: 'taza', tazones: 'taza',
  vaso: 'vaso', vasos: 'vaso',
  cucharada: 'cucharada', cucharadas: 'cucharada', cda: 'cucharada', cdas: 'cucharada',
  cucharadita: 'cucharadita', cucharaditas: 'cucharadita', cdta: 'cucharadita', cdtas: 'cucharadita',
  rebanada: 'rebanada', rebanadas: 'rebanada', lamina: 'rebanada', laminas: 'rebanada',
  tajada: 'rebanada', tajadas: 'rebanada', feta: 'rebanada', fetas: 'rebanada',
  loncha: 'rebanada', lonchas: 'rebanada', rodaja: 'rebanada', rodajas: 'rebanada',
  scoop: 'scoop', scoops: 'scoop', medida: 'scoop', medidas: 'scoop',
  unidad: 'unidad', unidades: 'unidad', u: 'unidad',
  plato: 'plato', platos: 'plato',
  porcion: 'porcion', porciones: 'porcion', racion: 'porcion', raciones: 'porcion',
  trozo: 'trozo', trozos: 'trozo', pedazo: 'trozo', pedazos: 'trozo',
  lata: 'lata', latas: 'lata',
  punado: 'punado', punados: 'punado',
  barra: 'barra', barras: 'barra',
  sobre: 'sobre', sobres: 'sobre',
  pote: 'pote', potes: 'pote'
};

export interface ParsedChunk {
  raw: string;
  qty: number | null;
  unit: string | null; // canónico
  name: string; // texto del alimento normalizado
  stateHint: 'crudo' | 'cocido' | null;
}

export interface MatchOption {
  food: Food;
  score: number;
}

export interface ParsedItem extends ParsedChunk {
  status: 'ok' | 'ambiguous' | 'unknown' | 'unit';
  food?: Food;
  options: MatchOption[];
  qtyFinal: number;
  unitFinal: string; // nombre de unidad del alimento, o 'g'/'ml'
}

function prep(text: string): string {
  return norm(
    text
      .replace(/½/g, ' 1/2 ')
      .replace(/¼/g, ' 1/4 ')
      .replace(/¾/g, ' 3/4 ')
      .replace(/(\d),(\d)/g, '$1.$2') // 1,5 → 1.5
  )
    .replace(/(\d)([a-z])/g, '$1 $2') // 150g → 150 g
    .replace(/\b(\d+) y medi[oa]\b/g, (_, n) => String(Number(n) + 0.5));
}

function readNumber(tok: string): number | null {
  if (/^\d+(\.\d+)?$/.test(tok)) return parseFloat(tok);
  const fr = tok.match(/^(\d+)\/(\d+)$/);
  if (fr) return Number(fr[1]) / Number(fr[2]);
  if (tok in NUM_WORDS) return NUM_WORDS[tok];
  return null;
}

/** Divide el texto en trozos, uno por alimento. */
export function splitText(text: string): string[] {
  const t = prep(text);
  const parts = t.split(/,|;|\n|\+| y | con | mas | ademas | luego | despues /);
  const out: string[] = [];
  for (const part of parts) {
    const words = part.trim().split(' ').filter(Boolean);
    if (!words.length) continue;
    // Si aparece un número después de palabras normales, empieza un alimento nuevo:
    // "2 huevos 1 pan" → ["2 huevos", "1 pan"]
    let cur: string[] = [];
    let seenWord = false;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const isNum = /^\d/.test(w) || (w in NUM_WORDS && w !== 'par' && w !== 'cuarto' && w !== 'tercio');
      // "una de jamón": "una" sigue siendo cantidad; "media" sola tras palabra = cantidad nueva
      if (isNum && seenWord && !(w in UNIT_WORDS)) {
        out.push(cur.join(' '));
        cur = [];
        seenWord = false;
      }
      cur.push(w);
      if (!isNum && !(w in UNIT_WORDS) && !STOPWORDS.has(w)) seenWord = true;
    }
    if (cur.length) out.push(cur.join(' '));
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

export function parseChunk(chunk: string): ParsedChunk {
  const words = chunk.split(' ').filter(Boolean);
  let qty: number | null = null;
  let unit: string | null = null;
  let stateHint: 'crudo' | 'cocido' | null = null;
  let prevWordOne = false;
  const nameWords: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const n = readNumber(w);
    if (n !== null && unit === null && nameWords.length === 0) {
      if (qty === null) {
        qty = n;
        prevWordOne = w === 'un' || w === 'una';
        continue;
      }
      if (n < 1) {
        qty = prevWordOne ? n : qty + n; // "un cuarto" = 0.25 ; "1 1/2" = 1.5
        prevWordOne = false;
        continue;
      }
    }
    if (unit === null && w in UNIT_WORDS && nameWords.length === 0) {
      unit = UNIT_WORDS[w];
      continue;
    }
    if (STATE_WORDS[w]) {
      stateHint = STATE_WORDS[w];
      continue;
    }
    // unidad al final: "pollo 150 g"
    if (n !== null && nameWords.length > 0 && qty === null) {
      qty = n;
      continue;
    }
    if (w in UNIT_WORDS && qty !== null && unit === null && nameWords.length > 0) {
      unit = UNIT_WORDS[w];
      continue;
    }
    nameWords.push(w);
  }
  const name = nameWords.filter((w) => !STOPWORDS.has(w)).join(' ');
  return { raw: chunk, qty, unit, name, stateHint };
}

/** Puntaje 0..1 de qué tanto calza un texto con un nombre/alias. */
function scoreName(q: string[], cand: string[]): number {
  if (!q.length || !cand.length) return 0;
  if (q.join(' ') === cand.join(' ')) return 1;
  let hit = 0;
  for (const t of q) if (cand.some((c) => tokenMatch(t, c))) hit++;
  if (!hit) return 0;
  const union = q.length + cand.length - hit;
  let s = hit / union;
  if (hit === q.length) s += 0.15; // todo lo que escribí está en el nombre
  if (tokenMatch(q[0], cand[0])) s += 0.05; // misma palabra principal
  return Math.min(s, 0.99);
}

export function matchFood(name: string, foods: Food[], stateHint: 'crudo' | 'cocido' | null = null): MatchOption[] {
  const q = tokens(name);
  if (!q.length) return [];
  const opts: MatchOption[] = [];
  for (const food of foods) {
    const names = [food.name, ...food.aliases];
    let best = 0;
    for (const n of names) best = Math.max(best, scoreName(q, tokens(n)));
    if (best <= 0) continue;
    // preferencia crudo/cocido: si no lo dices, asume cocido (lo que te comes)
    if (food.state === 'crudo' && stateHint !== 'crudo') best -= 0.3;
    if (food.state === 'cocido' && stateHint === 'crudo') best -= 0.3;
    if (best > 0) opts.push({ food, score: best });
  }
  return opts.sort((a, b) => b.score - a.score);
}

/** Elige unidad y cantidad finales para un alimento. */
export function resolveQty(food: Food, qty: number | null, unit: string | null): { qty: number; unit: string; ok: boolean } {
  if (unit === 'kg') return { qty: (qty ?? 1) * 1000, unit: food.basis, ok: true };
  if (unit === 'l') return { qty: (qty ?? 1) * 1000, unit: food.basis, ok: true };
  if (unit === 'g' || unit === 'ml') return { qty: qty ?? 100, unit: food.basis, ok: true };
  if (unit) {
    const u = findUnit(food, unit);
    if (u) return { qty: qty ?? 1, unit: u.name, ok: true };
    // "1 porción" sin esa unidad: usa la unidad por defecto
    if (unit === 'porcion' || unit === 'unidad') return { qty: qty ?? 1, unit: food.defaultUnit, ok: true };
    return { qty: qty ?? 1, unit: food.defaultUnit, ok: false };
  }
  if (qty === null) return { qty: 1, unit: food.defaultUnit, ok: true };
  // número sin unidad: "150 pollo" → gramos; "2 huevos" → unidades
  if (qty > 15) return { qty, unit: food.basis, ok: true };
  const un = food.units.find((u) => norm(u.name) === 'unidad');
  return { qty, unit: un ? un.name : food.defaultUnit, ok: true };
}

export function parseText(text: string, foods: Food[]): ParsedItem[] {
  const chunks = splitText(text).map(parseChunk);
  // "pollo, 150 g" → une cantidad suelta con el alimento anterior
  const merged: ParsedChunk[] = [];
  for (const ch of chunks) {
    const prev = merged[merged.length - 1];
    if (!ch.name && prev && prev.qty === null && ch.qty !== null) {
      prev.qty = ch.qty;
      prev.unit = ch.unit;
      continue;
    }
    merged.push(ch);
  }
  return merged.map((ch) => {
    let options = ch.name ? matchFood(ch.name, foods, ch.stateHint) : [];
    // "1 scoop" sin nombre: busca el único alimento que tenga esa unidad
    if (!ch.name && ch.unit) {
      const withUnit = foods.filter((f) => f.units.some((u) => singular(norm(u.name)) === ch.unit));
      options = withUnit.map((food) => ({ food, score: withUnit.length === 1 ? 1 : 0.5 }));
    }
    const best = options[0];
    const base = { ...ch, options: options.slice(0, 6) };
    if (!best || best.score < 0.45) {
      return { ...base, status: 'unknown' as const, qtyFinal: ch.qty ?? 1, unitFinal: ch.unit ?? 'g' };
    }
    const second = options[1];
    const ambiguous = !!second && best.score < 1 && best.score - second.score < 0.08;
    const r = resolveQty(best.food, ch.qty, ch.unit);
    return {
      ...base,
      food: best.food,
      status: ambiguous ? ('ambiguous' as const) : r.ok ? ('ok' as const) : ('unit' as const),
      qtyFinal: r.qty,
      unitFinal: r.unit
    };
  });
}
