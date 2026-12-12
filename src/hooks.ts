import { createContext, useContext, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { DEFAULT_SETTINGS } from './lib/targets';
import type { Food, Meal, Settings } from './types';
import { movingAverage } from './lib/trend';

export type Tab = 'hoy' | 'registrar' | 'biblioteca' | 'peso' | 'ajustes';

export interface AppCtx {
  today: string; // día lógico actual
  viewDate: string; // día que se está viendo/registrando
  setViewDate: (d: string) => void;
  go: (tab: Tab, opts?: { meal?: Meal }) => void;
  logMeal: Meal | null;
  toast: (msg: string, undo?: () => void) => void;
}

export const Ctx = createContext<AppCtx>(null as unknown as AppCtx);
export const useApp = () => useContext(Ctx);

export function useSettings(): Settings {
  const row = useLiveQuery(() => db.kv.get('settings'), []);
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export function useFoods(): Food[] {
  return useLiveQuery(() => db.foods.toArray(), []) ?? [];
}

/** Peso de referencia: promedio móvil más reciente, o el del perfil. */
export function useCurrentWeight(): number {
  const s = useSettings();
  const logs = useLiveQuery(() => db.weights.toArray(), []) ?? [];
  if (!logs.length) return s.weightKg;
  const t = movingAverage(logs);
  return t[t.length - 1].avg;
}

/** Re-renderiza cada `ms` (para relojes y contadores). */
export function useNow(ms = 30000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    const vis = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [ms]);
  return now;
}
