import { useRef } from 'react';
import { db, saveSettings } from '../db';
import { useApp, useCurrentWeight, useSettings } from '../hooks';
import { ACTIVITY_OPTIONS, computeTarget } from '../lib/targets';
import { download, exportData, importData } from '../lib/backup';
import { parseNum, round } from '../lib/normalize';
import { seedFoods } from '../data/seed';
import { ymd } from '../lib/day';
import type { Settings } from '../types';

const fmt = (n: number, d = 0) => String(round(n, d)).replace('.', ',');

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="text" inputMode="decimal" defaultValue={String(value).replace('.', ',')} key={value}
        onBlur={(e) => { const n = parseNum(e.target.value); if (Number.isFinite(n) && n > 0) onChange(n); else e.target.value = String(value); }}
      />
    </label>
  );
}

export default function SettingsScreen() {
  const { toast } = useApp();
  const s = useSettings();
  const kg = useCurrentWeight();
  const t = computeTarget(s, kg);
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Settings>) => saveSettings(p);

  const doExport = async () => {
    download(`mis-macros-${ymd(new Date())}.json`, await exportData());
    toast('Respaldo descargado');
  };
  const doImport = async (f: File) => {
    if (!confirm('Esto reemplaza TODOS tus datos actuales por los del respaldo. ¿Seguir?')) return;
    try {
      await importData(await f.text());
      toast('Respaldo restaurado');
    } catch (e) {
      alert('No se pudo importar: ' + (e instanceof Error ? e.message : e));
    }
  };
  const restoreSeed = async () => {
    const existing = new Set((await db.foods.toCollection().primaryKeys()) as string[]);
    const missing = seedFoods().filter((f) => !existing.has(f.id));
    await db.foods.bulkPut(missing);
    toast(missing.length ? `Restaurados ${missing.length} alimentos` : 'No faltaba ninguno');
  };

  return (
    <div className="screen">
      <h1>Ajustes</h1>

      <div className="card">
        <h3>Tu meta</h3>
        <div className="grid2" style={{ marginTop: 10 }}>
          <div><div className="small muted">Gasto estimado</div><div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{fmt(t.tdee)} kcal</div></div>
          <div><div className="small muted">Meta diaria</div><div style={{ fontSize: '1.4rem', fontWeight: 800 }} className="green">{t.target} kcal</div></div>
        </div>
        <p className="small muted">
          Basal (Mifflin-St Jeor) {fmt(t.bmr)} kcal × actividad {s.activity} = {fmt(t.tdee)} kcal. Déficit {fmt(t.deficit)} kcal/día ≈ −{fmt(t.weeklyLossKg, 2)} kg/semana ({fmt(t.ratePct, 2)}% de {fmt(kg, 1)} kg).
          {s.kcalOverride ? ' Estás usando una meta fijada a mano.' : ''}
        </p>
        {t.belowBmr && <p className="small yellow">⚠ La meta queda bajo tu metabolismo basal. No es recomendable mantenerla por mucho tiempo.</p>}

        <label className="field">
          <span>Ritmo de bajada: {fmt(s.ratePct, 2)}% del peso por semana (tope 1%)</span>
          <input type="range" min={0.25} max={1} step={0.05} value={s.ratePct} onChange={(e) => set({ ratePct: Number(e.target.value) })} style={{ width: '100%' }} />
        </label>
        <p className="small muted" style={{ marginTop: -4 }}>0,5–0,75%: buen equilibrio para no perder músculo. 1%: más rápido, más hambre y más riesgo para la fuerza.</p>
        <label className="field">
          <span>Actividad</span>
          <select value={s.activity} onChange={(e) => set({ activity: Number(e.target.value) })}>
            {ACTIVITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label} (×{o.value})</option>)}
          </select>
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={!!s.kcalOverride} onChange={(e) => set({ kcalOverride: e.target.checked ? t.suggested : undefined })} />
          Fijar la meta de kcal a mano
        </label>
        {!!s.kcalOverride && <NumField label="Meta kcal manual" value={s.kcalOverride} onChange={(n) => set({ kcalOverride: Math.round(n) })} />}
        <div className="grid2">
          <NumField label="Proteína mínima (g)" value={s.proteinMin} onChange={(n) => set({ proteinMin: Math.round(n) })} />
          <NumField label="Proteína ideal (g)" value={s.proteinIdeal} onChange={(n) => set({ proteinIdeal: Math.round(n) })} />
        </div>
      </div>

      <div className="card">
        <h3>Perfil</h3>
        <div className="grid2" style={{ marginTop: 10 }}>
          <NumField label="Edad" value={s.age} onChange={(n) => set({ age: Math.round(n) })} />
          <NumField label="Estatura (cm)" value={s.heightCm} onChange={(n) => set({ heightCm: n })} />
          <NumField label="Peso inicial (kg)" value={s.weightKg} onChange={(n) => set({ weightKg: n })} />
          <label className="field">
            <span>Sexo</span>
            <select value={s.sex} onChange={(e) => set({ sex: e.target.value as 'm' | 'f' })}>
              <option value="m">Hombre</option>
              <option value="f">Mujer</option>
            </select>
          </label>
        </div>
        <p className="small muted">Para el cálculo se usa la tendencia de tu peso si tienes registros ({fmt(kg, 1)} kg ahora).</p>
      </div>

      <div className="card">
        <h3>Horario</h3>
        <div className="grid2" style={{ marginTop: 10 }}>
          <label className="field">
            <span>Cocina cierra a las</span>
            <input type="time" value={s.kitchenClose} onChange={(e) => e.target.value && set({ kitchenClose: e.target.value })} />
          </label>
          <NumField label="Meta de ayuno (horas)" value={s.fastHours} onChange={(n) => set({ fastHours: n })} />
          <NumField label="El día cambia a las (hora)" value={s.dayCutoffHour} onChange={(n) => set({ dayCutoffHour: Math.min(Math.round(n), 11) })} />
        </div>
        <p className="small muted">Lo que comas antes de esa hora de la madrugada cuenta para el día anterior.</p>
      </div>

      <div className="card">
        <h3>Respaldo</h3>
        <p className="small muted">Tus datos viven solo en este celular. Descarga un respaldo cada cierto tiempo (y guárdalo en Drive, por ejemplo).</p>
        <div className="btn-grid">
          <button className="btn" onClick={doExport}>⬇ Exportar</button>
          <button className="btn" onClick={() => file.current?.click()}>⬆ Importar</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ''; }} />
        <button className="btn ghost block" style={{ marginTop: 10 }} onClick={restoreSeed}>Restaurar alimentos iniciales borrados</button>
      </div>

      <p className="small muted center">
        Mis Macros · datos de productos: Open Food Facts (ODbL). Valores “estimados”: USDA FoodData Central y tablas chilenas de referencia.
      </p>
    </div>
  );
}
