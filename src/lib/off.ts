// Búsqueda de productos por código de barras en Open Food Facts (gratis, sin clave).
import type { Macros } from '../types';

export interface OffProduct {
  barcode: string;
  name: string;
  brand?: string;
  per100: Macros;
  basis: 'g' | 'ml';
  servingGrams?: number;
  complete: boolean; // trae kcal y proteína
}

function num(v: unknown): number | undefined {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
}

/** Convierte la respuesta JSON de OFF en nuestro formato. Exportado para tests. */
export function mapOffProduct(barcode: string, json: any): OffProduct | null {
  if (!json || json.status !== 1 || !json.product) return null;
  const p = json.product;
  const n = p.nutriments ?? {};
  let kcal = num(n['energy-kcal_100g']);
  if (kcal === undefined) {
    const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g']);
    if (kj !== undefined) kcal = kj / 4.184;
  }
  const per100: Macros = {
    kcal: Math.round((kcal ?? 0) * 10) / 10,
    p: num(n['proteins_100g']) ?? 0,
    c: num(n['carbohydrates_100g']) ?? 0,
    f: num(n['fat_100g']) ?? 0
  };
  const qty = String(p.quantity ?? '').toLowerCase();
  const basis: 'g' | 'ml' = /ml|\bl\b|litro|cl/.test(qty) ? 'ml' : 'g';
  const name = (p.product_name_es || p.product_name || p.generic_name_es || p.generic_name || '').trim();
  return {
    barcode,
    name: name || `Producto ${barcode}`,
    brand: (p.brands ?? '').split(',')[0]?.trim() || undefined,
    per100,
    basis,
    servingGrams: num(p.serving_quantity),
    complete: kcal !== undefined && num(n['proteins_100g']) !== undefined
  };
}

export async function lookupBarcode(barcode: string, signal?: AbortSignal): Promise<OffProduct | null> {
  const fields = 'product_name,product_name_es,generic_name,generic_name_es,brands,nutriments,serving_quantity,quantity';
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`;
  const res = await fetch(url, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts respondió ${res.status}`);
  return mapOffProduct(barcode, await res.json());
}
