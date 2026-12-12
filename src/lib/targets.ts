// Cálculo de gasto energético y meta de calorías.
import type { Settings } from '../types';

export const ACTIVITY_OPTIONS = [
  { value: 1.2, label: 'Sedentario (sin entrenar)' },
  { value: 1.375, label: 'Ligero: trabajo sentado + 1–3 entrenos/sem' },
  { value: 1.465, label: 'Ligero-moderado: sentado + 4–5 entrenos/sem' },
  { value: 1.55, label: 'Moderado: 4–5 entrenos + >8.000 pasos' },
  { value: 1.725, label: 'Alto: entreno diario + trabajo activo' }
];

/** Kcal por kg de grasa corporal (aprox.). */
export const KCAL_PER_KG = 7700;

/** Metabolismo basal, Mifflin-St Jeor. */
export function bmr(s: Pick<Settings, 'sex' | 'age' | 'heightCm'>, kg: number): number {
  return 10 * kg + 6.25 * s.heightCm - 5 * s.age + (s.sex === 'm' ? 5 : -161);
}

export function tdee(s: Settings, kg: number): number {
  return bmr(s, kg) * s.activity;
}

export interface TargetInfo {
  bmr: number;
  tdee: number;
  weeklyLossKg: number;
  deficit: number;
  suggested: number; // meta calculada
  target: number; // meta en uso (override o calculada)
  belowBmr: boolean;
  ratePct: number;
}

export function computeTarget(s: Settings, kg: number): TargetInfo {
  const ratePct = Math.min(Math.max(s.ratePct, 0), 1); // tope: 1% por semana
  const b = bmr(s, kg);
  const t = b * s.activity;
  const weeklyLossKg = (kg * ratePct) / 100;
  const deficit = (weeklyLossKg * KCAL_PER_KG) / 7;
  const suggested = Math.round((t - deficit) / 50) * 50;
  const target = s.kcalOverride && s.kcalOverride > 0 ? s.kcalOverride : suggested;
  return { bmr: b, tdee: t, weeklyLossKg, deficit, suggested, target, belowBmr: target < b, ratePct };
}

export const DEFAULT_SETTINGS: Settings = {
  sex: 'm',
  age: 23,
  heightCm: 179,
  weightKg: 93,
  activity: 1.375,
  ratePct: 0.6,
  proteinMin: 150,
  proteinIdeal: 170,
  dayCutoffHour: 4,
  kitchenClose: '21:30',
  fastHours: 12
};
