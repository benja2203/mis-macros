import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useApp, useFoods, useNow, useSettings } from '../hooks';
import MealChips from '../components/MealChips';
import MacroLine from '../components/MacroLine';
import UnitSelect from '../components/UnitSelect';
import FoodSearch from '../components/FoodSearch';
import AddFoodSheet from '../components/AddFoodSheet';
import ScanFlow from '../components/ScanFlow';
import Sheet from '../components/Sheet';
import FoodForm from '../components/FoodForm';
import MealEditor from '../components/MealEditor';
import { parseText, resolveQty, type ParsedItem } from '../lib/parser';
import { macrosFor, sum } from '../lib/nutrition';
import { parseNum } from '../lib/normalize';
import { addAlias, addEntries, buildEntry, copyDay, deleteEntries, displayName, logSavedMeal, saveFood } from '../lib/actions';
import { addDays, mealForTime, prettyDate } from '../lib/day';
import type { Food, Meal, SavedMeal } from '../types';

interface Row {
  key: number;
  raw: string;
  name: string;
  food?: Food;
  options: Food[];
  qtyS: string;
  unit: string;
  warn?: string;
  learn: boolean; // guardar el texto como sinónimo
}

let keySeq = 1;

function toRow(p: ParsedItem): Row {
  return {
    key: keySeq++,
    raw: p.raw,
    name: p.name,
    food: p.status === 'unknown' ? undefined : p.food,
    options: p.options.map((o) => o.food),
    qtyS: String(Math.round(p.qtyFinal * 100) / 100).replace('.', ','),
    unit: p.unitFinal,
    warn: p.status === 'ambiguous' ? '¿Es este? Revisa la lista' : p.status === 'unit' ? `No conozco la medida “${p.unit}” para este alimento: elige una` : undefined,
    learn: p.status === 'unknown' || p.status === 'ambiguous'
  };
}

