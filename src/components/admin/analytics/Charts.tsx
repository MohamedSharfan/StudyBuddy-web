import type { LucideIcon } from "lucide-react";

/**
 * Small, dependency-free charts for Admin → Analytics, in the same style as the Overview page.
 * One series per chart (one hue); exact numbers show on hover and in the tooltip text.
 */

export type Bar = { key: string; label: string; value: number; tip: string[] };

export function BarChart({ bars, height = 176, labelEvery = 1, highlight }: { bars: Bar[]; height?: number; labelEvery?: number; highlight?: string }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  // Many bars on a narrow phone: shrink the gaps so the bars stay visible.
  const gap = bars.length <= 40 ? "gap-[2px]" : bars.length <= 100 ? "gap-px" : "gap-0";
  return (
    <div>
      <div className="relative" style={{ height }}>
        {/* recessive guide lines at the max and halfway */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" />
        <span className="absolute right-0 -top-4 text-[10px] text-faint">{max}</span>
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-line/60" />
        <div className={`absolute inset-0 flex items-end ${gap}`}>
          {bars.map((b, i) => (
            <div
              key={b.key}
              tabIndex={0}
              className="group relative flex-1 min-w-0 h-full flex items-end outline-none"
              aria-label={`${b.label}: ${b.tip.join(", ")}`}
              role="img"
            >
              <div
                className={`w-full ${bars.length <= 40 ? "rounded-t-[4px]" : "rounded-t-[1px]"} transition-opacity group-hover:opacity-100 group-focus:opacity-100 ${b.key === highlight ? "bg-gold" : "bg-gradient-to-t from-electric to-neon"}`}
                style={{ height: b.value ? `${Math.max(3, (b.value / max) * 100)}%` : "2px", opacity: b.value ? 0.9 : 0.25 }}
              />
              <div
                className={`pointer-events-none absolute bottom-full z-20 mb-2 hidden whitespace-nowrap rounded-xl border border-[var(--line-strong)] bg-card-2 px-3 py-2 text-xs shadow-xl group-hover:block group-focus:block ${
                  i < bars.length / 4 ? "left-0" : i >= (bars.length * 3) / 4 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <p className="font-bold">{b.label}</p>
                {b.tip.map((t) => (
                  <p key={t} className="text-muted">
                    {t}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={`flex ${gap} mt-1.5`}>
        {bars.map((b, i) => (
          <span key={b.key} className="flex-1 min-w-0 text-center text-[9px] text-faint overflow-visible whitespace-nowrap">
            {i % labelEvery === 0 ? b.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export type Row = { name: string; count: number; detail?: string | null; title?: string };

/** A ranked list with a share bar behind each row. */
export function Breakdown({
  title,
  icon: I,
  rows,
  unit = "visitors",
  empty = "No data yet.",
  limit = 8,
}: {
  title: string;
  icon: LucideIcon;
  rows: Row[];
  unit?: string;
  empty?: string;
  limit?: number;
}) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));
  const shown = rows.slice(0, limit);
  return (
    <div className="glass p-4 sm:p-5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <p className="font-extrabold flex items-center gap-2">
          <I size={16} className="text-lilac" /> {title}
        </p>
        <span className="text-[11px] text-faint">{unit}</span>
      </div>
      {shown.length === 0 || total === 0 ? (
        <p className="text-sm text-muted mt-3">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {shown.map((r) => (
            <li key={r.name} className="relative overflow-hidden rounded-lg px-2.5 py-1.5 text-sm" title={r.title ?? r.name}>
              <span className="absolute inset-y-0 left-0 rounded-lg bg-violet/20" style={{ width: `${(r.count / max) * 100}%` }} />
              <span className="relative flex items-center gap-2">
                <span className="flex-1 min-w-0 truncate">
                  {r.name}
                  {r.detail && <span className="text-faint text-xs"> · {r.detail}</span>}
                </span>
                <b className="tabular-nums">{r.count}</b>
                <span className="w-9 text-right text-[11px] text-muted tabular-nums">{Math.round((r.count / total) * 100)}%</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A headline number with the change against the previous period. */
export function Stat({
  icon: I,
  label,
  value,
  sub,
  change,
  tone = "text-lilac",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  change?: { now: number; before: number } | null;
  tone?: string;
}) {
  let delta: React.ReactNode = null;
  if (change) {
    if (change.before === 0) delta = change.now > 0 ? <span className="text-[11px] font-bold text-gold">new</span> : null;
    else {
      const pct = Math.round(((change.now - change.before) / change.before) * 100);
      delta = (
        <span className={`text-[11px] font-bold ${pct >= 0 ? "text-gold" : "text-lilac"}`} title={`Previous period: ${change.before}`}>
          {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}%
        </span>
      );
    }
  }
  return (
    <div className="glass p-4 sm:p-5 min-w-0">
      <div className="flex items-center justify-between">
        <I size={20} className={tone} />
        {delta}
      </div>
      <p className="display text-2xl min-[400px]:text-3xl sm:text-4xl font-bold mt-2 tabular-nums truncate">{value}</p>
      <p className="text-sm font-bold">{label}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
