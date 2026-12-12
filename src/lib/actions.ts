// Operaciones sobre la base de datos usadas por las pantallas.
import { db } from '../db';
import type { Entry, Food, Meal, SavedMeal } from '../types';
import { uid } from './id';
import { gramsFor, macrosForGrams } from './nutrition';
import { norm } from './normalize';

export function buildEntry(food: Food, qty: number, unit: string, meal: Meal, date: string, time = Date.now()): Entry {
  const grams = gramsFor(food, qty, unit);
  const m = macrosForGrams(food, Number.isFinite(grams) ? grams : 0);
  return {
    id: uid(),
    date,
    time,
    meal,
    foodId: food.id,
    name: displayName(food),
    qty,
    unit,
    grams: Number.isFinite(grams) ? grams : 0,
    ...m
  };
}

export function displayName(food: Food): string {
  const st = food.state === 'cocido' ? ' (cocido)' : food.state === 'crudo' ? ' (crudo)' : '';
  return food.name + st;
}

export async function addEntries(entries: Entry[]): Promise<void> {
  await db.entries.bulkAdd(entries);
}

export async function deleteEntries(ids: string[]): Promise<void> {
  await db.entries.bulkDelete(ids);
}

export async function updateEntry(entry: Entry, qty: number, unit: string, meal: Meal): Promise<void> {
  const food = await db.foods.get(entry.foodId);
  if (!food) {
    // alimento borrado: escala proporcionalmente
    const k = qty / entry.qty;
    await db.entries.update(entry.id, { qty, meal, grams: entry.grams * k, kcal: entry.kcal * k, p: entry.p * k, c: entry.c * k, f: entry.f * k });
    return;
  }
  const e = buildEntry(food, qty, unit, meal, entry.date, entry.time);
  await db.entries.put({ ...e, id: entry.id });
}

export async function logSavedMeal(sm: SavedMeal, meal: Meal, date: string): Promise<Entry[]> {
  const foods = await db.foods.bulkGet(sm.items.map((i) => i.foodId));
  const now = Date.now();
  const entries: Entry[] = [];
  sm.items.forEach((it, i) => {
    const f = foods[i];
    if (f) entries.push(buildEntry(f, it.qty, it.unit, meal, date, now + i));
  });
  await addEntries(entries);
  return entries;
}

/** Copia todos los registros (o los de una comida) de un día a otro. */
export async function copyDay(from: string, to: string, meal?: Meal): Promise<Entry[]> {
  const src = await db.entries.where('date').equals(from).toArray();
  const now = Date.now();
  const copies = src
    .filter((e) => !meal || e.meal === meal)
    .map((e, i) => ({ ...e, id: uid(), date: to, time: now + i }));
  await addEntries(copies);
  return copies;
}

export async function saveFood(food: Food): Promise<void> {
  await db.foods.put({ ...food, updatedAt: Date.now() });
}

/** Aprende un sinónimo nuevo ("pan amasado" → alimento elegido). */
export async function addAlias(foodId: string, alias: string): Promise<void> {
  const food = await db.foods.get(foodId);
  const a = norm(alias);
  if (!food || !a) return;
  if (norm(food.name) === a || food.aliases.some((x) => norm(x) === a)) return;
  await db.foods.update(foodId, { aliases: [...food.aliases, a], updatedAt: Date.now() });
}

export async function saveMealFromEntries(name: string, entries: Entry[], meal?: Meal): Promise<void> {
  await db.meals.put({
    id: uid(),
    name,
    meal,
    items: entries.map((e) => ({ foodId: e.foodId, qty: e.qty, unit: e.unit }))
  });
}
