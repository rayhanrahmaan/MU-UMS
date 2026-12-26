interface TrendChartProps {
  points: { label: string; value: number }[];
  /** The end of the scale, such as 4 for a grade point average. */
  max: number;
  format: (value: number) => string;
  summary: string;
}

const HEIGHT = 178;
const TOP = 34;
const BOTTOM = 138;
/** Free space at both sides, in percent, so that the first and last label fit. */
const SIDE = 11;

/** One line with a label on every point. Positions are in percent, so text keeps its size on every screen. */
export function TrendChart({ points, max, format, summary }: TrendChartProps) {
  const values = points.map((point) => point.value);
  const spread = Math.max(0.2, Math.max(...values) - Math.min(...values));
  const high = Math.min(max, Math.max(...values) + spread * 0.25);
  const low = Math.max(0, Math.min(...values) - spread * 0.5);
  const x = (index: number) => (points.length === 1 ? 50 : SIDE + (index * (100 - 2 * SIDE)) / (points.length - 1));
  const y = (value: number) => BOTTOM - ((value - low) / (high - low)) * (BOTTOM - TOP);
  const line = points.map((point, index) => `${x(index)},${y(point.value)}`).join(' L');
  // Four semester names fit on a phone. With more points only some of them get a name.
  const step = Math.ceil(points.length / 4);

  return (
    <svg width="100%" height={HEIGHT} role="img" aria-label={summary} className="block overflow-visible">
      {[TOP, (TOP + BOTTOM) / 2, BOTTOM].map((level) => (
        <line key={level} x1="3%" x2="97%" y1={level} y2={level} stroke="#e8ecf5" />
      ))}
      {/* Stretched to the full width. The stroke keeps its thickness. */}
      <svg width="100%" height={HEIGHT} viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none">
        {points.length > 1 && (
          <>
            <path d={`M${line} L${x(points.length - 1)},${BOTTOM} L${x(0)},${BOTTOM} Z`} className="fill-royal/8" />
            <path d={`M${line}`} fill="none" strokeWidth={3} vectorEffect="non-scaling-stroke" className="stroke-royal" />
          </>
        )}
      </svg>
      {points.map((point, index) => (
        <g key={point.label}>
          <circle cx={`${x(index)}%`} cy={y(point.value)} r={5} strokeWidth={3} className="fill-white stroke-royal" />
          <text x={`${x(index)}%`} y={y(point.value) - 13} textAnchor="middle" className="fill-navy text-[13px] font-bold">
            {format(point.value)}
          </text>
          {(points.length - 1 - index) % step === 0 && (
            <text x={`${x(index)}%`} y={HEIGHT - 14} textAnchor="middle" className="fill-slate text-xs font-semibold">
              {point.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
