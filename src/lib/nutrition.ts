import type { Food, Macros, Unit } from '../types';
import { norm, round } from './normalize';

export const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 };

/** Unidades base siempre disponibles. */
export function baseUnit(food: Food): string {
  return food.basis; // 'g' o 'ml'
}

export function allUnits(food: Food): Unit[] {
  return [{ name: food.basis, grams: 1 }, ...food.units];
}

export function findUnit(food: Food, unitName: string): Unit | undefined {
  const u = norm(unitName);
  if (u === 'g' || u === 'ml') return { name: food.basis, grams: 1 };
  return food.units.find((x) => norm(x.name) === u);
}

export function gramsFor(food: Food, qty: number, unitName: string): number {
  const u = findUnit(food, unitName);
  return u ? qty * u.grams : NaN;
}

export function macrosForGrams(food: Food, grams: number): Macros {
  const k = grams / 100;
  return {
    kcal: food.per100.kcal * k,
    p: food.per100.p * k,
    c: food.per100.c * k,
    f: food.per100.f * k
  };
}

export function macrosFor(food: Food, qty: number, unitName: string): Macros {
  const g = gramsFor(food, qty, unitName);
  return Number.isFinite(g) ? macrosForGrams(food, g) : ZERO;
}

export function sum(list: Macros[]): Macros {
  return list.reduce(
    (a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f }),
    { ...ZERO }
  );
}

/** Revisa si kcal declaradas calzan con 4P + 4C + 9F (para detectar errores al tipear). */
export function kcalCheck(m: Macros): { expected: number; ok: boolean } {
  const expected = 4 * m.p + 4 * m.c + 9 * m.f;
  if (m.kcal < 20 && expected < 20) return { expected, ok: true };
  const diff = Math.abs(expected - m.kcal) / Math.max(m.kcal, expected, 1);
  return { expected: round(expected), ok: diff <= 0.2 };
}

/** Texto corto de una cantidad: "2 rebanada" → "2 rebanadas". */
export function qtyText(qty: number, unit: string): string {
  const q = round(qty, 2);
  const qs = String(q).replace('.', ',');
  if (unit === 'g' || unit === 'ml') return `${qs} ${unit}`;
  const plural = q !== 1 && !unit.endsWith('s') && !unit.includes('(') ? pluralize(unit) : unit;
  return `${qs} ${plural}`;
}

function pluralize(w: string): string {
  const first = w.split(' ')[0];
  const rest = w.slice(first.length);
  let p = first;
  if (/[aeiou]$/.test(first)) p = first + 's';
  else if (first.endsWith('z')) p = first.slice(0, -1) + 'ces';
  else p = first + 'es';
  if (first === 'scoop') p = 'scoops';
  return p + rest;
}
