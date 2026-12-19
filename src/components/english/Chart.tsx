import type { EnChart } from "@/lib/english";

/** Tones for the series and slices, from the notes' ink colours (they follow the reader's Night / Dusk / Paper theme). */
const TONES = ["var(--t-a)", "var(--t-b)", "var(--t-d)", "var(--t-c)", "var(--t-e)", "var(--p-sub)"];
const PATTERNS = ["", "url(#en-hatch)", "", "url(#en-dots)", "", ""];

const n = (v: number) => v.toLocaleString("en-US");
const fmt = (v: number, unit?: string) => (unit === "%" ? `${v}%` : unit ? `${n(v)} ${unit}` : n(v));

/** Breaks a label into short lines for the axis. */
function lines(label: string, max = 12) {
  const out: string[] = [];
  let cur = "";
  for (const w of label.split(/\s+/)) {
    if ((cur + " " + w).trim().length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out.slice(0, 3);
}

function Defs() {
  return (
    <defs>
      <pattern id="en-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="var(--t-b)" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="var(--card)" strokeWidth="2" />
      </pattern>
      <pattern id="en-dots" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--t-c)" />
        <circle cx="3" cy="3" r="1.2" fill="var(--card)" />
      </pattern>
    </defs>
  );
}

function Legend({ items }: { items: string[] }) {
  return (
    <ul className="en-legend">
      {items.map((s, i) => (
        <li key={s}>
          <svg width="14" height="14" aria-hidden>
            <Defs />
            <rect width="14" height="14" rx="3" fill={PATTERNS[i % PATTERNS.length] || TONES[i % TONES.length]} />
          </svg>
          {s}
        </li>
      ))}
    </ul>
  );
}

/** A bar graph, pie chart, line graph or table, drawn from its numbers (so the picture always matches the data). */
export function Chart({ chart }: { chart: EnChart }) {
  const { kind, title, unit, categories, series } = chart;
  const summary = categories.map((c, i) => `${c}: ${series.map((s) => fmt(s.values[i], unit)).join(", ")}`).join("; ");

  if (kind === "table") {
    return (
      <figure className="en-chart">
        <figcaption>{title}</figcaption>
        <div className="en-tablewrap">
          <table>
            <thead>
              <tr>
                <th>{chart.xLabel ?? ""}</th>
                {series.map((s) => (
                  <th key={s.name}>{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((c, i) => (
                <tr key={c}>
                  <th scope="row">{c}</th>
                  {series.map((s) => (
                    <td key={s.name}>{fmt(s.values[i], unit)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    );
  }

  if (kind === "pie") {
    const values = series[0].values;
    const total = values.reduce((a, b) => a + b, 0) || 1;
    let angle = -Math.PI / 2;
    const slices = values.map((v, i) => {
      const a0 = angle;
      const a1 = angle + (v / total) * Math.PI * 2;
      angle = a1;
      const r = 90;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const [x0, y0, x1, y1] = [Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r];
      const mid = (a0 + a1) / 2;
      return {
        d: `M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`,
        lx: Math.cos(mid) * (v / total > 0.08 ? 58 : 108),
        ly: Math.sin(mid) * (v / total > 0.08 ? 58 : 108),
        v,
        i,
      };
    });
    return (
      <figure className="en-chart">
        <figcaption>{title}</figcaption>
        <svg viewBox="-135 -122 270 244" role="img" aria-label={`${title}. ${summary}`} className="en-pie">
          <Defs />
          {slices.map((s) => (
            <path key={s.i} d={s.d} fill={PATTERNS[s.i % PATTERNS.length] || TONES[s.i % TONES.length]} stroke="var(--card)" strokeWidth="2" />
          ))}
          {slices.map((s) => (
            <text key={`t${s.i}`} x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="middle" className={s.v / total > 0.08 ? "on-slice" : "off-slice"}>
              {fmt(s.v, unit)}
            </text>
          ))}
        </svg>
        <Legend items={categories} />
      </figure>
    );
  }

  // Bar and line: values up the side, categories along the bottom.
  const all = series.flatMap((s) => s.values);
  const top = Math.max(...all);
  // A round step (1, 2 or 5 times a power of ten) that gives about five gridlines.
  const raw = top / 5 || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const maxY = Math.ceil(top / step) * step || 1;
  const W = 360;
  const H = 220;
  const left = (chart.yLabel ? 24 : 12) + n(maxY).length * 5.6;
  const bottom = 46;
  const plotW = W - left - 8;
  const plotH = H - bottom - 14;
  const band = plotW / categories.length;
  const y = (v: number) => 14 + plotH - (v / maxY) * plotH;
  const ticks = Array.from({ length: Math.round(maxY / step) + 1 }, (_, k) => k * step);
  const barW = Math.min(34, (band * 0.7) / series.length);

  return (
    <figure className="en-chart">
      <figcaption>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${summary}`}>
        <Defs />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={W - 8} y1={y(t)} y2={y(t)} className="grid" />
            <text x={left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className="axis">
              {n(t)}
            </text>
          </g>
        ))}
        {kind === "bar"
          ? categories.map((c, i) =>
              series.map((s, k) => {
                const x = left + band * i + (band - barW * series.length) / 2 + barW * k;
                return (
                  <g key={`${i}-${k}`}>
                    <rect x={x} y={y(s.values[i])} width={barW - 2} height={Math.max(0, y(0) - y(s.values[i]))} rx="3" fill={PATTERNS[k % PATTERNS.length] || TONES[k % TONES.length]} />
                    <text x={x + (barW - 2) / 2} y={y(s.values[i]) - 4} textAnchor="middle" className="value">
                      {n(s.values[i])}
                    </text>
                  </g>
                );
              }),
            )
          : series.map((s, k) => (
              <g key={s.name}>
                <polyline fill="none" stroke={TONES[k % TONES.length]} strokeWidth="2.5" points={s.values.map((v, i) => `${left + band * i + band / 2},${y(v)}`).join(" ")} />
                {s.values.map((v, i) => (
                  <g key={i}>
                    <circle cx={left + band * i + band / 2} cy={y(v)} r="3.5" fill={TONES[k % TONES.length]} />
                    {/* At a dip the line runs up on both sides, so the number goes below the point. */}
                    <text x={left + band * i + band / 2} y={i > 0 && i < s.values.length - 1 && v < s.values[i - 1] && v < s.values[i + 1] ? y(v) + 15 : y(v) - 7} textAnchor="middle" className="value">
                      {n(v)}
                    </text>
                  </g>
                ))}
              </g>
            ))}
        <line x1={left} x2={W - 8} y1={y(0)} y2={y(0)} className="base" />
        {categories.map((c, i) => (
          <text key={c} x={left + band * i + band / 2} y={y(0) + 13} textAnchor="middle" className="axis">
            {lines(c, Math.max(8, Math.floor(band / 5.2))).map((l, k) => (
              <tspan key={k} x={left + band * i + band / 2} dy={k ? 11 : 0}>
                {l}
              </tspan>
            ))}
          </text>
        ))}
        {chart.yLabel && (
          <text x={10} y={14 + plotH / 2} transform={`rotate(-90 10 ${14 + plotH / 2})`} textAnchor="middle" className="axis">
            {chart.yLabel}
          </text>
        )}
      </svg>
      {series.length > 1 && <Legend items={series.map((s) => s.name)} />}
    </figure>
  );
}
