// Manejo del "día lógico": lo que comes a la 1 AM cuenta para el día anterior.
import type { Meal } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function logicalDate(d: Date = new Date(), cutoffHour = 4): string {
  const x = new Date(d);
  if (x.getHours() < cutoffHour) x.setDate(x.getDate() - 1);
  return ymd(x);
}

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function addDays(s: string, n: number): string {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 86400000);
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function prettyDate(s: string, today?: string): string {
  if (today) {
    if (s === today) return 'Hoy';
    if (s === addDays(today, -1)) return 'Ayer';
  }
  const d = parseYmd(s);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}

export function shortDate(s: string): string {
  const d = parseYmd(s);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
}

export function hhmm(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Comida sugerida según la hora. */
export function mealForTime(d: Date = new Date()): Meal {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 4 && h < 11) return 'desayuno';
  if (h >= 11 && h < 15.5) return 'almuerzo';
  if (h >= 15.5 && h < 18.5) return 'snack';
  if (h >= 18.5 && h < 21) return 'once';
  return 'cena';
}

export function minutesToText(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  return r ? `${h} h ${r} min` : `${h} h`;
}
