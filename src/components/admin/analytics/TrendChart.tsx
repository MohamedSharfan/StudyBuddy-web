"use client";

import { useEffect, useRef, useState } from "react";
import { Segmented } from "../ClientUi";

export type TrendPoint = { key: string; label: string; long: string; visitors: number; sessions: number; views: number };
type Metric = "visitors" | "sessions" | "views";

const METRICS: { id: Metric; label: string; unit: string }[] = [
  { id: "visitors", label: "Visitors", unit: "visitors" },
  { id: "sessions", label: "Visits", unit: "visits" },
  { id: "views", label: "Page views", unit: "page views" },
];

const nf = new Intl.NumberFormat("en-US");

/** Round the axis up to a friendly number and return the tick values. */
function niceTicks(max: number, count = 4) {
  if (max <= 0) return [0, 1, 2, 3, 4];
  const rough = max / count;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
  const step2 = step < 1 ? 1 : step;
  const top = Math.ceil(max / step2) * step2;
  return Array.from({ length: Math.round(top / step2) + 1 }, (_, i) => i * step2);
}

/** Line chart with axes, gridlines and a crosshair tooltip (mouse, pen and touch). */
export function TrendChart({ points, initialMetric = "visitors", height = 260 }: { points: TrendPoint[]; initialMetric?: Metric; height?: number }) {
  const [metric, setMetric] = useState<Metric>(initialMetric);
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const values = points.map((p) => p[metric]);
  const ticks = niceTicks(Math.max(...values, 0));
  const top = ticks[ticks.length - 1] || 1;
  const total = values.reduce((a, b) => a + b, 0);

  const padL = 36;
  const padR = 8;
  const padT = 8;
  const padB = 26;
  const w = Math.max(width, 200);
  const innerW = w - padL - padR;
  const innerH = height - padT - padB;
  const n = points.length;
  const x = (i: number) => padL + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / top) * innerH;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[metric]).toFixed(1)}`).join(" ");
  const area = n ? `${line} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";

  // About 6 x-axis labels, never overlapping.
  const maxLabels = Math.max(2, Math.floor(innerW / 64));
  const every = Math.max(1, Math.ceil(n / maxLabels));
  const labelAt = new Set<number>();
  for (let i = 0; i < n; i += every) labelAt.add(i);
  if (n > 1) {
    const lastRegular = Math.floor((n - 1) / every) * every;
    // Keep the final date, and drop the regular label before it if the two would collide.
    if (lastRegular !== n - 1 && x(n - 1) - x(lastRegular) < 56) labelAt.delete(lastRegular);
    labelAt.add(n - 1);
  }

  const onMove = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || n === 0) return;
    const rel = clientX - rect.left - padL;
    const i = Math.round((rel / innerW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  const h = hover !== null ? points[hover] : null;
  const unit = METRICS.find((m) => m.id === metric)!;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Chart metric" items={METRICS} value={metric} onChange={setMetric} />
        <p className="text-[0.8125rem] text-a-muted">
          <span className="font-medium tabular-nums text-a-fg">{nf.format(total)}</span> {unit.unit} in this period
        </p>
      </div>
      <div
        ref={box}
        className="relative touch-pan-y select-none"
        style={{ height }}
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerDown={(e) => onMove(e.clientX)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
      >
        {width > 0 && (
          <svg width={w} height={height} role="img" aria-label={`${unit.label} over time`} className="block overflow-visible">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke="var(--a-border)" strokeDasharray={t === 0 ? undefined : "3 3"} />
                <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--a-faint)" className="tabular-nums">
                  {nf.format(t)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              labelAt.has(i) ? (
                <text key={p.key} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize="11" fill="var(--a-faint)">
                  {p.label}
                </text>
              ) : null,
            )}
            <path d={area} fill="var(--a-chart-fill)" />
            <path d={line} fill="none" stroke="var(--a-chart)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {h && hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + innerH} stroke="var(--a-border-strong)" />
                <circle cx={x(hover)} cy={y(h[metric])} r="4.5" fill="var(--a-chart)" stroke="var(--a-surface)" strokeWidth="2" />
              </g>
            )}
          </svg>
        )}
        {h && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-44 rounded-lg border border-a-border bg-a-surface p-2.5 text-xs shadow-[var(--a-shadow-lg)]"
            style={{ left: Math.min(Math.max(x(hover) - 88, 0), w - 176) }}
          >
            <p className="mb-1.5 font-medium text-a-fg">{h.long}</p>
            {METRICS.map((m) => (
              <p key={m.id} className={`flex justify-between gap-3 ${m.id === metric ? "font-medium text-a-fg" : "text-a-muted"}`}>
                <span>{m.label}</span>
                <span className="tabular-nums">{nf.format(h[m.id])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
