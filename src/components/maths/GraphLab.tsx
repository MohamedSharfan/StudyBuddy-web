"use client";

import { useId, useRef, useState } from "react";

/**
 * Interactive graphs for the Mathematics notes. A student changes a number (a slider, or by dragging the graph itself)
 * and sees the line or curve move at once. Placed into the notes by the content build (scripts/maths-widgets.mjs).
 *
 *  line      y = mx + c            drag the two handles; "Challenge" asks the student to match a hidden line
 *  parabola  y = ax² + bx + c      `free` says which numbers have a slider; the others stay as `init`
 *  pair      two lines             where they cross is the solution of the simultaneous equations
 */

type Lang = "en" | "ta";
export type GraphLabProps = {
  kind: "line" | "parabola" | "pair";
  lang?: Lang;
  free?: ("a" | "b" | "c")[];
  init?: Partial<Record<"a" | "b" | "c" | "m" | "m2" | "c2", number>>;
  /** What the textbook calls the constant of a parabola, e.g. "b" in y = ax² + b. */
  cName?: string;
};

const T = {
  en: {
    title: { line: "Try it: change the line", parabola: "Try it: change the curve", pair: "Try it: where do two lines meet?" },
    explore: "Explore",
    challenge: "Challenge",
    reset: "Reset",
    gradient: "Gradient m",
    intercept: "Intercept c",
    up: (n: string) => `For every 1 step to the right, the line goes UP ${n}.`,
    down: (n: string) => `For every 1 step to the right, the line goes DOWN ${n}.`,
    flat: "m = 0: the line is flat (horizontal).",
    cuts: (c: string) => `It cuts the y-axis at (0, ${c}).`,
    cutsX: (x: string) => `It cuts the x-axis at (${x}, 0).`,
    dragHint: "Drag the two gold dots, or use the sliders.",
    goal: "Make your solid line cover the dashed line.",
    solved: "Correct! Your line matches.",
    again: "New challenge",
    your: "Your line",
    opensUp: "Opens upwards (a > 0): the turning point is the lowest point.",
    opensDown: "Opens downwards (a < 0): the turning point is the highest point.",
    notCurve: "a = 0 gives a straight line, not a curve.",
    vertex: (p: string) => `Turning point: ${p}`,
    roots2: (a: string, b: string) => `Roots: x = ${a} and x = ${b}`,
    roots1: (a: string) => `One root: x = ${a} (the curve touches the x-axis)`,
    roots0: "No real roots: the curve never meets the x-axis.",
    yint: (c: string) => `Cuts the y-axis at (0, ${c}).`,
    line1: "Line 1",
    line2: "Line 2",
    cross: (x: string, y: string) => `The lines cross at (${x}, ${y}), so the solution is x = ${x}, y = ${y}.`,
    parallel: "Parallel lines never meet: no solution.",
    same: "The same line twice: infinitely many solutions.",
    outside: "The crossing point is off the screen.",
  },
  ta: {
    title: { line: "முயன்று பார்: கோட்டை மாற்று", parabola: "முயன்று பார்: வளைவை மாற்று", pair: "முயன்று பார்: இரு கோடுகள் எங்கே சந்திக்கின்றன?" },
    explore: "ஆராய்க",
    challenge: "சவால்",
    reset: "மீளமை",
    gradient: "படித்திறன் m",
    intercept: "வெட்டுத்துண்டு c",
    up: (n: string) => `வலப்பக்கம் 1 அலகு நகரும்போது கோடு ${n} அலகு மேலே செல்கிறது.`,
    down: (n: string) => `வலப்பக்கம் 1 அலகு நகரும்போது கோடு ${n} அலகு கீழே செல்கிறது.`,
    flat: "m = 0: கோடு கிடையாக உள்ளது.",
    cuts: (c: string) => `y அச்சை (0, ${c}) இல் வெட்டுகிறது.`,
    cutsX: (x: string) => `x அச்சை (${x}, 0) இல் வெட்டுகிறது.`,
    dragHint: "இரு தங்க நிறப் புள்ளிகளை இழுக்கவும், அல்லது நழுவிகளைப் பயன்படுத்தவும்.",
    goal: "உங்கள் கோடு, புள்ளிக்கோட்டின் மேல் பொருந்தும்படி அமைக்கவும்.",
    solved: "சரி! உங்கள் கோடு பொருந்துகிறது.",
    again: "புதிய சவால்",
    your: "உங்கள் கோடு",
    opensUp: "மேல்நோக்கித் திறக்கும் (a > 0): திருப்புமுனை மிகக் கீழான புள்ளி.",
    opensDown: "கீழ்நோக்கித் திறக்கும் (a < 0): திருப்புமுனை மிக உயரமான புள்ளி.",
    notCurve: "a = 0 எனின் அது நேர்கோடு, வளைவு அல்ல.",
    vertex: (p: string) => `திருப்புமுனை: ${p}`,
    roots2: (a: string, b: string) => `மூலங்கள்: x = ${a} மற்றும் x = ${b}`,
    roots1: (a: string) => `ஒரு மூலம்: x = ${a} (வளைவு x அச்சைத் தொடுகிறது)`,
    roots0: "மெய் மூலங்கள் இல்லை: வளைவு x அச்சைச் சந்திக்காது.",
    yint: (c: string) => `y அச்சை (0, ${c}) இல் வெட்டுகிறது.`,
    line1: "கோடு 1",
    line2: "கோடு 2",
    cross: (x: string, y: string) => `கோடுகள் (${x}, ${y}) இல் சந்திக்கின்றன; எனவே தீர்வு x = ${x}, y = ${y}.`,
    parallel: "சமாந்தரக் கோடுகள் சந்திக்காது: தீர்வு இல்லை.",
    same: "இரண்டும் ஒரே கோடு: முடிவில்லாத தீர்வுகள்.",
    outside: "சந்திக்கும் புள்ளி திரைக்கு வெளியே உள்ளது.",
  },
} as const;