export default function Log() {
  const { today, viewDate, logMeal, toast, go } = useApp();
  const s = useSettings();
  const foods = useFoods();
  const now = useNow(60000);
  const [meal, setMeal] = useState<Meal>(logMeal ?? mealForTime(now));
  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [picking, setPicking] = useState<number | null>(null); // fila que busca alimento
  const [creating, setCreating] = useState<number | null>(null);
  const [adding, setAdding] = useState<Food | null>(null);
  const [scan, setScan] = useState(false);
  const [editMeal, setEditMeal] = useState<SavedMeal | 'new' | null>(null);
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? [];
  const recentEntries = useLiveQuery(() => db.entries.orderBy('time').reverse().limit(80).toArray(), []) ?? [];
  const byId = useMemo(() => new Map(foods.map((f) => [f.id, f])), [foods]);
  const recentFoods = useMemo(() => {
    const seen = new Set<string>();
    const out: Food[] = [];
    for (const e of recentEntries) {
      const f = byId.get(e.foodId);
      if (f && !seen.has(f.id)) { seen.add(f.id); out.push(f); }
      if (out.length >= 10) break;
    }
    return out;
  }, [recentEntries, byId]);

  const [hh, mm] = s.kitchenClose.split(':').map(Number);
  const nowH = now.getHours() + now.getMinutes() / 60;
  const lateNight = viewDate === today && (nowH >= hh + mm / 60 || nowH < s.dayCutoffHour);

  const analyze = () => {
    if (!text.trim()) return;
    setRows(parseText(text, foods).map(toRow));
  };

  const setRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null);

  const assignFood = (key: number, food: Food) => {
    const r = rows?.find((x) => x.key === key);
    if (!r) return;
    const p = parseText(r.raw, [food])[0];
    const q = resolveQty(food, p?.qty ?? null, p?.unit ?? null);
    setRow(key, { food, qtyS: String(q.qty).replace('.', ','), unit: q.unit, warn: undefined });
  };

  const rowMacros = (r: Row) => (r.food ? macrosFor(r.food, parseNum(r.qtyS) || 0, r.unit) : { kcal: 0, p: 0, c: 0, f: 0 });
  const ready = rows?.filter((r) => r.food && parseNum(r.qtyS) > 0) ?? [];
  const pending = rows?.filter((r) => !r.food).length ?? 0;
  const total = sum(ready.map(rowMacros));

  const commit = async () => {
    const t = Date.now();
    const es = ready.map((r, i) => buildEntry(r.food!, parseNum(r.qtyS), r.unit, meal, viewDate, t + i));
    await addEntries(es);
    // aprende sinónimos: "pan amasado" → el alimento que elegiste
    for (const r of ready) if (r.learn && r.name && r.food) await addAlias(r.food.id, r.name);
    toast(`Registrado: ${Math.round(total.kcal)} kcal, ${Math.round(total.p)} g prot`, () => deleteEntries(es.map((e) => e.id)));
    setRows(null);
    setText('');
    go('hoy');
  };

  const logMealNow = async (sm: SavedMeal) => {
    const es = await logSavedMeal(sm, logMeal ?? sm.meal ?? meal, viewDate);
    const m = sum(es);
    toast(`${sm.name}: ${Math.round(m.kcal)} kcal, ${Math.round(m.p)} g prot`, () => deleteEntries(es.map((e) => e.id)));
  };

  const copyYesterday = async () => {
    const from = addDays(viewDate, -1);
    const n = await db.entries.where('date').equals(from).filter((e) => e.meal === meal).count();
    if (!n) return toast(`Ayer no registraste ${meal}`);
    const copies = await copyDay(from, viewDate, meal);
    toast(`Copiado ${meal} de ayer (${copies.length})`, () => deleteEntries(copies.map((c) => c.id)));
  };

  return (
    <div className="screen">
      <h1>Registrar {viewDate !== today && <span className="muted small">· {prettyDate(viewDate, today)}</span>}</h1>
      <MealChips value={meal} onChange={setMeal} />

      {lateNight && (
        <div className="card warn small" style={{ marginTop: 10 }}>
          🔒 La cocina cerró a las {s.kitchenClose}. Si comiste, anótalo igual: lo que no se anota es lo que más engaña.
        </div>
      )}

      <div className="card" style={{ marginTop: 10 }}>
        <label className="field" style={{ marginBottom: 8 }}>
          <span>Escribe lo que comiste</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej: una marraqueta con dos rebanadas de queso y 2 huevos duros" />
        </label>
        <button className="btn primary block" onClick={analyze} disabled={!text.trim()}>Analizar</button>
      </div>

      {rows && (
        <div className="card">
          <h3>Revisa antes de registrar</h3>
          <ul className="list">
            {rows.map((r) => {
              const m = rowMacros(r);
              return (
                <li key={r.key} style={{ display: 'block' }}>
                  <div className="row spread">
                    <span className="small muted">“{r.raw}”</span>
                    <button className="btn sm ghost" aria-label="Quitar" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>✕</button>
                  </div>
                  {r.food ? (
                    <>
                      <select
                        value={r.food.id}
                        aria-label="Alimento"
                        onChange={(e) => {
                          if (e.target.value === '__buscar') return setPicking(r.key);
                          const f = byId.get(e.target.value);
                          if (f) { assignFood(r.key, f); setRow(r.key, { learn: true }); }
                        }}
                      >
                        {[r.food, ...r.options.filter((o) => o.id !== r.food!.id)].map((o) => <option key={o.id} value={o.id}>{displayName(o)}</option>)}
                        <option value="__buscar">Otro… (buscar)</option>
                      </select>
                      <div className="row" style={{ marginTop: 6 }}>
                        <input type="text" inputMode="decimal" style={{ width: 84 }} value={r.qtyS} onChange={(e) => setRow(r.key, { qtyS: e.target.value })} aria-label="Cantidad" />
                        <div className="grow"><UnitSelect food={r.food} value={r.unit} onChange={(u) => setRow(r.key, { unit: u, warn: undefined })} /></div>
                      </div>
                      {r.warn && <div className="small yellow" style={{ marginTop: 4 }}>{r.warn}</div>}
                      <div className="small muted" style={{ marginTop: 4 }}>{Math.round(m.kcal)} kcal · {Math.round(m.p)} g prot</div>
                    </>
                  ) : (
                    <div className="card warn tight" style={{ margin: '6px 0 0' }}>
                      <div>No conozco <b>“{r.name || r.raw}”</b>. ¿Qué es?</div>
                      <div className="btn-grid" style={{ marginTop: 8 }}>
                        <button className="btn sm" onClick={() => setPicking(r.key)}>Buscar en mi biblioteca</button>
                        <button className="btn sm blue" onClick={() => setCreating(r.key)}>Crear alimento</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="card tight"><MacroLine m={total} /></div>
          {pending > 0 && <p className="small yellow">Falta resolver {pending} alimento(s). Puedes registrar el resto igual.</p>}
          <button className="btn primary block" disabled={!ready.length} onClick={commit}>Registrar {ready.length} en {meal}</button>
        </div>
      )}

      <div className="btn-grid" style={{ marginBottom: 12 }}>
        <button className="btn blue" onClick={() => setScan(true)}>📷 Escanear</button>
        <button className="btn" onClick={copyYesterday}>⧉ {meal} de ayer</button>
      </div>

      <h2>Comidas guardadas</h2>
      <div className="stack">
        {meals.map((sm) => {
          const m = sum(sm.items.map((i) => (byId.get(i.foodId) ? macrosFor(byId.get(i.foodId)!, i.qty, i.unit) : { kcal: 0, p: 0, c: 0, f: 0 })));
          return (
            <div className="row" key={sm.id}>
              <button className="btn block grow" style={{ justifyContent: 'space-between' }} onClick={() => logMealNow(sm)}>
                <span style={{ textAlign: 'left' }}>{sm.name}</span>
                <span className="small muted">{Math.round(m.kcal)} kcal · {Math.round(m.p)} g P</span>
              </button>
              <button className="iconbtn" aria-label={`Editar ${sm.name}`} onClick={() => setEditMeal(sm)}>✎</button>
            </div>
          );
        })}
        <button className="btn ghost block" onClick={() => setEditMeal('new')}>+ Nueva comida guardada</button>
      </div>

      <h2>Buscar o recientes</h2>
      <div className="card tight">
        <FoodSearch foods={foods} onPick={setAdding} emptyList={recentFoods} limit={12} />
      </div>

      {adding && <AddFoodSheet food={adding} meal={meal} date={viewDate} onClose={() => setAdding(null)} />}
      {scan && (
        <ScanFlow
          onClose={() => setScan(false)}
          onFood={(f) => { setScan(false); setAdding(f); }}
        />
      )}
      {picking !== null && (
        <Sheet title="¿Qué alimento es?" onClose={() => setPicking(null)}>
          <FoodSearch foods={foods} autoFocus initial={rows?.find((r) => r.key === picking)?.name ?? ''}
            onPick={(f) => { assignFood(picking, f); setRow(picking, { learn: true }); setPicking(null); }} />
        </Sheet>
      )}
      {creating !== null && (
        <Sheet title="Nuevo alimento" onClose={() => setCreating(null)}>
          <FoodForm
            initial={{ name: capitalize(rows?.find((r) => r.key === creating)?.name ?? ''), confidence: 'estimado' }}
            onCancel={() => setCreating(null)}
            onSave={async (f) => { await saveFood(f); assignFood(creating, f); setRow(creating, { learn: false }); setCreating(null); toast('Alimento creado'); }}
          />
        </Sheet>
      )}
      {editMeal && <MealEditor meal={editMeal === 'new' ? undefined : editMeal} foods={foods} onClose={() => setEditMeal(null)} />}
    </div>
  );
}

function capitalize(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
