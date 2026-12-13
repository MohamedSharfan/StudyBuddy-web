"use client";

import { useRef, useState } from "react";

/**
 * "Mark it" practice for the Mathematics notes, in the same spirit as map marking in History:
 * the student answers by touching the picture, then checks.
 *   point  plot the given point on a grid (tap where it is)
 *   angle  drag the arm to make the given angle
 */

type Lang = "en" | "ta";
export type MarkItProps = { kind: "mark"; mode: "point" | "angle"; lang?: Lang };

const T = {
  en: {
    title: { point: "Mark it: plot the point", angle: "Mark it: make the angle" },
    plot: (x: number, y: number) => `Plot the point (${x}, ${y})`,
    make: (a: number) => `Make an angle of ${a}°`,
    check: "Check",
    next: "New question",
    score: (n: number) => `Correct so far: ${n}`,
    right: "Correct! Well done.",
    wrongPoint: (x: number, y: number) => `Not quite: you marked (${x}, ${y}). Go along the x-axis first, then up or down. The ring shows the right place.`,
    wrongAngle: (a: number) => `Not quite: your angle is ${a}°. The dashed arm shows the right one.`,
    tapHint: "Tap the grid to place your point.",
    dragHint: "Drag the gold dot to turn the arm.",
    none: "Tap the grid first.",
    yours: (a: number) => `Your angle: ${a}°`,
  },
  ta: {
    title: { point: "குறி: புள்ளியைக் குறிக்கவும்", angle: "குறி: கோணத்தை அமைக்கவும்" },
    plot: (x: number, y: number) => `(${x}, ${y}) என்ற புள்ளியைக் குறிக்கவும்`,
    make: (a: number) => `${a}° கோணத்தை அமைக்கவும்`,
    check: "சரிபார்",
    next: "புதிய வினா",
    score: (n: number) => `இதுவரை சரி: ${n}`,
    right: "சரி! நன்று.",
    wrongPoint: (x: number, y: number) => `முற்றிலும் சரியல்ல: நீங்கள் குறித்தது (${x}, ${y}). முதலில் x அச்சு வழியே, பின்னர் மேலே அல்லது கீழே செல்லுங்கள். வட்டம் சரியான இடத்தைக் காட்டுகிறது.`,
    wrongAngle: (a: number) => `முற்றிலும் சரியல்ல: உங்கள் கோணம் ${a}°. புள்ளிக்கோடிட்ட கை சரியானதைக் காட்டுகிறது.`,
    tapHint: "புள்ளியை இட, கட்டத்தைத் தொடுங்கள்.",
    dragHint: "கையைத் திருப்ப, தங்க நிறப் புள்ளியை இழுக்கவும்.",
    none: "முதலில் கட்டத்தைத் தொடுங்கள்.",
    yours: (a: number) => `உங்கள் கோணம்: ${a}°`,
  },
} as const;

const SIZE = 360;
const f2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: number) => String(v).replace("-", "−");
const rnd = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo + 1)) + lo;

/* ───────── plot a point ───────── */
const R = 7; // the grid shows -7 … 7
const U = SIZE / (2 * R);
const gx = (x: number) => f2(SIZE / 2 + x * U);
const gy = (y: number) => f2(SIZE / 2 - y * U);

function PointMark({ t }: { t: (typeof T)[Lang] }) {
  const [target, setTarget] = useState<[number, number]>([3, -2]);
  const [mark, setMark] = useState<[number, number] | null>(null);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [score, setScore] = useState(0);
  const svg = useRef<SVGSVGElement>(null);

  const tap = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const x = Math.round((((e.clientX - r.left) / r.width) * SIZE - SIZE / 2) / U);
    const y = Math.round((SIZE / 2 - ((e.clientY - r.top) / r.height) * SIZE) / U);
    setMark([Math.max(-R, Math.min(R, x)), Math.max(-R, Math.min(R, y))]);
    setResult(null);
  };
  const check = () => {
    if (!mark) return;
    const ok = mark[0] === target[0] && mark[1] === target[1];
    setResult(ok ? "right" : "wrong");
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    let x = 0;
    let y = 0;
    while ((x === 0 && y === 0) || (x === target[0] && y === target[1])) {
      x = rnd(-6, 6);
      y = rnd(-6, 6);
    }
    setTarget([x, y]);
    setMark(null);
    setResult(null);
  };
  return (
    <>
      <p className="m-mark-q">{t.plot(target[0], target[1])}</p>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg m-mark-svg" onPointerDown={tap} role="img" aria-label={t.plot(target[0], target[1])}>
        {Array.from({ length: 2 * R + 1 }, (_, i) => i - R).map((n) => (
          <g key={n} stroke="currentColor" opacity={n === 0 ? 0.6 : 0.14} strokeWidth={n === 0 ? 1.8 : 1}>
            <line x1={gx(n)} y1={0} x2={gx(n)} y2={SIZE} />
            <line x1={0} y1={gy(n)} x2={SIZE} y2={gy(n)} />
          </g>
        ))}
        <g fontSize={10} fill="currentColor" opacity={0.7} pointerEvents="none">
          {[-6, -4, -2, 2, 4, 6].map((n) => (
            <g key={n}>
              <text x={gx(n)} y={SIZE / 2 + 13} textAnchor="middle">{num(n)}</text>
              <text x={SIZE / 2 - 5} y={gy(n) + 3.5} textAnchor="end">{num(n)}</text>
            </g>
          ))}
          <text x={SIZE - 6} y={SIZE / 2 - 6} textAnchor="end" fontStyle="italic">x</text>
          <text x={SIZE / 2 + 6} y={12} fontStyle="italic">y</text>
        </g>
        {result === "wrong" && <circle cx={gx(target[0])} cy={gy(target[1])} r={11} fill="none" stroke="var(--g3)" strokeWidth={3.5} strokeDasharray="5 3" pointerEvents="none" />}
        {mark && <circle cx={gx(mark[0])} cy={gy(mark[1])} r={7} fill={result === "right" ? "var(--g3)" : "var(--g1)"} stroke="var(--bg, #150f28)" strokeWidth={1.8} pointerEvents="none" />}
      </svg>
      <div className="m-steps-bar" style={{ alignItems: "center" }}>
        <button className="m-steps-next" onClick={check} disabled={!mark}>{t.check}</button>
        <button className="m-steps-all" onClick={next}>{t.next}</button>
        <span className="m-mark-score">{t.score(score)}</span>
      </div>
      <p className="m-mark-result" data-result={result ?? ""} aria-live="polite">
        {result === "right" ? t.right : result === "wrong" && mark ? t.wrongPoint(mark[0], mark[1]) : mark ? "" : t.tapHint}
      </p>
    </>
  );
}

