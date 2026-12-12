// Respaldo: exportar e importar todos los datos en JSON.
import { db } from '../db';

export async function exportData(): Promise<string> {
  const data = {
    app: 'mis-macros',
    version: 1,
    exportedAt: new Date().toISOString(),
    foods: await db.foods.toArray(),
    entries: await db.entries.toArray(),
    meals: await db.meals.toArray(),
    weights: await db.weights.toArray(),
    settings: await db.kv.toArray()
  };
  return JSON.stringify(data, null, 1);
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (data.app !== 'mis-macros') throw new Error('El archivo no es un respaldo de Mis Macros');
  await db.transaction('rw', [db.foods, db.entries, db.meals, db.weights, db.kv], async () => {
    await Promise.all([db.foods.clear(), db.entries.clear(), db.meals.clear(), db.weights.clear(), db.kv.clear()]);
    await db.foods.bulkPut(data.foods ?? []);
    await db.entries.bulkPut(data.entries ?? []);
    await db.meals.bulkPut(data.meals ?? []);
    await db.weights.bulkPut(data.weights ?? []);
    await db.kv.bulkPut(data.settings ?? []);
  });
}

export function download(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
