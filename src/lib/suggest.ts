// Sugerencias para cerrar el día: llegar a la proteína sin pasarse de calorías.
import type { Food } from '../types';
import { findUnit, macrosFor } from './nutrition';
import { norm } from './normalize';

export interface SuggestionPart {
  food: Food;
  qty: number;
  unit: string;
  kcal: number;
  p: number;
}

export interface Suggestion {
  parts: SuggestionPart[];
  kcal: number;
  p: number;
  reaches: boolean; // llega al mínimo de proteína
  fits: boolean; // no se pasa de las kcal
}

/** Unidad "natural" para sugerir un alimento. */
function suggestUnit(food: Food): string {
  const un = food.units.find((u) => norm(u.name) === 'unidad');
  if (un) return un.name;
  if (findUnit(food, food.defaultUnit)) return food.defaultUnit;
  return food.basis;
}

function maxServings(food: Food, unit: string): number {
  const u = findUnit(food, unit);
  if (!u || u.grams <= 1) return 1;
  const n = norm(food.name);
  if (n.includes('huevo') || n.includes('clara')) return 4;
  if (norm(unit) === 'scoop') return 2;
  return 2;
}

/**
 * @param kcalLeft calorías que quedan (puede ser negativo)
 * @param proteinLeft gramos de proteína que faltan para el mínimo
 */
export function suggest(foods: Food[], kcalLeft: number, proteinLeft: number, limit = 4): Suggestion[] {
  if (proteinLeft <= 0) return [];
  // Solo alimentos sugeribles y con buena densidad de proteína (≥ 7 g por 100 kcal)
  const pool = foods.filter((f) => !f.noSuggest && f.per100.kcal > 0 && (f.per100.p / f.per100.kcal) * 100 >= 7);
  const singles: SuggestionPart[][] = [];
  for (const food of pool) {
    const unit = suggestUnit(food);
    const max = maxServings(food, unit);
    for (let q = 1; q <= max; q++) {
      const m = macrosFor(food, q, unit);
      singles.push([{ food, qty: q, unit, kcal: m.kcal, p: m.p }]);
    }
  }
  const combos: SuggestionPart[][] = [...singles];
  // pares de alimentos distintos
  for (let i = 0; i < singles.length; i++) {
    for (let j = i + 1; j < singles.length; j++) {
      if (singles[i][0].food.id === singles[j][0].food.id) continue;
      combos.push([singles[i][0], singles[j][0]]);
    }
  }
  const budget = Math.max(kcalLeft, 0);
  const all: Suggestion[] = combos.map((parts) => {
    const kcal = parts.reduce((a, b) => a + b.kcal, 0);
    const p = parts.reduce((a, b) => a + b.p, 0);
    // Se tolera pasarse 5% del total por redondeo, pero se marca
    return { parts, kcal, p, reaches: p >= proteinLeft - 2, fits: kcal <= budget };
  });

  const rank = (s: Suggestion) => {
    const tagBonus = s.parts.some((x) => x.food.tags.includes('rapido') || x.food.tags.includes('economico')) ? 5 : 0;
    if (s.fits && s.reaches) return 10000 - s.kcal + tagBonus - s.parts.length * 15; // llega con menos kcal
    if (s.fits) return 5000 + s.p * 10 + tagBonus; // la que más se acerca sin pasarse
    // si no cabe nada: lo que llega a la proteína con menos kcal ("si vas a comer, que sea esto")
    if (s.reaches) return 3000 - s.kcal - s.parts.length * 15;
    return 1000 + s.p * 10 - s.kcal;
  };

  const sorted = all.sort((a, b) => rank(b) - rank(a));
  const out: Suggestion[] = [];
  const usedFoods = new Map<string, number>();
  for (const s of sorted) {
    // diversidad: no repetir el mismo alimento más de 2 veces en el top
    if (s.parts.some((x) => (usedFoods.get(x.food.id) ?? 0) >= 2)) continue;
    out.push(s);
    s.parts.forEach((x) => usedFoods.set(x.food.id, (usedFoods.get(x.food.id) ?? 0) + 1));
    if (out.length >= limit) break;
  }
  return out;
}
