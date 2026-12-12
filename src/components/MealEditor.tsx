import { useState } from 'react';
import Sheet from './Sheet';
import FoodSearch from './FoodSearch';
import UnitSelect from './UnitSelect';
import MacroLine from './MacroLine';
import type { Food, Meal, SavedMeal, SavedMealItem } from '../types';
import { MEALS } from '../types';
import { macrosFor, sum } from '../lib/nutrition';
import { parseNum } from '../lib/normalize';
import { displayName } from '../lib/actions';
import { db } from '../db';
import { uid } from '../lib/id';
import { useApp } from '../hooks';

export default function MealEditor({ meal, foods, onClose }: { meal?: SavedMeal; foods: Food[]; onClose: () => void }) {
  const { toast } = useApp();
  const [name, setName] = useState(meal?.name ?? '');
  const [def, setDef] = useState<Meal | ''>(meal?.meal ?? '');
  const [items, setItems] = useState<(SavedMealItem & { qtyS: string })[]>(
    (meal?.items ?? []).map((i) => ({ ...i, qtyS: String(i.qty).replace('.', ',') }))
  );
  const [adding, setAdding] = useState(false);
  const byId = new Map(foods.map((f) => [f.id, f]));
  const total = sum(items.map((i) => (byId.get(i.foodId) ? macrosFor(byId.get(i.foodId)!, parseNum(i.qtyS) || 0, i.unit) : { kcal: 0, p: 0, c: 0, f: 0 })));

  const save = async () => {
    const clean = items
      .map((i) => ({ foodId: i.foodId, qty: parseNum(i.qtyS), unit: i.unit }))
      .filter((i) => Number.isFinite(i.qty) && i.qty > 0);
    if (!name.trim() || !clean.length) return;
    await db.meals.put({ id: meal?.id ?? uid(), name: name.trim(), meal: def || undefined, items: clean });
    toast('Comida guardada');
    onClose();
  };

  if (adding) {
    return (
      <Sheet title="Agregar alimento" onClose={() => setAdding(false)}>
        <FoodSearch foods={foods} autoFocus onPick={(f) => {
          setItems([...items, { foodId: f.id, qty: 1, unit: f.defaultUnit, qtyS: '1' }]);
          setAdding(false);
        }} />
      </Sheet>
    );
  }

  return (
    <Sheet title={meal ? 'Editar comida' : 'Nueva comida guardada'} onClose={onClose}>
      <div className="stack">
        <label className="field"><span>Nombre</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Desayuno de siempre" />
        </label>
        <label className="field"><span>Comida por defecto</span>
          <select value={def} onChange={(e) => setDef(e.target.value as Meal | '')}>
            <option value="">Según la hora</option>
            {MEALS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <ul className="list">
          {items.map((it, i) => {
            const f = byId.get(it.foodId);
            if (!f) return <li key={i} className="muted">Alimento eliminado</li>;
            return (
              <li key={i} style={{ flexWrap: 'wrap' }}>
                <div className="grow name" style={{ flexBasis: '100%' }}>{displayName(f)}</div>
                <input type="text" inputMode="decimal" style={{ width: 80 }} value={it.qtyS} aria-label="Cantidad"
                  onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, qtyS: e.target.value } : x)))} />
                <div className="grow"><UnitSelect food={f} value={it.unit} onChange={(u) => setItems(items.map((x, j) => (j === i ? { ...x, unit: u } : x)))} /></div>
                <button className="iconbtn" aria-label="Quitar" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
              </li>
            );
          })}
        </ul>
        <button className="btn block" onClick={() => setAdding(true)}>+ Agregar alimento</button>
        <div className="card tight"><MacroLine m={total} /></div>
        <button className="btn primary block" disabled={!name.trim() || !items.length} onClick={save}>Guardar</button>
        {meal && (
          <button className="btn danger block" onClick={async () => {
            if (!confirm(`¿Eliminar "${meal.name}"?`)) return;
            await db.meals.delete(meal.id);
            toast('Comida eliminada');
            onClose();
          }}>Eliminar comida</button>
        )}
      </div>
    </Sheet>
  );
}
