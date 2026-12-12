interface Props {
  value: number;
  goal: number;
  color: string;
  big: string;
  label: string;
  sub?: string;
}

export default function Ring({ value, goal, color, big, label, sub }: Props) {
  const r = 62;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? value / goal : 0;
  const shown = Math.min(pct, 1);
  const over = pct > 1 ? Math.min(pct - 1, 1) : 0;
  return (
    <div className="ring">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#263040" strokeWidth="14" />
        <circle
          cx="80" cy="80" r={r} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${shown * c} ${c}`} transform="rotate(-90 80 80)"
          style={{ transition: 'stroke-dasharray .4s ease' }}
        />
        {over > 0 && (
          <circle
            cx="80" cy="80" r={r - 16} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" opacity=".7"
            strokeDasharray={`${over * 2 * Math.PI * (r - 16)} ${c}`} transform="rotate(-90 80 80)"
          />
        )}
      </svg>
      <div className="inner">
        <div>
          <div className="big" style={{ color }}>{big}</div>
          <div className="lbl">{label}</div>
          {sub && <div className="lbl">{sub}</div>}
        </div>
      </div>
    </div>
  );
}
