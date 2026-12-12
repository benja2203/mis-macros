import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useApp, useCurrentWeight, useFoods, useNow, useSettings } from '../hooks';
import Ring from '../components/Ring';
import AddFoodSheet from '../components/AddFoodSheet';
import { computeTarget } from '../lib/targets';
import { qtyText, sum } from '../lib/nutrition';
import { addDays, hhmm, mealForTime, minutesToText, parseYmd, prettyDate } from '../lib/day';
import { suggest } from '../lib/suggest';
import { addEntries, buildEntry, copyDay, deleteEntries, saveMealFromEntries } from '../lib/actions';
import { MEALS, type Entry, type Settings } from '../types';

const C = { green: '#34d399', yellow: '#fbbf24', red: '#f87171', blue: '#60a5fa' };

export default function Today() {
  const { today, viewDate, setViewDate, go, toast } = useApp();
  const s = useSettings();
  const kg = useCurrentWeight();
  const foods = useFoods();
  const now = useNow(30000);
  const target = computeTarget(s, kg).target;
  const entries = useLiveQuery(() => db.entries.where('date').equals(viewDate).sortBy('time'), [viewDate]) ?? [];
  const recent = useLiveQuery(() => db.entries.where('time').above(Date.now() - 40 * 3600e3).toArray(), [now.getHours()]) ?? [];
  const [editing, setEditing] = useState<Entry | null>(null);

  const tot = sum(entries);
  const kcalLeft = Math.round(target - tot.kcal);
  const protLeft = Math.round(s.proteinMin - tot.p);
  const isToday = viewDate === today;
  const isPast = viewDate < today;
  const kcalPct = tot.kcal / target;
  const kcalColor = kcalPct > 1 ? C.red : kcalPct >= 0.9 ? C.yellow : C.green;
  const protColor = tot.p >= s.proteinMin ? C.green : isPast ? C.red : tot.p >= s.proteinMin * 0.6 ? C.yellow : C.blue;

  let msg: string;
  let msgClass: string;
  if (kcalLeft >= 0 && protLeft > 0) { msg = `Te quedan ${kcalLeft} kcal y te faltan ${protLeft} g de proteína`; msgClass = kcalPct >= 0.9 ? 'yellow' : 'green'; }
  else if (kcalLeft >= 0) { msg = `¡Proteína lista! 💪 Te quedan ${kcalLeft} kcal`; msgClass = 'green'; }
  else if (protLeft > 0) { msg = `Te pasaste por ${-kcalLeft} kcal y te faltan ${protLeft} g de proteína`; msgClass = 'red'; }
  else { msg = `Te pasaste por ${-kcalLeft} kcal, pero llegaste a la proteína`; msgClass = 'red'; }
  if (!entries.length) { msg = isToday ? `Hoy tienes ${target} kcal y mínimo ${s.proteinMin} g de proteína` : 'Sin registros este día'; msgClass = 'muted'; }

  const sugg = useMemo(() => (isToday && protLeft > 0 && entries.length ? suggest(foods, kcalLeft, protLeft, 3) : []), [isToday, protLeft, kcalLeft, foods, entries.length]);

  const logSuggestion = async (i: number) => {
    const meal = mealForTime(new Date());
    const es = sugg[i].parts.map((p, k) => buildEntry(p.food, p.qty, p.unit, meal, viewDate, Date.now() + k));
    await addEntries(es);
    toast('Registrado', () => deleteEntries(es.map((e) => e.id)));
  };

  const copyYesterday = async () => {
    const from = addDays(viewDate, -1);
    const n = await db.entries.where('date').equals(from).count();
    if (!n) return toast('El día anterior no tiene registros');
    if (entries.length && !confirm(`Este día ya tiene registros. ¿Agregar igual los ${n} del día anterior?`)) return;
    const copies = await copyDay(from, viewDate);
    toast(`Copiados ${copies.length} registros`, () => deleteEntries(copies.map((c) => c.id)));
  };

  const saveMeal = async (list: Entry[], label: string) => {
    const name = prompt('Nombre de la comida guardada:', label);
    if (!name) return;
    await saveMealFromEntries(name, list, list[0]?.meal);
    toast('Comida guardada: ' + name);
  };

  const editFood = editing ? foods.find((f) => f.id === editing.foodId) : undefined;

  return (
    <div className="screen">
      <div className="row spread">
        <button className="iconbtn" onClick={() => setViewDate(addDays(viewDate, -1))} aria-label="Día anterior">‹</button>
        <h1 style={{ margin: 0, textTransform: 'capitalize' }}>{prettyDate(viewDate, today)}</h1>
        <button className="iconbtn" onClick={() => setViewDate(addDays(viewDate, 1))} disabled={viewDate >= today} aria-label="Día siguiente">›</button>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="rings">
          <Ring value={tot.kcal} goal={target} color={kcalColor} big={String(Math.round(tot.kcal))} label={`de ${target} kcal`} sub={kcalLeft >= 0 ? `quedan ${kcalLeft}` : `+${-kcalLeft} de más`} />
          <Ring value={tot.p} goal={s.proteinMin} color={protColor} big={`${Math.round(tot.p)} g`} label={`proteína (mín ${s.proteinMin})`} sub={protLeft > 0 ? `faltan ${protLeft} g` : `ideal ${s.proteinIdeal} g`} />
        </div>
        <div className={'status-msg ' + msgClass}>{msg}</div>
        <div className="bars small">
          <MacroBar label="Carbos" g={tot.c} kcal={tot.c * 4} total={tot.kcal} color={C.blue} />
          <MacroBar label="Grasas" g={tot.f} kcal={tot.f * 9} total={tot.kcal} color="#a78bfa" />
        </div>
      </div>

      {isToday && <FastCard s={s} now={now} recent={recent} todayCount={entries.length} today={today} />}

      {sugg.length > 0 && (
        <div className="card">
          <h3>{kcalLeft > 0 ? `Para llegar a tu proteína sin pasarte` : 'Si igual vas a comer, que sea proteína'}</h3>
          {sugg.map((sg, i) => (
            <div className="suggest" key={i}>
              <div className="grow">
                <div className="name">{sg.parts.map((p) => `${qtyText(p.qty, p.unit)} ${p.food.name}`).join(' + ')}</div>
                <div className="sub small muted">
                  +{Math.round(sg.p)} g prot · {Math.round(sg.kcal)} kcal ·{' '}
                  {sg.fits ? <span className="green">te quedan {Math.round(kcalLeft - sg.kcal)} kcal</span> : <span className="red">te pasas {Math.round(sg.kcal - kcalLeft)} kcal</span>}
                </div>
              </div>
              <button className="btn sm primary" onClick={() => logSuggestion(i)}>Comer</button>
            </div>
          ))}
        </div>
      )}

      {MEALS.map((m) => {
        const list = entries.filter((e) => e.meal === m.id);
        const mt = sum(list);
        return (
          <div className="card tight" key={m.id}>
            <div className="mealhead">
              <div>
                <h3>{m.label}</h3>
                {list.length > 0 && <div className="small muted">{Math.round(mt.kcal)} kcal · {Math.round(mt.p)} g prot</div>}
              </div>
              <div className="row">
                {list.length > 0 && <button className="btn sm ghost" onClick={() => saveMeal(list, `${m.label} ${prettyDate(viewDate)}`)} aria-label="Guardar como comida">☆ Guardar</button>}
                <button className="btn sm" onClick={() => go('registrar', { meal: m.id })} aria-label={`Agregar a ${m.label}`}>+</button>
              </div>
            </div>
            {list.length > 0 && (
              <ul className="list">
                {list.map((e) => (
                  <li key={e.id} className="tap" onClick={() => setEditing(e)}>
                    <div className="grow">
                      <div className="name">{e.name}</div>
                      <div className="sub">{qtyText(e.qty, e.unit)}{e.unit !== 'g' && e.unit !== 'ml' ? ` · ${Math.round(e.grams)} g` : ''} · {hhmm(e.time)}</div>
                    </div>
                    <div className="num small">
                      <div><b>{Math.round(e.kcal)}</b> kcal</div>
                      <div className="muted">{Math.round(e.p)} g P</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      <div className="btn-grid">
        <button className="btn" onClick={copyYesterday}>⧉ Copiar día anterior</button>
        <button className="btn primary" onClick={() => go('registrar')}>+ Registrar</button>
      </div>

      {editing && editFood && (
        <AddFoodSheet food={editFood} entry={editing} meal={editing.meal} date={editing.date} onClose={() => setEditing(null)} />
      )}
      {editing && !editFood && (
        <div className="overlay" onClick={() => setEditing(null)}>
          <div className="sheet" onClick={(ev) => ev.stopPropagation()}>
            <p>El alimento “{editing.name}” ya no está en tu biblioteca.</p>
            <button className="btn danger block" onClick={async () => { await deleteEntries([editing.id]); setEditing(null); }}>Eliminar registro</button>
          </div>
        </div>
      )}
    </div>
  );
}

function MacroBar({ label, g, kcal, total, color }: { label: string; g: number; kcal: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((kcal / total) * 100) : 0;
  return (
    <div>
      <div className="row spread"><span>{label}</span><span className="muted">{Math.round(g)} g · {pct}%</span></div>
      <div className="bar"><div style={{ width: `${pct}%`, background: color }} /></div>
    </div>
  );
}

/** Tarjeta "cocina cerrada" + contador de ayuno. */
function FastCard({ s, now, recent, todayCount, today }: { s: Settings; now: Date; recent: Entry[]; todayCount: number; today: string }) {
  const [hh, mm] = s.kitchenClose.split(':').map(Number);
  const close = parseYmd(today);
  close.setHours(hh, mm, 0, 0);
  if (hh < s.dayCutoffHour) close.setDate(close.getDate() + 1);
  const last = recent.reduce((a, e) => Math.max(a, e.time), 0);
  const nowMs = now.getTime();
  const closed = nowMs >= close.getTime();
  const fasting = closed || (todayCount === 0 && last > 0);

  if (!fasting) {
    const mins = (close.getTime() - nowMs) / 60000;
    const soon = mins <= 60;
    return (
      <div className={'card tight ' + (soon ? 'warn' : '')}>
        <div className="fast">
          <span className="emoji">{soon ? '⏰' : '🍽️'}</span>
          <div>
            <b>{soon ? `La cocina cierra en ${minutesToText(mins)}` : `Cocina abierta hasta las ${s.kitchenClose}`}</b>
            <div className="small muted">{soon ? 'Si tienes hambre, que sea proteína. Después, a dormir con la meta cumplida.' : `Cierra en ${minutesToText(mins)}. Luego ${s.fastHours} h de ayuno.`}</div>
          </div>
        </div>
      </div>
    );
  }
  const start = last > 0 ? last : close.getTime();
  const fastMin = (nowMs - start) / 60000;
  const goalEnd = new Date(start + s.fastHours * 3600e3);
  const done = fastMin >= s.fastHours * 60;
  const ateAfter = last > close.getTime() && closed;
  return (
    <div className={'card tight ' + (done ? 'ok' : '')}>
      <div className="fast">
        <span className="emoji">{done ? '✅' : '🔒'}</span>
        <div>
          <b>{closed ? 'Cocina cerrada' : 'En ayuno'} · llevas {minutesToText(fastMin)}</b>
          <div className="small muted">
            {done ? `¡Cumpliste ${s.fastHours} h de ayuno!` : `Meta ${s.fastHours} h → hasta las ${hhmm(goalEnd.getTime())}`}
            {last > 0 && ` · última comida ${hhmm(last)}`}
            {ateAfter && ' (después del cierre)'}
          </div>
        </div>
      </div>
    </div>
  );
}