const SIZE = 360;
const RANGE = 8; // the graph shows -8 … 8 on both axes
const U = SIZE / (2 * RANGE);
const C0 = SIZE / 2;
const sx = (x: number) => C0 + x * U;
const sy = (y: number) => C0 - y * U;

const round = (v: number) => Math.round(v * 100) / 100;
const num = (v: number) => String(round(v)).replace("-", "−");
const snap = (v: number, step = 0.5) => Math.round(v / step) * step;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function term(coef: number, variable: string, first: boolean) {
  if (coef === 0) return "";
  const abs = Math.abs(coef);
  const body = variable ? (abs === 1 ? variable : num(abs) + variable) : num(abs);
  if (first) return (coef < 0 ? "−" : "") + body;
  return (coef < 0 ? " − " : " + ") + body;
}
function equation(parts: [number, string][]) {
  let out = "";
  for (const [coef, v] of parts) out += term(coef, v, out === "");
  return "y = " + (out || "0");
}

function path(f: (x: number) => number) {
  let d = "";
  for (let i = 0; i <= 320; i++) {
    const x = -RANGE + (i * 2 * RANGE) / 320;
    const y = clamp(f(x), -60, 60);
    d += (i ? "L" : "M") + sx(x).toFixed(1) + " " + sy(y).toFixed(1);
  }
  return d;
}

function Slider({ label, value, min, max, step, onChange, tone }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; tone?: string }) {
  return (
    <label className="m-graph-slider">
      <span className="m-graph-slider-top">
        <span>{label}</span>
        <b style={tone ? { color: tone } : undefined}>{num(value)}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </label>
  );
}

