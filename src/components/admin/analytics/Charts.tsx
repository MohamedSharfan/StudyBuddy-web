/**
 * Column chart for small categorical series (hour of day, day of week).
 * One hue; the busiest column is emphasised. Values show on hover, focus or tap.
 */

export type Column = { key: string; label: string; value: number; tip: string };

const nf = new Intl.NumberFormat("en-US");

export function ColumnChart({ columns, height = 150, labelEvery = 1, unit }: { columns: Column[]; height?: number; labelEvery?: number; unit: string }) {
  const max = Math.max(...columns.map((c) => c.value), 0);
  const peak = max > 0 ? columns.findIndex((c) => c.value === max) : -1;
  const n = columns.length;
  return (
    <div>
      <div className="relative" style={{ height }}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-a-border" />
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-a-border" />
        <div className="absolute inset-x-0 bottom-0 border-t border-a-border" />
        <div className={`absolute inset-0 flex items-end ${n > 12 ? "gap-[3px]" : "gap-2"}`}>
          {columns.map((c, i) => (
            <div key={c.key} tabIndex={0} role="img" aria-label={`${c.tip}: ${c.value} ${unit}`} className="group relative flex h-full min-w-0 flex-1 items-end rounded-sm outline-none">
              <div
                className={`w-full rounded-t-[3px] transition-colors ${i === peak ? "bg-a-chart" : "bg-a-chart-soft group-hover:bg-a-chart group-focus:bg-a-chart"}`}
                style={{ height: c.value ? `${Math.max(2, (c.value / max) * 100)}%` : "1px" }}
              />
              <div
                className={`pointer-events-none absolute bottom-full z-20 mb-1.5 hidden whitespace-nowrap rounded-md border border-a-border bg-a-surface px-2 py-1 text-xs shadow-[var(--a-shadow-lg)] group-hover:block group-focus:block ${
                  i < n / 4 ? "left-0" : i >= (n * 3) / 4 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <span className="text-a-muted">{c.tip}</span> <span className="font-medium tabular-nums text-a-fg">{nf.format(c.value)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={`mt-1.5 flex ${n > 12 ? "gap-[3px]" : "gap-2"}`}>
        {columns.map((c, i) => (
          <span key={c.key} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center text-[0.6875rem] text-a-faint">
            {i % labelEvery === 0 ? c.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
