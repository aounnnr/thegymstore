/** Small inline-SVG charts. Server-rendered, no chart library. */
export function Sparkline({
  values,
  color,
}: {
  values: number[];
  color: string;
}) {
  const w = 110;
  const h = 36;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [
    values.length === 1 ? w / 2 : (i / (values.length - 1)) * w,
    h - 3 - (v / max) * (h - 6),
  ]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-28" aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={pts.map((p) => p.join(",")).join(" ")}
      />
    </svg>
  );
}

const nice = (n: number) =>
  n >= 1000000
    ? `${+(n / 1000000).toFixed(1)}m`
    : n >= 1000
      ? `${+(n / 1000).toFixed(0)}k`
      : String(Math.round(n));

export function SalesChart({
  days,
  value,
  count,
}: {
  days: string[];
  value: number[];
  count: number[];
}) {
  const W = 640;
  const H = 240;
  const L = 44;
  const B = 24;
  const T = 10;
  const pw = W - L - 24;
  const ph = H - B - T;
  const maxV = Math.max(...value, 1);
  const maxC = Math.max(...count, 1);
  const x = (i: number) =>
    L + (days.length === 1 ? pw / 2 : (i / (days.length - 1)) * pw);
  const yv = (v: number) => T + ph - (v / maxV) * ph;
  const yc = (v: number) => T + ph - (v / maxC) * ph;
  const line = (f: (v: number) => number, a: number[]) =>
    a.map((v, i) => `${x(i)},${f(v)}`).join(" ");
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelIdx =
    days.length <= 8
      ? days.map((_, i) => i)
      : Array.from({ length: 8 }, (_, i) =>
          Math.round((i / 7) * (days.length - 1)),
        );
  const fmt = (k: string) =>
    new Date(`${k}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-60 w-full"
      role="img"
      aria-label="Order value and order count per day"
    >
      <defs>
        <linearGradient id="rev" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e31837" stopOpacity="0.35" />
          <stop offset="1" stopColor="#e31837" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={L}
            x2={W - 24}
            y1={T + ph - t * ph}
            y2={T + ph - t * ph}
            stroke="#27272a"
          />
          <text
            x={L - 8}
            y={T + ph - t * ph + 4}
            textAnchor="end"
            fontSize="10"
            fill="#a1a1aa"
            fontFamily="Source Code Pro"
          >
            {nice(maxV * t)}
          </text>
        </g>
      ))}
      <polygon
        fill="url(#rev)"
        points={`${x(0)},${T + ph} ${line(yv, value)} ${x(days.length - 1)},${T + ph}`}
      />
      <polyline
        fill="none"
        stroke="#59b9c5"
        strokeWidth="2"
        strokeDasharray="4 4"
        points={line(yc, count)}
      />
      <polyline
        fill="none"
        stroke="#e31837"
        strokeWidth="2.5"
        strokeLinejoin="round"
        points={line(yv, value)}
      />
      {days.length <= 31 &&
        value.map((v, i) => (
          <circle key={i} cx={x(i)} cy={yv(v)} r="3" fill="#e31837" />
        ))}
      {labelIdx.map((i) => (
        <text
          key={i}
          x={x(i)}
          y={H - 6}
          textAnchor="middle"
          fontSize="10"
          fill="#a1a1aa"
          fontFamily="Source Code Pro"
        >
          {fmt(days[i])}
        </text>
      ))}
    </svg>
  );
}