function Axes({ clipId }: { clipId: string }) {
  const ticks = [-6, -4, -2, 2, 4, 6];
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={0} y={0} width={SIZE} height={SIZE} />
        </clipPath>
      </defs>
      {Array.from({ length: 2 * RANGE + 1 }, (_, i) => i - RANGE).map((n) => (
        <g key={n} opacity={0.13} stroke="currentColor" strokeWidth={1}>
          <line x1={sx(n)} y1={0} x2={sx(n)} y2={SIZE} />
          <line x1={0} y1={sy(n)} x2={SIZE} y2={sy(n)} />
        </g>
      ))}
      <g stroke="currentColor" strokeWidth={1.6} opacity={0.55}>
        <line x1={0} y1={C0} x2={SIZE} y2={C0} />
        <line x1={C0} y1={0} x2={C0} y2={SIZE} />
      </g>
      <g fontSize={10} fill="currentColor" opacity={0.7}>
        {ticks.map((n) => (
          <g key={n}>
            <text x={sx(n)} y={C0 + 13} textAnchor="middle">
              {num(n)}
            </text>
            <text x={C0 - 5} y={sy(n) + 3.5} textAnchor="end">
              {num(n)}
            </text>
          </g>
        ))}
        <text x={SIZE - 4} y={C0 - 6} textAnchor="end" fontStyle="italic">
          x
        </text>
        <text x={C0 + 6} y={12} fontStyle="italic">
          y
        </text>
      </g>
    </g>
  );
}

function Dot({ x, y, color, r = 5 }: { x: number; y: number; color: string; r?: number }) {
  if (Math.abs(x) > RANGE || Math.abs(y) > RANGE) return null;
  return <circle cx={sx(x)} cy={sy(y)} r={r} fill={color} stroke="var(--bg, #150f28)" strokeWidth={1.5} pointerEvents="none" />;
}

/* ───────── y = mx + c ───────── */
function LineLab({ t, init }: { t: (typeof T)[Lang]; init: GraphLabProps["init"] }) {
  const m0 = init?.m ?? 2;
  const c0 = init?.c ?? 1;
  const [m, setM] = useState(m0);
  const [c, setC] = useState(c0);
  const [mode, setMode] = useState<"explore" | "challenge">("explore");
  const [target, setTarget] = useState({ m: -1, c: 3 });
  const [drag, setDrag] = useState<"m" | "c" | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clip = useId();

  const solved = mode === "challenge" && m === target.m && c === target.c;
  const at = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width * SIZE - C0) / U, y: (C0 - ((e.clientY - r.top) / r.height) * SIZE) / U };
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = at(e);
    if (drag === "c") setC(clamp(snap(p.y), -4, 4));
    else setM(clamp(snap(p.y - c), -4, 4));
  };
  const newChallenge = () => {
    let nm = m;
    let nc = c;
    while ((nm === m && nc === c) || (nm === 0 && nc === 0)) {
      nm = Math.floor(Math.random() * 17 - 8) / 2;
      nc = Math.floor(Math.random() * 9 - 4);
    }
    setTarget({ m: nm, c: nc });
    setM(0);
    setC(0);
  };

  return (
    <>
      <div className="m-graph-tabs" role="tablist">
        {(["explore", "challenge"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={mode === k} data-on={mode === k} onClick={() => { setMode(k); if (k === "challenge") newChallenge(); else { setM(m0); setC(c0); } }}>
            {t[k]}
          </button>
        ))}
      </div>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} role="img" aria-label={equation([[m, "x"], [c, ""]])}>
        <Axes clipId={clip} />
        <g clipPath={`url(#${clip})`}>
          {mode === "challenge" && <path d={path((x) => target.m * x + target.c)} fill="none" stroke="var(--g2)" strokeWidth={3} strokeDasharray="7 6" />}
          <path d={path((x) => m * x + c)} fill="none" stroke="var(--g1)" strokeWidth={3.2} strokeLinecap="round" />
        </g>
        {mode === "explore" && (
          <g fontSize={11} fill="currentColor">
            <line x1={sx(0)} y1={sy(c)} x2={sx(1)} y2={sy(c)} stroke="var(--g2)" strokeWidth={2} strokeDasharray="4 3" />
            <line x1={sx(1)} y1={sy(c)} x2={sx(1)} y2={sy(c + m)} stroke="var(--g2)" strokeWidth={2} strokeDasharray="4 3" />
            <text x={sx(0.5)} y={sy(c) + (m >= 0 ? 14 : -6)} textAnchor="middle">1</text>
            {m !== 0 && <text x={sx(1) + 6} y={sy(c + m / 2) + 4}>{num(m)}</text>}
          </g>
        )}
        {/* handles: the intercept (moves c) and the point one step along (moves m) */}
        <g style={{ touchAction: "none", cursor: "grab" }}>
          <circle cx={sx(0)} cy={sy(c)} r={15} fill="transparent" onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag("c"); }} />
          <circle cx={sx(1)} cy={sy(c + m)} r={15} fill="transparent" onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag("m"); }} />
        </g>
        <Dot x={0} y={c} color="var(--g1)" r={6.5} />
        <Dot x={1} y={c + m} color="var(--g1)" r={6.5} />
      </svg>
      <div className="m-graph-eq">
        {mode === "challenge" ? t.your + ": " : ""}
        {equation([[m, "x"], [c, ""]])}
      </div>
      <div className="m-graph-sliders">
        <Slider label={t.gradient} value={m} min={-4} max={4} step={0.5} onChange={setM} tone="var(--g1)" />
        <Slider label={t.intercept} value={c} min={-4} max={4} step={0.5} onChange={setC} tone="var(--g1)" />
      </div>
      {mode === "explore" ? (
        <ul className="m-graph-notes">
          <li>{m > 0 ? t.up(num(m)) : m < 0 ? t.down(num(Math.abs(m))) : t.flat}</li>
          <li>{t.cuts(num(c))}</li>
          {m !== 0 && <li>{t.cutsX(num(-c / m))}</li>}
          <li className="m-graph-hint">{t.dragHint}</li>
        </ul>
      ) : (
        <div className="m-graph-challenge" data-solved={solved}>
          <span>{solved ? t.solved : t.goal}</span>
          <button onClick={newChallenge}>{t.again}</button>
        </div>
      )}
    </>
  );
}

