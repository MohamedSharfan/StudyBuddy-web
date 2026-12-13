"use client";

import { useState } from "react";

/**
 * Number lines and sets for the Mathematics notes (placed by the content build, see scripts/maths-widgets.mjs):
 *   inequality  choose < ≤ > ≥ and a number: the solution is drawn on the number line (open or closed circle)
 *   venn        tap the regions of a Venn diagram: the set notation of the shaded part is written for you
 */

type Lang = "en" | "ta";
export type NumberLabProps = { kind: "inequality" | "venn"; lang?: Lang };

const T = {
  en: {
    title: { inequality: "Try it: draw an inequality on the number line", venn: "Try it: shade the regions of a Venn diagram" },
    value: "Number",
    greater: (v: string, incl: boolean) => `x can be any number greater than ${v}${incl ? `, and ${v} itself` : ""}.`,
    less: (v: string, incl: boolean) => `x can be any number less than ${v}${incl ? `, and ${v} itself` : ""}.`,
    open: (v: string) => `Open circle: ${v} is NOT included.`,
    closed: (v: string) => `Closed (filled) circle: ${v} IS included.`,
    whole: "Whole numbers that work (from −8 to 8):",
    none: "none in this range",
    presets: "Shade a set",
    clear: "Clear",
    notation: "Set notation of the shaded part",
    nothing: "Nothing is shaded yet: tap a region, or choose a set above.",
    count: (x: number) => `Number of elements in the shaded part: ${x}`,
    counts: "Number of elements in each region (change them)",
    aOnly: "A only",
    both: "A and B",
    bOnly: "B only",
    outside: "Outside both",
    hint: "Tap a region of the diagram to shade it.",
  },
  ta: {
    title: { inequality: "முயன்று பார்: ஒரு சமனிலியை எண்கோட்டில் வரை", venn: "முயன்று பார்: வெண்வரிப்படத்தின் பகுதிகளை நிழற்று" },
    value: "எண்",
    greater: (v: string, incl: boolean) => `x ஆனது ${v} இலும் பெரிய எந்த எண்ணாகவும் இருக்கலாம்${incl ? `; ${v} உம் அடங்கும்` : ""}.`,
    less: (v: string, incl: boolean) => `x ஆனது ${v} இலும் சிறிய எந்த எண்ணாகவும் இருக்கலாம்${incl ? `; ${v} உம் அடங்கும்` : ""}.`,
    open: (v: string) => `வெற்று வட்டம்: ${v} அடங்காது.`,
    closed: (v: string) => `நிரப்பிய வட்டம்: ${v} அடங்கும்.`,
    whole: "பொருந்தும் முழு எண்கள் (−8 முதல் 8 வரை):",
    none: "இந்த வீச்சில் இல்லை",
    presets: "ஒரு குலத்தை நிழற்று",
    clear: "அழி",
    notation: "நிழற்றிய பகுதியின் குலக் குறிப்பீடு",
    nothing: "இன்னும் எதுவும் நிழற்றப்படவில்லை: ஒரு பகுதியைத் தொடுக, அல்லது மேலே ஒரு குலத்தைத் தெரிக.",
    count: (x: number) => `நிழற்றிய பகுதியில் உள்ள உறுப்புகளின் எண்ணிக்கை: ${x}`,
    counts: "ஒவ்வொரு பகுதியிலும் உள்ள உறுப்புகளின் எண்ணிக்கை (மாற்றலாம்)",
    aOnly: "A மட்டும்",
    both: "A, B இரண்டும்",
    bOnly: "B மட்டும்",
    outside: "இரண்டுக்கும் வெளியே",
    hint: "நிழற்ற, வரிப்படத்தின் ஒரு பகுதியைத் தொடுங்கள்.",
  },
} as const;

const SIZE = 360;
const num = (v: number) => String(v).replace("-", "−");

