import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Ctx, type Tab, useNow, useSettings } from './hooks';
import { logicalDate } from './lib/day';
import type { Meal } from './types';
import Today from './screens/Today';
import Log from './screens/Log';
import Library from './screens/Library';
import SettingsScreen from './screens/Settings';

// La pantalla de peso trae la librería de gráficos: se carga solo al abrirla
const Weight = lazy(() => import('./screens/Weight'));

const TABS: { id: Tab; ic: string; label: string }[] = [
  { id: 'hoy', ic: '◎', label: 'Hoy' },
  { id: 'biblioteca', ic: '☰', label: 'Alimentos' },
  { id: 'registrar', ic: '+', label: 'Registrar' },
  { id: 'peso', ic: '⚖', label: 'Peso' },
  { id: 'ajustes', ic: '⚙', label: 'Ajustes' }
];

function readHash(): Tab {
  const h = location.hash.replace('#/', '') as Tab;
  return TABS.some((t) => t.id === h) ? h : 'hoy';
}

export default function App() {
  const settings = useSettings();
  const now = useNow(60000);
  const today = logicalDate(now, settings.dayCutoffHour);
  const [tab, setTab] = useState<Tab>(readHash);
  const [viewDate, setViewDate] = useState(today);
  const [logMeal, setLogMeal] = useState<Meal | null>(null);
  const [toastState, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const timer = useRef<number>(0);
  const lastToday = useRef(today);

  // Cuando cambia el día (pasadas las 4 AM), vuelve a "hoy"
  useEffect(() => {
    if (lastToday.current !== today) {
      if (viewDate === lastToday.current) setViewDate(today);
      lastToday.current = today;
    }
  }, [today, viewDate]);

  useEffect(() => {
    const onHash = () => setTab(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((t: Tab, opts?: { meal?: Meal }) => {
    setLogMeal(opts?.meal ?? null);
    if (location.hash !== '#/' + t) location.hash = '/' + t;
    setTab(t);
    window.scrollTo(0, 0);
  }, []);

  const toast = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), undo ? 5000 : 2500);
  }, []);

  return (
    <Ctx.Provider value={{ today, viewDate, setViewDate, go, logMeal, toast }}>
      <div className="app">
        {tab === 'hoy' && <Today />}
        {tab === 'registrar' && <Log />}
        {tab === 'biblioteca' && <Library />}
        {tab === 'peso' && (
          <Suspense fallback={<div className="empty">Cargando…</div>}>
            <Weight />
          </Suspense>
        )}
        {tab === 'ajustes' && <SettingsScreen />}
      </div>
      {toastState && (
        <div className="toast" role="status">
          <span>{toastState.msg}</span>
          {toastState.undo && (
            <button
              onClick={() => {
                toastState.undo?.();
                setToast(null);
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
      <nav className="nav">
        <div className="nav-inner">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={(tab === t.id ? 'on ' : '') + (t.id === 'registrar' ? 'plus' : '')}
              onClick={() => go(t.id)}
              aria-label={t.label}
            >
              <span className="ic">{t.ic}</span>
              {t.id !== 'registrar' && <span>{t.label}</span>}
            </button>
          ))}
        </div>
      </nav>
    </Ctx.Provider>
  );
}
