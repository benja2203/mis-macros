import { describe, expect, it } from 'vitest';
import { computeTarget, DEFAULT_SETTINGS } from '../src/lib/targets';
import { suggest } from '../src/lib/suggest';
import { seedFoods } from '../src/data/seed';
import { movingAverage, weeklyRate } from '../src/lib/trend';
import { addDays, logicalDate, mealForTime } from '../src/lib/day';
import { mapOffProduct } from '../src/lib/off';
import { kcalCheck } from '../src/lib/nutrition';

describe('metas', () => {
  it('calcula gasto y meta para el perfil por defecto', () => {
    const t = computeTarget(DEFAULT_SETTINGS, 93);
    expect(Math.round(t.bmr)).toBe(1939);
    expect(Math.round(t.tdee)).toBe(2666);
    expect(t.target).toBe(2050);
  });
  it('tope de 1% semanal', () => {
    const t = computeTarget({ ...DEFAULT_SETTINGS, ratePct: 3 }, 93);
    expect(t.ratePct).toBe(1);
    expect(t.weeklyLossKg).toBeCloseTo(0.93);
  });
  it('override manual', () => {
    expect(computeTarget({ ...DEFAULT_SETTINGS, kcalOverride: 2200 }, 93).target).toBe(2200);
  });
});

describe('sugerencias', () => {
  const foods = seedFoods(0);
  it('llega a la proteína sin pasarse', () => {
    const s = suggest(foods, 400, 40);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0].fits).toBe(true);
    expect(s[0].reaches).toBe(true);
    expect(s[0].kcal).toBeLessThanOrEqual(400);
  });
  it('nada si ya llegó', () => {
    expect(suggest(foods, 400, 0)).toEqual([]);
  });
  it('sin kcal disponibles igual propone lo menos malo', () => {
    const s = suggest(foods, -50, 30);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0].fits).toBe(false);
  });
  it('no sugiere pan ni queque', () => {
    const s = suggest(foods, 2000, 100, 10);
    const ids = s.flatMap((x) => x.parts.map((p) => p.food.id));
    expect(ids).not.toContain('seed-marraqueta');
    expect(ids).not.toContain('seed-queque');
  });
});

describe('tendencia', () => {
  it('promedio móvil de 7 días', () => {
    const logs = [93, 92.4, 93.2, 92.6, 92.2, 92.8, 92.0, 91.8].map((kg, i) => ({ date: addDays('2026-12-01', i), kg }));
    const t = movingAverage(logs);
    expect(t[0].avg).toBe(93);
    expect(t[6].avg).toBeCloseTo((93 + 92.4 + 93.2 + 92.6 + 92.2 + 92.8 + 92.0) / 7);
    expect(t[7].avg).toBeCloseTo((92.4 + 93.2 + 92.6 + 92.2 + 92.8 + 92.0 + 91.8) / 7);
    expect(weeklyRate(t)!).toBeLessThan(0);
  });
});

describe('día lógico', () => {
  it('antes de las 4 AM cuenta como el día anterior', () => {
    expect(logicalDate(new Date(2026, 11, 12, 1, 30), 4)).toBe('2026-12-11');
    expect(logicalDate(new Date(2026, 11, 12, 4, 1), 4)).toBe('2026-12-12');
  });
  it('comida según hora', () => {
    expect(mealForTime(new Date(2026, 0, 1, 8))).toBe('desayuno');
    expect(mealForTime(new Date(2026, 0, 1, 13))).toBe('almuerzo');
    expect(mealForTime(new Date(2026, 0, 1, 19, 45))).toBe('once');
    expect(mealForTime(new Date(2026, 0, 1, 22))).toBe('cena');
  });
});

describe('open food facts', () => {
  it('mapea un producto', () => {
    const p = mapOffProduct('7801234567890', {
      status: 1,
      product: {
        product_name: 'Yogur Protein', brands: 'Soprole, Otra', quantity: '155 g', serving_quantity: 155,
        nutriments: { 'energy-kcal_100g': 65, proteins_100g: 9.7, carbohydrates_100g: 5.2, fat_100g: 0.5 }
      }
    })!;
    expect(p.name).toBe('Yogur Protein');
    expect(p.brand).toBe('Soprole');
    expect(p.per100.p).toBe(9.7);
    expect(p.servingGrams).toBe(155);
    expect(p.complete).toBe(true);
  });
  it('convierte kJ y detecta no encontrado', () => {
    const p = mapOffProduct('1', { status: 1, product: { product_name: 'X', quantity: '1 L', nutriments: { 'energy-kj_100g': 418.4 } } })!;
    expect(p.per100.kcal).toBe(100);
    expect(p.basis).toBe('ml');
    expect(p.complete).toBe(false);
    expect(mapOffProduct('2', { status: 0 })).toBeNull();
  });
});

describe('chequeo de etiqueta', () => {
  it('detecta kcal inconsistentes', () => {
    expect(kcalCheck({ kcal: 375, p: 84, c: 4, f: 1.5 }).ok).toBe(true);
    expect(kcalCheck({ kcal: 37, p: 84, c: 4, f: 1.5 }).ok).toBe(false);
  });
});