/* ───────── make an angle ───────── */
const V = [60, 290] as const;
const L = 250;

function AngleMark({ t }: { t: (typeof T)[Lang] }) {
  const [target, setTarget] = useState(70);
  const [angle, setAngle] = useState(40);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [score, setScore] = useState(0);
  const [drag, setDrag] = useState(false);
  const svg = useRef<SVGSVGElement>(null);

  const end = (deg: number) => [f2(V[0] + L * Math.cos((deg * Math.PI) / 180)), f2(V[1] - L * Math.sin((deg * Math.PI) / 180))];
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * SIZE - V[0];
    const y = V[1] - ((e.clientY - r.top) / r.height) * SIZE;
    const deg = (Math.atan2(y, x) * 180) / Math.PI;
    setAngle(Math.max(5, Math.min(175, Math.round(deg / 5) * 5)));
    setResult(null);
  };
  const check = () => {
    const ok = Math.abs(angle - target) <= 3;
    setResult(ok ? "right" : "wrong");
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    let a = target;
    while (a === target) a = rnd(2, 34) * 5;
    setTarget(a);
    setAngle(40);
    setResult(null);
  };
  const [ex, ey] = end(angle);
  const [tx, ty] = end(target);
  const arc = (deg: number, r: number) => `M${V[0] + r} ${V[1]} A${r} ${r} 0 ${deg > 180 ? 1 : 0} 0 ${f2(V[0] + r * Math.cos((deg * Math.PI) / 180))} ${f2(V[1] - r * Math.sin((deg * Math.PI) / 180))}`;
  return (
    <>
      <p className="m-mark-q">{t.make(target)}</p>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg m-mark-svg" style={{ touchAction: "none" }} onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerLeave={() => setDrag(false)} role="img" aria-label={t.make(target)}>
        <line x1={V[0]} y1={V[1]} x2={V[0] + L} y2={V[1]} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
        {result === "wrong" && <line x1={V[0]} y1={V[1]} x2={tx} y2={ty} stroke="var(--g3)" strokeWidth={3.5} strokeDasharray="7 5" strokeLinecap="round" />}
        <line x1={V[0]} y1={V[1]} x2={ex} y2={ey} stroke="var(--g1)" strokeWidth={4} strokeLinecap="round" />
        <path d={arc(angle, 46)} fill="none" stroke="var(--g1)" strokeWidth={2.4} />
        {result && (
          <text x={f2(V[0] + 74 * Math.cos((angle * Math.PI) / 360))} y={f2(V[1] - 74 * Math.sin((angle * Math.PI) / 360))} fontSize={14} fontWeight={800} fill="var(--g1)" textAnchor="middle">
            {angle}°
          </text>
        )}
        <circle cx={V[0]} cy={V[1]} r={5} fill="currentColor" />
        <g style={{ cursor: "grab" }}>
          <circle cx={ex} cy={ey} r={18} fill="transparent" onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(true); }} />
          <circle cx={ex} cy={ey} r={8} fill="var(--g1)" stroke="var(--bg, #150f28)" strokeWidth={1.8} pointerEvents="none" />
        </g>
      </svg>
      <div className="m-steps-bar" style={{ alignItems: "center" }}>
        <button className="m-steps-next" onClick={check}>{t.check}</button>
        <button className="m-steps-all" onClick={next}>{t.next}</button>
        <span className="m-mark-score">{t.score(score)}</span>
      </div>
      <p className="m-mark-result" data-result={result ?? ""} aria-live="polite">
        {result === "right" ? t.right : result === "wrong" ? t.wrongAngle(angle) : t.dragHint}
      </p>
    </>
  );
}

export default function MarkIt({ mode, lang = "en" }: MarkItProps) {
  const t = T[lang];
  return (
    <figure className="m-graph" data-kind="mark">
      <figcaption>{t.title[mode]}</figcaption>
      {mode === "point" ? <PointMark t={t} /> : <AngleMark t={t} />}
    </figure>
  );
}
