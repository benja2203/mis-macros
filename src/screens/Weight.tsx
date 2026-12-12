import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '../db';
import { useApp, useSettings } from '../hooks';
import { movingAverage, weeklyRate } from '../lib/trend';
import { prettyDate, shortDate, ymd } from '../lib/day';
import { parseNum, round } from '../lib/normalize';
import { computeTarget } from '../lib/targets';

const fmt = (n: number, d = 1) => String(round(n, d)).replace('.', ',');

export default function Weight() {
  const { toast } = useApp();
  const s = useSettings();
  const logs = useLiveQuery(() => db.weights.orderBy('date').toArray(), []) ?? [];
  const calToday = ymd(new Date());
  const last = logs[logs.length - 1];
  const [kgS, setKgS] = useState('');
  const [date, setDate] = useState(calToday);
  const trend = useMemo(() => movingAverage(logs), [logs]);
  const rate = weeklyRate(trend);
  const cur = trend[trend.length - 1];
  const goalRate = computeTarget(s, cur?.avg ?? s.weightKg).weeklyLossKg;

  const save = async () => {
    const kg = parseNum(kgS);
    if (!Number.isFinite(kg) || kg < 30 || kg > 300) return toast('Peso no válido');
    await db.weights.put({ date, kg: round(kg, 2) });
    toast(`Peso guardado: ${fmt(kg)} kg`);
    setKgS('');
  };

  const data = trend.slice(-60).map((t) => ({ date: shortDate(t.date), kg: t.kg, avg: round(t.avg, 2) }));
  const minY = data.length ? Math.floor(Math.min(...data.map((d) => d.kg)) - 1) : 0;
  const maxY = data.length ? Math.ceil(Math.max(...data.map((d) => d.kg)) + 1) : 100;

  return (
    <div className="screen">
      <h1>Peso</h1>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Pésate en ayunas, después de ir al baño, siempre con la misma pesa.</p>
        <div className="row">
          <input type="text" inputMode="decimal" className="grow" placeholder={last ? fmt(last.kg) : 'Ej: 92,6'} value={kgS} onChange={(e) => setKgS(e.target.value)} aria-label="Peso en kg" style={{ fontSize: '1.4rem', fontWeight: 700 }} />
          <span className="muted">kg</span>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <input type="date" className="grow" value={date} max={calToday} onChange={(e) => setDate(e.target.value)} aria-label="Fecha" />
          <button className="btn primary" onClick={save} disabled={!kgS}>Guardar</button>
        </div>
      </div>

      {cur && (
        <div className="card">
          <div className="grid2">
            <div>
              <div className="small muted">Tendencia (prom. 7 días)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{fmt(cur.avg)} kg</div>
            </div>
            <div>
              <div className="small muted">Ritmo semanal</div>
              {rate === null ? (
                <div className="muted small" style={{ marginTop: 6 }}>Necesito al menos 7 días de registros</div>
              ) : (
                <div style={{ fontSize: '1.8rem', fontWeight: 800 }} className={rate < -goalRate * 1.35 ? 'yellow' : rate <= 0 ? 'green' : 'red'}>
                  {rate > 0 ? '+' : ''}{fmt(rate, 2)} kg
                </div>
              )}
            </div>
          </div>
          {rate !== null && (
            <p className="small muted">
              Meta: −{fmt(goalRate, 2)} kg/sem. {rate < -goalRate * 1.35 ? 'Vas más rápido que la meta: cuida la proteína y la fuerza en el gym.' : rate <= -goalRate * 0.6 ? 'Vas bien 👌' : rate <= 0 ? 'Vas más lento que la meta. Mira la tendencia una semana más antes de cambiar algo.' : 'La tendencia sube. Revisa el registro de la noche (picoteo).'}
            </p>
          )}
          {data.length > 1 && (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#2a3140" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#9aa3b2', fontSize: 11 }} minTickGap={24} />
                  <YAxis domain={[minY, maxY]} tick={{ fill: '#9aa3b2', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#171a21', border: '1px solid #2a3140', borderRadius: 12 }} formatter={(v, n) => [`${fmt(Number(v), 2)} kg`, n === 'avg' ? 'Tendencia' : 'Pesaje']} />
                  <Scatter dataKey="kg" fill="#9aa3b2" isAnimationActive={false} />
                  <Line type="monotone" dataKey="avg" stroke="#34d399" strokeWidth={3} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="small muted">Puntos grises: pesajes diarios. Línea verde: tendencia. Las subidas de un día (sal, carbos, agua) no son grasa: guíate por la línea.</p>
        </div>
      )}

      <h2>Registros</h2>
      <div className="card tight">
        <ul className="list">
          {[...trend].reverse().slice(0, 30).map((t) => (
            <li key={t.date}>
              <div className="grow" style={{ textTransform: 'capitalize' }}>{prettyDate(t.date, calToday)}</div>
              <div className="num"><b>{fmt(t.kg)}</b> <span className="small muted">({fmt(t.avg)})</span></div>
              <button className="iconbtn" aria-label="Eliminar" onClick={async () => { await db.weights.delete(t.date); toast('Eliminado', () => db.weights.put({ date: t.date, kg: t.kg })); }}>✕</button>
            </li>
          ))}
        </ul>
        {!logs.length && <div className="empty">Aún no hay registros. Anota tu peso mañana en ayunas.</div>}
      </div>
    </div>
  );
}
