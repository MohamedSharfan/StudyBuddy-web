"use client";

/** Small pieces shared by the Science widgets (and available to the Mathematics ones). */

export type Lang = "en" | "ta";

/** Pick the English or the Tamil wording. */
export const tx = (lang: Lang, en: string, ta: string) => (lang === "ta" ? ta : en);

/** Numbers drawn into SVG are rounded, so the server and the browser print exactly the same text. */
export const f2 = (n: number) => Math.round(n * 100) / 100;
export const num = (v: number, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d).replace("-", "−");
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  tone = "var(--g1)",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  tone?: string;
}) {
  return (
    <label className="m-graph-slider">
      <span className="m-graph-slider-top">
        <span>{label}</span>
        <b style={{ color: tone }}>
          {num(value)}
          {unit ? ` ${unit}` : ""}
        </b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </label>
  );
}

/** A row of choice buttons (one is on). */
export function Choice<T extends string | number>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="m-graph-tabs" role="group" style={{ flexWrap: "wrap", borderRadius: 18 }}>
      {options.map(([v, label]) => (
        <button key={String(v)} data-on={v === value} aria-pressed={v === value} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export const Notes = ({ items }: { items: (string | false | undefined)[] }) => (
  <ul className="m-graph-notes">
    {items.filter(Boolean).map((t, i) => (
      <li key={i}>{t}</li>
    ))}
  </ul>
);

export const Frame = ({ title, kind, children }: { title: string; kind: string; children: React.ReactNode }) => (
  <figure className="m-graph" data-kind={kind}>
    <figcaption>{title}</figcaption>
    {children}
  </figure>
);
