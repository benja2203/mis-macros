import { useMemo, useState } from 'react';
import type { Food } from '../types';
import { matchFood } from '../lib/parser';
import { norm } from '../lib/normalize';
import { displayName } from '../lib/actions';
import { macrosFor } from '../lib/nutrition';
import Badge from './Badge';

interface Props {
  foods: Food[];
  onPick: (f: Food) => void;
  initial?: string;
  placeholder?: string;
  emptyList?: Food[]; // qué mostrar sin texto (ej: recientes)
  autoFocus?: boolean;
  limit?: number;
}

export function searchFoods(foods: Food[], q: string): Food[] {
  const nq = norm(q);
  if (!nq) return [];
  const byMatch = matchFood(q, foods, nq.includes('crud') ? 'crudo' : null).map((o) => o.food);
  const bySub = foods.filter((f) => norm(f.name + ' ' + (f.brand ?? '') + ' ' + f.aliases.join(' ')).includes(nq));
  const seen = new Set<string>();
  return [...byMatch, ...bySub].filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true)));
}

export default function FoodSearch({ foods, onPick, initial = '', placeholder = 'Buscar alimento…', emptyList, autoFocus, limit = 30 }: Props) {
  const [q, setQ] = useState(initial);
  const results = useMemo(() => (q.trim() ? searchFoods(foods, q) : emptyList ?? []), [q, foods, emptyList]);
  return (
    <div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} aria-label="Buscar alimento" />
      <ul className="list">
        {results.slice(0, limit).map((f) => <FoodRow key={f.id} food={f} onClick={() => onPick(f)} />)}
      </ul>
      {q.trim() && !results.length && <div className="empty">No encontré “{q}” en tu biblioteca.</div>}
    </div>
  );
}

export function FoodRow({ food, onClick }: { food: Food; onClick: () => void }) {
  const byBasis = food.defaultUnit === food.basis;
  const m = macrosFor(food, byBasis ? 100 : 1, food.defaultUnit);
  return (
    <li className="tap" onClick={onClick}>
      <div className="grow">
        <div className="name">{displayName(food)}</div>
        <div className="sub">
          {food.brand ? food.brand + ' · ' : ''}
          {byBasis ? `100 ${food.basis}` : `1 ${food.defaultUnit} (${food.units.find((u) => u.name === food.defaultUnit)?.grams ?? '?'} ${food.basis})`}{' '}
          <Badge c={food.confidence} />
        </div>
      </div>
      <div className="num small">
        <div><b>{Math.round(m.kcal)}</b> kcal</div>
        <div className="muted">{Math.round(m.p)} g P</div>
      </div>
    </li>
  );
}
