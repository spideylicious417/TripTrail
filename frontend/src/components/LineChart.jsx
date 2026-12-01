export const SERIES = [
  { key: "users", label: "New users", color: "#1D59BB" },
  { key: "itineraries", label: "New itineraries", color: "#FEBD19" },
];

const W = 720, H = 250, L = 36, R = 12, T = 12, B = 28;
const label = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "2-digit" });

export default function LineChart({ data }) {
  if (!data.length) return null;
  const max = Math.max(4, ...data.flatMap((d) => SERIES.map((s) => d[s.key])));
  const top = Math.ceil(max / 4) * 4;
  const x = (i) => L + (data.length > 1 ? (i / (data.length - 1)) * (W - L - R) : 0);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const ticks = [0, 1, 2, 3, 4].map((i) => (top / 4) * i);
  const marks = [0, 0.25, 0.5, 0.75, 1].map((p) => Math.round(p * (data.length - 1)));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="lc">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
          <text x={L - 6} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      {SERIES.map((s) => {
        const pts = data.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ");
        return (
          <g key={s.key}>
            <polygon
              points={`${x(0)},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`}
              fill={s.color} opacity="0.12"
            />
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        );
      })}
      {marks.map((i) => (
        <text
            key={i}
            x={x(i)}
            y={H - 8}
            textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
        >
            {label(data[i].date)}
        </text>
        ))}
    </svg>
  );
}