/* ───────── inequality on the number line ───────── */
type Op = "<" | "≤" | ">" | "≥";
function InequalityLab({ t }: { t: (typeof T)[Lang] }) {
  const [op, setOp] = useState<Op>(">");
  const [v, setV] = useState(2);
  const X0 = 24;
  const U = (SIZE - 48) / 16;
  const sx = (x: number) => X0 + (x + 8) * U;
  const greater = op === ">" || op === "≥";
  const incl = op === "≤" || op === "≥";
  const works = (x: number) => (op === ">" ? x > v : op === "≥" ? x >= v : op === "<" ? x < v : x <= v);
  const ints = Array.from({ length: 17 }, (_, i) => i - 8).filter(works);
  const y = 90;
  const end = greater ? SIZE - 14 : 14;
  return (
    <>
      <div className="m-graph-tabs" role="group">
        {(["<", "≤", ">", "≥"] as Op[]).map((o) => (
          <button key={o} data-on={op === o} aria-pressed={op === o} onClick={() => setOp(o)}>
            x {o} {num(v)}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${SIZE} 150`} className="m-graph-svg" style={{ aspectRatio: "360 / 150" }} role="img" aria-label={`x ${op} ${v}`}>
        <line x1={10} y1={y} x2={SIZE - 10} y2={y} stroke="currentColor" strokeWidth={2} opacity={0.7} />
        {Array.from({ length: 17 }, (_, i) => i - 8).map((n) => (
          <g key={n}>
            <line x1={sx(n)} y1={y - 6} x2={sx(n)} y2={y + 6} stroke="currentColor" strokeWidth={1.6} opacity={0.7} />
            <text x={sx(n)} y={y + 22} textAnchor="middle" fontSize={11} fill="currentColor" opacity={n === 0 ? 1 : 0.75} fontWeight={n === 0 ? 800 : 400}>
              {num(n)}
            </text>
          </g>
        ))}
        <line x1={sx(v)} y1={y} x2={end} y2={y} stroke="var(--g1)" strokeWidth={5} strokeLinecap="round" />
        <path d={greater ? `M${end - 12} ${y - 10} L${end} ${y} L${end - 12} ${y + 10}` : `M${end + 12} ${y - 10} L${end} ${y} L${end + 12} ${y + 10}`} fill="none" stroke="var(--g1)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={sx(v)} cy={y} r={9} fill={incl ? "var(--g1)" : "var(--bg, #150f28)"} stroke="var(--g1)" strokeWidth={4} />
        <text x={sx(v)} y={y - 22} textAnchor="middle" fontSize={14} fontWeight={800} fill="var(--g1)">{`x ${op} ${num(v)}`}</text>
      </svg>
      <div className="m-graph-sliders">
        <label className="m-graph-slider">
          <span className="m-graph-slider-top">
            <span>{t.value}</span>
            <b style={{ color: "var(--g1)" }}>{num(v)}</b>
          </span>
          <input type="range" min={-6} max={6} step={1} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label={t.value} />
        </label>
      </div>
      <ul className="m-graph-notes">
        <li>{greater ? t.greater(num(v), incl) : t.less(num(v), incl)}</li>
        <li>{incl ? t.closed(num(v)) : t.open(num(v))}</li>
        <li>
          {t.whole} {ints.length ? ints.map(num).join(", ") : t.none}
        </li>
      </ul>
    </>
  );
}

/* ───────── Venn diagram ───────── */
// regions as bits: 1 = A only, 2 = A and B, 4 = B only, 8 = outside both
const NOTATION: Record<number, string> = {
  1: "A ∩ B′",
  2: "A ∩ B",
  3: "A",
  4: "A′ ∩ B",
  5: "(A ∪ B) − (A ∩ B)",
  6: "B",
  7: "A ∪ B",
  8: "(A ∪ B)′",
  9: "B′",
  10: "(A ∩ B) ∪ (A ∪ B)′",
  11: "(A′ ∩ B)′",
  12: "A′",
  13: "(A ∩ B)′",
  14: "(A ∩ B′)′",
  15: "ξ",
};
const PRESETS: [string, number][] = [
  ["A", 3],
  ["B", 6],
  ["A ∪ B", 7],
  ["A ∩ B", 2],
  ["A′", 12],
  ["B′", 9],
  ["(A ∪ B)′", 8],
  ["A ∩ B′", 1],
];

const RECT = "M10 10 H350 V250 H10 Z";
const CIRCLE_A = "M68 135 a72 72 0 1 0 144 0 a72 72 0 1 0 -144 0 Z";
const CIRCLE_B = "M148 135 a72 72 0 1 0 144 0 a72 72 0 1 0 -144 0 Z";
const LENS = "M180 75.13 A72 72 0 0 1 180 194.87 A72 72 0 0 1 180 75.13 Z";

function VennLab({ t }: { t: (typeof T)[Lang] }) {
  const [mask, setMask] = useState(2);
  const [n, setN] = useState([5, 3, 4, 2]);
  const bits = [1, 2, 4, 8];
  const on = (b: number) => (mask & b) !== 0;
  const toggle = (b: number) => setMask((m) => m ^ b);
  const sum = bits.reduce((a, b, i) => a + (on(b) ? n[i] : 0), 0);
  const fill = (b: number) => (on(b) ? "var(--g1)" : "transparent");
  const names = [t.aOnly, t.both, t.bOnly, t.outside];
  const key = (b: number) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(b);
    }
  };
  const region = (b: number, label: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": label,
    "aria-pressed": on(b),
    onClick: () => toggle(b),
    onKeyDown: key(b),
    style: { cursor: "pointer" },
  });
  return (
    <>
      <div className="m-graph-tabs" role="group" aria-label={t.presets} style={{ flexWrap: "wrap", borderRadius: 18 }}>
        {PRESETS.map(([label, m]) => (
          <button key={label} data-on={mask === m} onClick={() => setMask(m)}>
            {label}
          </button>
        ))}
        <button onClick={() => setMask(0)}>{t.clear}</button>
      </div>
      <svg viewBox={`0 0 ${SIZE} 260`} className="m-graph-svg" style={{ aspectRatio: "360 / 260" }} role="group" aria-label={t.title.venn}>
        {/* the four regions are separate shapes: outside both, A only, A and B, B only */}
        <path d={`${RECT} ${CIRCLE_A} ${CIRCLE_B} ${LENS}`} fillRule="evenodd" fill={fill(8)} fillOpacity={0.55} stroke="currentColor" strokeWidth={2} {...region(8, names[3])} />
        <path d={`${CIRCLE_A} ${LENS}`} fillRule="evenodd" fill={fill(1)} fillOpacity={0.9} {...region(1, names[0])} />
        <path d={`${CIRCLE_B} ${LENS}`} fillRule="evenodd" fill={fill(4)} fillOpacity={0.9} {...region(4, names[2])} />
        <path d={LENS} fill={fill(2)} fillOpacity={0.9} {...region(2, names[1])} />
        <circle cx={140} cy={135} r={72} fill="none" stroke="currentColor" strokeWidth={2.4} pointerEvents="none" />
        <circle cx={220} cy={135} r={72} fill="none" stroke="currentColor" strokeWidth={2.4} pointerEvents="none" />
        <g fontSize={15} fontWeight={800} fill="currentColor" pointerEvents="none">
          <text x={104} y={60} textAnchor="middle">A</text>
          <text x={256} y={60} textAnchor="middle">B</text>
          <text x={26} y={32}>ξ</text>
        </g>
        <g fontSize={17} fontWeight={800} fill="#1c1233" pointerEvents="none">
          {[
            [100, 140, 0],
            [180, 140, 1],
            [260, 140, 2],
            [48, 232, 3],
          ].map(([x, y, i]) => (
            <text key={i} x={x} y={y} textAnchor="middle" fill={on(bits[i]) ? "#1c1233" : "currentColor"} opacity={on(bits[i]) ? 1 : 0.7}>
              {n[i]}
            </text>
          ))}
        </g>
      </svg>
      <div className="m-graph-eq" style={{ fontSize: "1.15rem" }}>
        {mask === 0 ? "∅" : NOTATION[mask]}
      </div>
      <ul className="m-graph-notes">
        <li>{mask === 0 ? t.nothing : `${t.notation}: ${NOTATION[mask]}`}</li>
        <li>{t.count(sum)}</li>
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
      <p className="m-venn-counts-title">{t.counts}</p>
      <div className="m-graph-sliders">
        {names.map((label, i) => (
          <label key={i} className="m-graph-slider">
            <span className="m-graph-slider-top">
              <span>{label}</span>
              <b style={{ color: "var(--g1)" }}>{n[i]}</b>
            </span>
            <input type="range" min={0} max={12} step={1} value={n[i]} onChange={(e) => setN((s) => s.map((x, j) => (j === i ? Number(e.target.value) : x)))} aria-label={label} />
          </label>
        ))}
      </div>
    </>
  );
}

export default function NumberLab({ kind, lang = "en" }: NumberLabProps) {
  const t = T[lang];
  return (
    <figure className="m-graph" data-kind={kind}>
      <figcaption>{t.title[kind]}</figcaption>
      {kind === "inequality" && <InequalityLab t={t} />}
      {kind === "venn" && <VennLab t={t} />}
    </figure>
  );
}
