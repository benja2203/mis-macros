import type { Macros } from '../types';

export default function MacroLine({ m }: { m: Macros }) {
  return (
    <div className="macro-line">
      <span><b>{Math.round(m.kcal)}</b> kcal</span>
      <span><b>{Math.round(m.p)}</b> g prot</span>
      <span>{Math.round(m.c)} g carb</span>
      <span>{Math.round(m.f)} g grasa</span>
    </div>
  );
}
