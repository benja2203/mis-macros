import { useState } from 'react';
import type { Confidence, Food, FoodState, Unit } from '../types';
import { CONFIDENCE_LABEL } from '../types';
import { kcalCheck } from '../lib/nutrition';
import { parseNum, round } from '../lib/normalize';
import { uid } from '../lib/id';

interface Props {
  initial?: Partial<Food>;
  note?: string; // mensaje arriba (ej: "Datos de Open Food Facts, revísalos")
  onSave: (f: Food) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

const s = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? '' : String(round(n, 2)).replace('.', ','));

export default function FoodForm({ initial = {}, note, onSave, onCancel, onDelete }: Props) {
  const [name, setName] = useState(initial.name ?? '');
  const [brand, setBrand] = useState(initial.brand ?? '');
  const [aliases, setAliases] = useState((initial.aliases ?? []).join(', '));
  const [barcode, setBarcode] = useState(initial.barcode ?? '');
  const [basis, setBasis] = useState<'g' | 'ml'>(initial.basis ?? 'g');
  const [state, setState] = useState<FoodState>(initial.state ?? 'na');
  const [confidence, setConfidence] = useState<Confidence>(initial.confidence ?? 'etiqueta');
  const [source, setSource] = useState(initial.source ?? '');
  const [mode, setMode] = useState<'100' | 'porcion'>('100');
  const servingInit = initial.units?.find((u) => u.name === 'porción')?.grams;
  const [servingG, setServingG] = useState(s(servingInit));
  const p = initial.per100;
  const [kcal, setKcal] = useState(s(p?.kcal));
  const [prot, setProt] = useState(s(p?.p));
  const [carb, setCarb] = useState(s(p?.c));
  const [fat, setFat] = useState(s(p?.f));
  const [units, setUnits] = useState<{ name: string; grams: string }[]>(
    (initial.units ?? []).filter((u) => u.name !== 'porción').map((u) => ({ name: u.name, grams: s(u.grams) }))
  );
  const [defUnit, setDefUnit] = useState(initial.defaultUnit ?? (servingInit ? 'porción' : ''));
  const [economico, setEconomico] = useState(initial.tags?.includes('economico') ?? false);
  const [rapido, setRapido] = useState(initial.tags?.includes('rapido') ?? false);
  const [noSuggest, setNoSuggest] = useState(initial.noSuggest ?? false);

  const vals = { kcal: parseNum(kcal), p: parseNum(prot), c: parseNum(carb), f: parseNum(fat) };
  const sg = parseNum(servingG);
  const factor = mode === '100' ? 1 : 100 / sg;
  const per100 = {
    kcal: (vals.kcal || 0) * factor,
    p: (vals.p || 0) * factor,
    c: (vals.c || 0) * factor,
    f: (vals.f || 0) * factor
  };
  const check = kcalCheck(per100);
  const valid = name.trim() && Number.isFinite(vals.kcal) && Number.isFinite(vals.p) && (mode === '100' || (Number.isFinite(sg) && sg > 0));

  const switchMode = (m: '100' | 'porcion') => {
    if (m === mode) return;
    if (!Number.isFinite(sg) || sg <= 0) {
      setMode(m);
      return;
    }
    // convierte los valores al cambiar de columna
    const k = m === 'porcion' ? sg / 100 : 100 / sg;
    const conv = (x: string) => s(Number.isFinite(parseNum(x)) ? parseNum(x) * k : NaN);
    setKcal(conv(kcal));
    setProt(conv(prot));
    setCarb(conv(carb));
    setFat(conv(fat));
    setMode(m);
  };

  const save = () => {
    if (!valid) return;
    const cleanUnits: Unit[] = units
      .map((u) => ({ name: u.name.trim().toLowerCase(), grams: parseNum(u.grams) }))
      .filter((u) => u.name && u.name !== 'porción' && Number.isFinite(u.grams) && u.grams > 0);
    if (Number.isFinite(sg) && sg > 0) cleanUnits.unshift({ name: 'porción', grams: sg });
    const names = cleanUnits.map((u) => u.name);
    const def = names.includes(defUnit) || defUnit === basis ? defUnit : names[0] ?? basis;
    const tags = [economico && 'economico', rapido && 'rapido'].filter(Boolean) as string[];
    const now = Date.now();
    onSave({
      id: initial.id ?? uid(),
      name: name.trim(),
      brand: brand.trim() || undefined,
      aliases: aliases.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean),
      barcode: barcode.trim() || undefined,
      basis,
      per100: { kcal: round(per100.kcal, 1), p: round(per100.p, 2), c: round(per100.c, 2), f: round(per100.f, 2) },
      units: cleanUnits,
      defaultUnit: def,
      state,
      confidence,
      source: source.trim() || undefined,
      tags,
      noSuggest,
      createdAt: initial.createdAt ?? now,
      updatedAt: now
    });
  };

  const col = mode === '100' ? `por 100 ${basis}` : `por porción (${servingG || '?'} ${basis})`;

  return (
    <div className="stack">
      {note && <div className="card warn small">{note}</div>}
      <label className="field">
        <span>Nombre</span>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Yogur protein frutilla" />
      </label>
      <div className="grid2">
        <label className="field">
          <span>Marca</span>
          <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} />
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={state} onChange={(e) => setState(e.target.value as FoodState)}>
            <option value="na">No aplica</option>
            <option value="cocido">Cocido</option>
            <option value="crudo">Crudo</option>
          </select>
        </label>
      </div>

      <div className="card tight">
        <div className="row spread">
          <b>Valores de la etiqueta</b>
          <select value={basis} onChange={(e) => setBasis(e.target.value as 'g' | 'ml')} style={{ width: 90 }} aria-label="Base">
            <option value="g">g</option>
            <option value="ml">ml</option>
          </select>
        </div>
        <div className="chips" style={{ margin: '8px 0' }}>
          <button className={'chip' + (mode === '100' ? ' on' : '')} onClick={() => switchMode('100')}>Por 100 {basis}</button>
          <button className={'chip' + (mode === 'porcion' ? ' on' : '')} onClick={() => switchMode('porcion')}>Por porción</button>
        </div>
        <label className="field">
          <span>Tamaño de la porción ({basis}) — “1 porción” en la etiqueta</span>
          <input type="text" inputMode="decimal" value={servingG} onChange={(e) => setServingG(e.target.value)} placeholder="Ej: 30" />
        </label>
        <div className="small muted" style={{ marginBottom: 4 }}>Valores {col}</div>
        <div className="grid4">
          <label className="field"><span>Kcal</span><input type="text" inputMode="decimal" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
          <label className="field"><span>Prot g</span><input type="text" inputMode="decimal" value={prot} onChange={(e) => setProt(e.target.value)} /></label>
          <label className="field"><span>Carb g</span><input type="text" inputMode="decimal" value={carb} onChange={(e) => setCarb(e.target.value)} /></label>
          <label className="field"><span>Grasa g</span><input type="text" inputMode="decimal" value={fat} onChange={(e) => setFat(e.target.value)} /></label>
        </div>
        {valid && !check.ok && (
          <div className="small yellow">
            ⚠ Las kcal no calzan con los macros (4·P + 4·C + 9·G ≈ {check.expected} kcal por 100). Revisa que no haya un error de tipeo.
          </div>
        )}
        {valid && mode === 'porcion' && (
          <div className="small muted">= {round(per100.kcal)} kcal · {round(per100.p, 1)} g prot por 100 {basis}</div>
        )}
      </div>

      <div className="card tight">
        <b>Medidas caseras</b>
        <p className="small muted">Ej: unidad = 50 g, rebanada = 18 g, taza = 160 g. Así puedes registrar sin pesa.</p>
        {units.map((u, i) => (
          <div className="row" key={i} style={{ marginBottom: 8 }}>
            <input type="text" className="grow" value={u.name} placeholder="unidad" aria-label="Nombre de medida"
              onChange={(e) => setUnits(units.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input type="text" inputMode="decimal" style={{ width: 90 }} value={u.grams} placeholder={basis} aria-label="Gramos"
              onChange={(e) => setUnits(units.map((x, j) => (j === i ? { ...x, grams: e.target.value } : x)))} />
            <button className="iconbtn" onClick={() => setUnits(units.filter((_, j) => j !== i))} aria-label="Quitar">✕</button>
          </div>
        ))}
        <button className="btn sm" onClick={() => setUnits([...units, { name: '', grams: '' }])}>+ Agregar medida</button>
        <label className="field" style={{ marginTop: 10 }}>
          <span>Medida por defecto</span>
          <select value={defUnit} onChange={(e) => setDefUnit(e.target.value)}>
            <option value="">(automática)</option>
            {Number.isFinite(sg) && sg > 0 && <option value="porción">porción ({servingG} {basis})</option>}
            {units.filter((u) => u.name.trim()).map((u) => <option key={u.name} value={u.name.trim().toLowerCase()}>{u.name}</option>)}
            <option value={basis}>{basis}</option>
          </select>
        </label>
      </div>

      <label className="field">
        <span>Sinónimos (separados por coma) — para el registro por texto</span>
        <input type="text" value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="ej: yogur, yogurt protein" />
      </label>
      <div className="grid2">
        <label className="field">
          <span>Confiabilidad</span>
          <select value={confidence} onChange={(e) => setConfidence(e.target.value as Confidence)}>
            {(Object.keys(CONFIDENCE_LABEL) as Confidence[]).map((c) => <option key={c} value={c}>{CONFIDENCE_LABEL[c]}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Código de barras</span>
          <input type="text" inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
        </label>
      </div>
      <label className="field">
        <span>Fuente / nota</span>
        <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Ej: etiqueta, USDA…" />
      </label>
      <label className="checkbox"><input type="checkbox" checked={economico} onChange={(e) => setEconomico(e.target.checked)} /> Económico</label>
      <label className="checkbox"><input type="checkbox" checked={rapido} onChange={(e) => setRapido(e.target.checked)} /> Rápido de preparar</label>
      <label className="checkbox"><input type="checkbox" checked={noSuggest} onChange={(e) => setNoSuggest(e.target.checked)} /> No sugerirlo para cerrar el día</label>

      <button className="btn primary block" onClick={save} disabled={!valid}>Guardar alimento</button>
      <div className="btn-grid">
        <button className="btn" onClick={onCancel}>Cancelar</button>
        {onDelete ? <button className="btn danger" onClick={onDelete}>Eliminar</button> : <span />}
      </div>
    </div>
  );
}
