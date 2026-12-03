// Small inline charts from the client app (FSSD-Client-App/src/components/Charts.tsx).
// Drawn in a 100-wide viewBox and stretched to the container width.

const W = 100;

/** Smooth area sparkline (Catmull-Rom → cubic Bézier) for a short series. */
export function Sparkline({ data, color, height = 54 }: { data: number[]; color: string; height?: number }) {
  if (data.length < 2) return <div style={{ height }} />;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pad = 4;
  const points = data.map((value, i) => ({
    x: (i / (data.length - 1)) * W,
    y: pad + (1 - (value - min) / span) * (height - pad * 2),
  }));
  let line = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    line += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  const area = `${line} L ${W} ${height} L 0 ${height} Z`;
  const id = `spark-${color.replace("#", "")}`;
  return (
    <svg aria-hidden width="100%" height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="block">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.28} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path
        d={line}
        stroke={color}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Rounded vertical bars; the last bar is highlighted as "this period". */
export function MiniBars({ data, color, height = 54 }: { data: number[]; color: string; height?: number }) {
  if (data.length === 0) return <div style={{ height }} />;
  const max = Math.max(...data, 1);
  return (
    <div aria-hidden className="flex items-end gap-1.5" style={{ height }}>
      {data.map((value, i) => (
        <span
          key={i}
          className="flex-1 rounded-[5px]"
          style={{
            height: Math.max(4, (value / max) * height),
            backgroundColor: color,
            opacity: i === data.length - 1 ? 1 : 0.2,
          }}
        />
      ))}
    </div>
  );
}
