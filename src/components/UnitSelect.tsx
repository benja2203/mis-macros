import type { Food } from '../types';
import { allUnits } from '../lib/nutrition';

export default function UnitSelect({ food, value, onChange }: { food: Food; value: string; onChange: (u: string) => void }) {
  const units = allUnits(food);
  const known = units.some((u) => u.name === value);
  return (
    <select value={known ? value : food.defaultUnit} onChange={(e) => onChange(e.target.value)} aria-label="Unidad">
      {units.map((u) => (
        <option key={u.name} value={u.name}>
          {u.grams === 1 ? (u.name === 'ml' ? 'mililitros (ml)' : 'gramos (g)') : `${u.name} (${u.grams} ${food.basis})`}
        </option>
      ))}
    </select>
  );
}
