import { useState } from 'react';
import Sheet from './Sheet';
import Badge from './Badge';
import MealChips from './MealChips';
import MacroLine from './MacroLine';
import UnitSelect from './UnitSelect';
import type { Entry, Food, Meal } from '../types';
import { findUnit, macrosFor } from '../lib/nutrition';
import { addEntries, buildEntry, deleteEntries, displayName, updateEntry } from '../lib/actions';
import { parseNum } from '../lib/normalize';
import { useApp } from '../hooks';

interface Props {
  food: Food;
  meal: Meal;
  date: string;
  entry?: Entry; // si viene, se edita
  onClose: () => void;
  onDone?: () => void;
}

export default function AddFoodSheet({ food, meal: meal0, date, entry, onClose, onDone }: Props) {
  const { toast } = useApp();
  const [qtyS, setQtyS] = useState(String(entry?.qty ?? 1).replace('.', ','));
  const [unit, setUnit] = useState(entry && findUnit(food, entry.unit) ? entry.unit : food.defaultUnit);
  const [meal, setMeal] = useState<Meal>(entry?.meal ?? meal0);
  const qty = parseNum(qtyS);
  const isGrams = findUnit(food, unit)?.grams === 1;
  const step = isGrams ? 10 : 1;
  const m = macrosFor(food, Number.isFinite(qty) ? qty : 0, unit);

  const changeUnit = (u: string) => {
    const nowG = findUnit(food, u)?.grams === 1;
    if (nowG && !isGrams) {
      const g = (findUnit(food, unit)?.grams ?? 100) * (Number.isFinite(qty) ? qty : 1);
      setQtyS(String(Math.round(g)));
    } else if (!nowG && isGrams) setQtyS('1');
    setUnit(u);
  };
  const bump = (d: number) => {
    const base = Number.isFinite(qty) ? qty : 0;
    const n = Math.max(0, Math.round((base + d) * 100) / 100);
    setQtyS(String(n).replace('.', ','));
  };

  const save = async () => {
    if (!Number.isFinite(qty) || qty <= 0) return;
    if (entry) {
      await updateEntry(entry, qty, unit, meal);
      toast('Actualizado');
    } else {
      const e = buildEntry(food, qty, unit, meal, date);
      await addEntries([e]);
      toast(`Agregado: ${displayName(food)}`, () => deleteEntries([e.id]));
    }
    onDone?.();
    onClose();
  };

  const remove = async () => {
    if (!entry) return;
    await deleteEntries([entry.id]);
    toast('Eliminado', () => addEntries([entry]));
    onClose();
  };

  return (
    <Sheet title={displayName(food)} onClose={onClose}>
      <div className="stack">
        <div className="row wrap small muted">
          {food.brand && <span>{food.brand}</span>}
          <Badge c={food.confidence} />
          <span>{Math.round(food.per100.kcal)} kcal · {food.per100.p} g prot / 100 {food.basis}</span>
        </div>
        <div className="stepper">
          <button className="btn" onClick={() => bump(-step)} aria-label="Menos">−</button>
          <input type="text" inputMode="decimal" value={qtyS} onChange={(e) => setQtyS(e.target.value)} aria-label="Cantidad" />
          <button className="btn" onClick={() => bump(step)} aria-label="Más">+</button>
        </div>
        {!isGrams && (
          <div className="chips">
            {[0.5, 1, 1.5, 2, 3].map((n) => (
              <button key={n} className={'chip' + (qty === n ? ' on' : '')} onClick={() => setQtyS(String(n).replace('.', ','))}>
                {String(n).replace('.', ',')}
              </button>
            ))}
          </div>
        )}
        <UnitSelect food={food} value={unit} onChange={changeUnit} />
        <MealChips value={meal} onChange={setMeal} />
        <div className="card tight">
          <MacroLine m={m} />
        </div>
        <button className="btn primary block" onClick={save} disabled={!Number.isFinite(qty) || qty <= 0}>
          {entry ? 'Guardar cambios' : 'Agregar'}
        </button>
        {entry && <button className="btn danger block" onClick={remove}>Eliminar registro</button>}
      </div>
    </Sheet>
  );
}
