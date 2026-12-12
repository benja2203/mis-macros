// Base de datos local (IndexedDB) con Dexie. Todo queda en tu celular.
import Dexie, { type Table } from 'dexie';
import type { Entry, Food, SavedMeal, Settings, WeightLog } from './types';
import { seedFoods, seedMeals } from './data/seed';
import { DEFAULT_SETTINGS } from './lib/targets';

export interface KV {
  key: string;
  value: unknown;
}

class MacrosDB extends Dexie {
  foods!: Table<Food, string>;
  entries!: Table<Entry, string>;
  meals!: Table<SavedMeal, string>;
  weights!: Table<WeightLog, string>;
  kv!: Table<KV, string>;

  constructor() {
    super('mis-macros');
    this.version(1).stores({
      foods: 'id, name, barcode, updatedAt',
      entries: 'id, date, time, foodId',
      meals: 'id, name',
      weights: 'date',
      kv: 'key'
    });
  }
}

export const db = new MacrosDB();

export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings');
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const cur = await getSettings();
  await db.kv.put({ key: 'settings', value: { ...cur, ...patch } });
}

/** Carga la biblioteca inicial la primera vez que abres la app. */
export async function ensureSeed(): Promise<void> {
  const s = await getSettings();
  if (s.seeded) return;
  await db.transaction('rw', [db.foods, db.meals, db.kv], async () => {
    const existing = new Set((await db.foods.toCollection().primaryKeys()) as string[]);
    await db.foods.bulkPut(seedFoods().filter((f) => !existing.has(f.id)));
    await db.meals.bulkPut(seedMeals());
    await db.kv.put({ key: 'settings', value: { ...s, seeded: true } });
  });
}

/** Pide al navegador que no borre los datos si falta espacio. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* ignorado */
  }
  return false;
}
