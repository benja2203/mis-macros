import { MEALS, type Meal } from '../types';

export default function MealChips({ value, onChange }: { value: Meal; onChange: (m: Meal) => void }) {
  return (
    <div className="chips" role="radiogroup" aria-label="Comida">
      {MEALS.map((m) => (
        <button key={m.id} className={'chip' + (value === m.id ? ' on' : '')} onClick={() => onChange(m.id)} role="radio" aria-checked={value === m.id}>
          {m.label}
        </button>
      ))}
    </div>
  );
}
