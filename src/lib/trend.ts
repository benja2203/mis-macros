// Tendencia de peso: promedio móvil de 7 días.
import type { WeightLog } from '../types';
import { daysBetween } from './day';

export interface TrendPoint {
  date: string;
  kg: number;
  avg: number; // promedio de los registros de los últimos 7 días (incluido hoy)
}

export function movingAverage(logs: WeightLog[], window = 7): TrendPoint[] {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((l, i) => {
    const inWin: number[] = [];
    for (let j = i; j >= 0; j--) {
      if (daysBetween(sorted[j].date, l.date) >= window) break;
      inWin.push(sorted[j].kg);
    }
    const avg = inWin.reduce((a, b) => a + b, 0) / inWin.length;
    return { date: l.date, kg: l.kg, avg };
  });
}

/** Cambio semanal de la tendencia (kg/semana) usando los últimos ~14 días. Negativo = bajando. */
export function weeklyRate(points: TrendPoint[]): number | null {
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  // busca el punto más antiguo dentro de 14 días, que esté al menos 6 días atrás
  let ref: TrendPoint | null = null;
  for (const p of points) {
    const d = daysBetween(p.date, last.date);
    if (d <= 14 && d >= 6) { ref = p; break; }
  }
  if (!ref) return null;
  const days = daysBetween(ref.date, last.date);
  return ((last.avg - ref.avg) / days) * 7;
}