/* ───────── y = ax² + bx + c ───────── */
function ParabolaLab({ t, free, init, cName }: { t: (typeof T)[Lang]; free: ("a" | "b" | "c")[]; init: GraphLabProps["init"]; cName: string }) {
  const start = { a: init?.a ?? 1, b: init?.b ?? 0, c: init?.c ?? 0 };
  const [v, setV] = useState(start);
  const clip = useId();
  const { a, b, c } = v;
  const set = (k: "a" | "b" | "c") => (x: number) => setV((s) => ({ ...s, [k]: x }));
  const f = (x: number) => a * x * x + b * x + c;
  const vx = a === 0 ? 0 : -b / (2 * a);
  const vy = f(vx);
  const disc = b * b - 4 * a * c;
  const roots = a === 0 ? [] : disc > 1e-9 ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)].sort((p, q) => p - q) : disc > -1e-9 ? [vx] : [];

  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={equation([[a, "x²"], [b, "x"], [c, ""]])}>
        <Axes clipId={clip} />
        <g clipPath={`url(#${clip})`}>
          {a !== 0 && <line x1={sx(vx)} y1={0} x2={sx(vx)} y2={SIZE} stroke="var(--g2)" strokeWidth={1.5} strokeDasharray="5 4" />}
          <path d={path(f)} fill="none" stroke="var(--g1)" strokeWidth={3.2} strokeLinecap="round" />
        </g>
        {a !== 0 && <Dot x={vx} y={vy} color="var(--g2)" r={6} />}
        {roots.map((r) => <Dot key={r} x={r} y={0} color="var(--g1)" r={5} />)}
        <Dot x={0} y={c} color="var(--g1)" r={4} />
      </svg>
      <div className="m-graph-eq">{equation([[a, "x²"], [b, "x"], [c, ""]])}</div>
      <div className="m-graph-sliders">
        {free.includes("a") && <Slider label="a" value={a} min={-3} max={3} step={0.25} onChange={set("a")} tone="var(--g1)" />}
        {free.includes("b") && <Slider label="b" value={b} min={-6} max={6} step={0.5} onChange={set("b")} tone="var(--g1)" />}
        {free.includes("c") && <Slider label={cName} value={c} min={-6} max={6} step={0.5} onChange={set("c")} tone="var(--g1)" />}
      </div>
      <ul className="m-graph-notes">
        <li>{a === 0 ? t.notCurve : a > 0 ? t.opensUp : t.opensDown}</li>
        {a !== 0 && <li>{t.vertex(`(${num(vx)}, ${num(vy)})`)}</li>}
        {a !== 0 && <li>{roots.length === 2 ? t.roots2(num(roots[0]), num(roots[1])) : roots.length === 1 ? t.roots1(num(roots[0])) : t.roots0}</li>}
        <li>{t.yint(num(c))}</li>
      </ul>
      <button className="m-graph-reset" onClick={() => setV(start)}>{t.reset}</button>
    </>
  );
}

