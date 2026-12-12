import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useApp, useFoods } from '../hooks';
import { FoodRow, searchFoods } from '../components/FoodSearch';
import FoodForm from '../components/FoodForm';
import Sheet from '../components/Sheet';
import ScanFlow from '../components/ScanFlow';
import MealEditor from '../components/MealEditor';
import { saveFood } from '../lib/actions';
import { macrosFor, sum } from '../lib/nutrition';
import type { Confidence, Food, SavedMeal } from '../types';
import { CONFIDENCE_LABEL } from '../types';

export default function Library() {
  const { toast } = useApp();
  const foods = useFoods();
  const meals = useLiveQuery(() => db.meals.toArray(), []) ?? [];
  const [tab, setTab] = useState<'alimentos' | 'comidas'>('alimentos');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Confidence | 'todos'>('todos');
  const [editing, setEditing] = useState<Food | 'new' | null>(null);
  const [scan, setScan] = useState(false);
  const [editMeal, setEditMeal] = useState<SavedMeal | 'new' | null>(null);

  const list = useMemo(() => {
    const base = q.trim() ? searchFoods(foods, q) : [...foods].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return filter === 'todos' ? base : base.filter((f) => f.confidence === filter);
  }, [foods, q, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const f of foods) c[f.confidence] = (c[f.confidence] ?? 0) + 1;
    return c;
  }, [foods]);

  const byId = new Map(foods.map((f) => [f.id, f]));

  return (
    <div className="screen">
      <h1>Biblioteca</h1>
      <div className="chips" style={{ marginBottom: 10 }}>
        <button className={'chip' + (tab === 'alimentos' ? ' on' : '')} onClick={() => setTab('alimentos')}>Alimentos ({foods.length})</button>
        <button className={'chip' + (tab === 'comidas' ? ' on' : '')} onClick={() => setTab('comidas')}>Comidas guardadas ({meals.length})</button>
      </div>

      {tab === 'alimentos' && (
        <>
          <div className="btn-grid" style={{ marginBottom: 10 }}>
            <button className="btn primary" onClick={() => setEditing('new')}>+ Nuevo alimento</button>
            <button className="btn blue" onClick={() => setScan(true)}>📷 Escanear</button>
          </div>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" aria-label="Buscar en biblioteca" />
          <div className="chips" style={{ margin: '10px 0' }}>
            <button className={'chip' + (filter === 'todos' ? ' on' : '')} onClick={() => setFilter('todos')}>Todos</button>
            {(Object.keys(CONFIDENCE_LABEL) as Confidence[]).map((c) => (
              <button key={c} className={'chip' + (filter === c ? ' on' : '')} onClick={() => setFilter(c)}>
                {CONFIDENCE_LABEL[c]} ({counts[c] ?? 0})
              </button>
            ))}
          </div>
          {(counts.estimado ?? 0) > 0 && filter === 'todos' && !q && (
            <p className="small muted">
              Los <span className="yellow">estimados</span> vienen de tablas de referencia. Cuando tengas el producto a mano, ábrelo, corrige con la etiqueta y cambia la confiabilidad a “Etiqueta”.
            </p>
          )}
          <div className="card tight">
            <ul className="list">{list.map((f) => <FoodRow key={f.id} food={f} onClick={() => setEditing(f)} />)}</ul>
            {!list.length && <div className="empty">Nada por aquí.</div>}
          </div>
        </>
      )}

      {tab === 'comidas' && (
        <>
          <button className="btn primary block" style={{ marginBottom: 10 }} onClick={() => setEditMeal('new')}>+ Nueva comida guardada</button>
          <p className="small muted">También puedes guardar una comida desde “Hoy” con el botón ☆ Guardar.</p>
          <div className="card tight">
            <ul className="list">
              {meals.map((m) => {
                const t = sum(m.items.map((i) => (byId.get(i.foodId) ? macrosFor(byId.get(i.foodId)!, i.qty, i.unit) : { kcal: 0, p: 0, c: 0, f: 0 })));
                return (
                  <li key={m.id} className="tap" onClick={() => setEditMeal(m)}>
                    <div className="grow">
                      <div className="name">{m.name}</div>
                      <div className="sub">{m.items.map((i) => byId.get(i.foodId)?.name ?? '?').join(', ')}</div>
                    </div>
                    <div className="num small"><div><b>{Math.round(t.kcal)}</b> kcal</div><div className="muted">{Math.round(t.p)} g P</div></div>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      {editing && (
        <Sheet title={editing === 'new' ? 'Nuevo alimento' : 'Editar alimento'} onClose={() => setEditing(null)}>
          <FoodForm
            initial={editing === 'new' ? { confidence: 'etiqueta' } : editing}
            onCancel={() => setEditing(null)}
            onSave={async (f) => { await saveFood(f); toast('Guardado'); setEditing(null); }}
            onDelete={editing === 'new' ? undefined : async () => {
              if (!confirm(`¿Eliminar "${editing.name}"? Los registros pasados se mantienen.`)) return;
              const backup = editing;
              await db.foods.delete(editing.id);
              setEditing(null);
              toast('Eliminado', () => db.foods.put(backup));
            }}
          />
        </Sheet>
      )}
      {scan && <ScanFlow onClose={() => setScan(false)} onFood={(f, isNew) => { setScan(false); if (!isNew) setEditing(f); }} />}
      {editMeal && <MealEditor meal={editMeal === 'new' ? undefined : editMeal} foods={foods} onClose={() => setEditMeal(null)} />}
    </div>
  );
}