/* ───────── two lines ───────── */
function PairLab({ t, init }: { t: (typeof T)[Lang]; init: GraphLabProps["init"] }) {
  const start = { m1: init?.m ?? 1, c1: init?.c ?? -1, m2: init?.m2 ?? -1, c2: init?.c2 ?? 3 };
  const [v, setV] = useState(start);
  const clip = useId();
  const set = (k: keyof typeof start) => (x: number) => setV((s) => ({ ...s, [k]: x }));
  const { m1, c1, m2, c2 } = v;
  const parallel = m1 === m2;
  const x = parallel ? 0 : (c2 - c1) / (m1 - m2);
  const y = m1 * x + c1;
  const inside = !parallel && Math.abs(x) <= RANGE && Math.abs(y) <= RANGE;

  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={`${equation([[m1, "x"], [c1, ""]])}; ${equation([[m2, "x"], [c2, ""]])}`}>
        <Axes clipId={clip} />
        <g clipPath={`url(#${clip})`}>
          <path d={path((p) => m1 * p + c1)} fill="none" stroke="var(--g1)" strokeWidth={3.2} strokeLinecap="round" />
          <path d={path((p) => m2 * p + c2)} fill="none" stroke="var(--g2)" strokeWidth={3.2} strokeLinecap="round" />
        </g>
        {inside && <Dot x={x} y={y} color="var(--g3)" r={7} />}
        {inside && (
          <text x={clamp(sx(x) + 10, 4, SIZE - 70)} y={clamp(sy(y) - 10, 14, SIZE - 4)} fontSize={11} fill="currentColor" fontWeight={700}>
            ({num(x)}, {num(y)})
          </text>
        )}
      </svg>
      <div className="m-graph-eq">
        <span style={{ color: "var(--g1)" }}>{equation([[m1, "x"], [c1, ""]])}</span>
        <span className="m-graph-sep">·</span>
        <span style={{ color: "var(--g2)" }}>{equation([[m2, "x"], [c2, ""]])}</span>
      </div>
      <div className="m-graph-sliders m-graph-sliders-4">
        <Slider label={`${t.line1}: m`} value={m1} min={-4} max={4} step={0.5} onChange={set("m1")} tone="var(--g1)" />
        <Slider label={`${t.line1}: c`} value={c1} min={-6} max={6} step={0.5} onChange={set("c1")} tone="var(--g1)" />
        <Slider label={`${t.line2}: m`} value={m2} min={-4} max={4} step={0.5} onChange={set("m2")} tone="var(--g2)" />
        <Slider label={`${t.line2}: c`} value={c2} min={-6} max={6} step={0.5} onChange={set("c2")} tone="var(--g2)" />
      </div>
      <ul className="m-graph-notes">
        <li>{parallel ? (c1 === c2 ? t.same : t.parallel) : inside ? t.cross(num(x), num(y)) : t.outside}</li>
      </ul>
      <button className="m-graph-reset" onClick={() => setV(start)}>{t.reset}</button>
    </>
  );
}

export default function GraphLab({ kind, lang = "en", free = ["a", "b", "c"], init, cName = "c" }: GraphLabProps) {
  const t = T[lang];
  return (
    <figure className="m-graph" data-kind={kind}>
      <figcaption>{t.title[kind]}</figcaption>
      {kind === "line" && <LineLab t={t} init={init} />}
      {kind === "parabola" && <ParabolaLab t={t} free={free} init={init} cName={cName} />}
      {kind === "pair" && <PairLab t={t} init={init} />}
    </figure>
  );
}
