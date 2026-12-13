"use client";

import { useRef, useState } from "react";

/**
 * Draggable geometry for the Mathematics notes (placed by the content build, see scripts/maths-widgets.mjs):
 *   triangle  drag the corners: the three angles always add up to 180°, and the exterior angle is shown
 *   circle    mode "centre"      angle at the centre = 2 × angle on the circle
 *             mode "semicircle"  the angle in a semicircle is always 90°
 *             mode "cyclic"      opposite angles of a cyclic quadrilateral add up to 180°
 *   trig      a right-angled triangle: drag the angle and watch sin, cos and tan
 */

type Lang = "en" | "ta";
export type GeoLabProps = { kind: "triangle" | "circle" | "trig" | "pythagoras" | "similar"; mode?: "centre" | "semicircle" | "cyclic"; lang?: Lang };

const T = {
  en: {
    triangle: "Try it: drag the corners of the triangle",
    centre: "Try it: drag the points around the circle",
    semicircle: "Try it: drag the point P around the circle",
    cyclic: "Try it: drag the four corners around the circle",
    trig: "Try it: drag the angle and watch the ratios",
    hint: "Drag the gold dots.",
    angleSum: (a: number, b: number, c: number) => `${a}° + ${b}° + ${c}° = 180°`,
    sumNote: "However you move the corners, the three angles add up to 180°.",
    exterior: "Show the exterior angle at B",
    extText: (e: number, a: number, c: number) => `Exterior angle at B = ${e}° = ${a}° + ${c}° (the two interior opposite angles)`,
    line: "The three points are in a straight line: there is no triangle.",
    onCircle: (x: number) => `Angle on the circle (APB) = ${x}°`,
    atCentre: (y: number, x: number, reflex: boolean) => `Angle at the centre (AOB) = ${y}° = 2 × ${x}°${reflex ? " (reflex angle)" : ""}`,
    centreNote: "The angle at the centre is always twice the angle on the circle, standing on the same arc.",
    semi: "AB is a diameter, so the angle in a semicircle (APB) is always 90°.",
    semiNote: "Move P anywhere on the circle (except A and B): it never changes.",
    opp: (a: string, b: string, s: number) => `${a} + ${b} = ${s}°`,
    cyclicNote: "Opposite angles of a cyclic quadrilateral add up to 180°.",
    sides: { opp: "opposite", adj: "adjacent", hyp: "hypotenuse" },
    angle: "Angle θ",
    ratio: (name: string, a: string, b: string, x: number, y: number, v: string) => `${name} θ = ${a} ÷ ${b} = ${x} ÷ ${y} = ${v}`,
    trigNote: "The ratios depend only on the angle, not on how big the triangle is.",
    pythagoras: "Try it: change the two shorter sides",
    similar: "Try it: enlarge or shrink the triangle",
    sideA: "Side a",
    sideB: "Side b",
    pyth1: (a: number, b: number, a2: number, b2: number, sum: number) => `a² + b² = ${a}² + ${b}² = ${a2} + ${b2} = ${sum}`,
    pyth2: (sum: number, c: string) => `c² = ${sum}, so c = √${sum} = ${c}`,
    pythSquares: (sum: number, a2: number, b2: number) => `Area of the square on the longest side (${sum}) = the two other squares together (${a2} + ${b2})`,
    triple: "A Pythagorean triple: all three sides are whole numbers!",
    scale: "Scale factor k",
    simRatio: (k: string) => `Every side of the big triangle ÷ the matching side of the small one = ${k}`,
    simSides: (a: string, b: string, c: string) => `Sides of the big triangle: ${a}, ${b}, ${c}`,
    simNote: "The angles stay the same and all three sides are in the same ratio: the triangles are similar.",
    sin: "sin",
    cos: "cos",
    tan: "tan",
  },
  ta: {
    triangle: "முயன்று பார்: முக்கோணியின் மூலைகளை இழுக்கவும்",
    centre: "முயன்று பார்: புள்ளிகளை வட்டத்தின் மீது இழுக்கவும்",
    semicircle: "முயன்று பார்: P புள்ளியை வட்டத்தின் மீது இழுக்கவும்",
    cyclic: "முயன்று பார்: நான்கு மூலைகளையும் வட்டத்தின் மீது இழுக்கவும்",
    trig: "முயன்று பார்: கோணத்தை இழுத்து விகிதங்களைப் பார்க்கவும்",
    hint: "தங்க நிறப் புள்ளிகளை இழுக்கவும்.",
    angleSum: (a: number, b: number, c: number) => `${a}° + ${b}° + ${c}° = 180°`,
    sumNote: "மூலைகளை எவ்வாறு நகர்த்தினாலும் மூன்று கோணங்களின் கூட்டுத்தொகை 180° ஆகும்.",
    exterior: "B இல் புறக்கோணத்தைக் காட்டுக",
    extText: (e: number, a: number, c: number) => `B இல் புறக்கோணம் = ${e}° = ${a}° + ${c}° (அதற்கு எதிரான இரு அகக்கோணங்கள்)`,
    line: "மூன்று புள்ளிகளும் ஒரே நேர்கோட்டில் உள்ளன: முக்கோணி இல்லை.",
    onCircle: (x: number) => `பரிதிக் கோணம் (APB) = ${x}°`,
    atCentre: (y: number, x: number, reflex: boolean) => `மையக் கோணம் (AOB) = ${y}° = 2 × ${x}°${reflex ? " (பின்வளை கோணம்)" : ""}`,
    centreNote: "ஒரே வில்லினால் எதிரமைக்கப்படும் மையக் கோணம் எப்போதும் பரிதிக் கோணத்தின் இரு மடங்காகும்.",
    semi: "AB ஒரு விட்டம்; எனவே அரைவட்டத்திலுள்ள கோணம் (APB) எப்போதும் 90° ஆகும்.",
    semiNote: "P ஐ வட்டத்தின் மீது எங்கு நகர்த்தினாலும் (A, B தவிர) இது மாறாது.",
    opp: (a: string, b: string, s: number) => `${a} + ${b} = ${s}°`,
    cyclicNote: "வட்ட நாற்பக்கலின் எதிர்க் கோணங்களின் கூட்டுத்தொகை 180° ஆகும்.",
    sides: { opp: "எதிர்ப்பக்கம்", adj: "அயற்பக்கம்", hyp: "செம்பக்கம்" },
    angle: "கோணம் θ",
    ratio: (name: string, a: string, b: string, x: number, y: number, v: string) => `${name} θ = ${a} ÷ ${b} = ${x} ÷ ${y} = ${v}`,
    trigNote: "விகிதங்கள் கோணத்தில் மட்டுமே தங்கியுள்ளன; முக்கோணியின் பருமனில் அல்ல.",
    pythagoras: "முயன்று பார்: சிறிய இரு பக்கங்களை மாற்று",
    similar: "முயன்று பார்: முக்கோணியைப் பெருக்கு அல்லது சிறிதாக்கு",
    sideA: "பக்கம் a",
    sideB: "பக்கம் b",
    pyth1: (a: number, b: number, a2: number, b2: number, sum: number) => `a² + b² = ${a}² + ${b}² = ${a2} + ${b2} = ${sum}`,
    pyth2: (sum: number, c: string) => `c² = ${sum}; எனவே c = √${sum} = ${c}`,
    pythSquares: (sum: number, a2: number, b2: number) => `நீளமான பக்கத்தின் மீதுள்ள சதுரத்தின் பரப்பளவு (${sum}) = மற்றைய இரு சதுரங்களின் கூட்டுத்தொகை (${a2} + ${b2})`,
    triple: "பைதகரசு மும்மை: மூன்று பக்கங்களும் முழு எண்கள்!",
    scale: "அளவுத்திட்டக் காரணி k",
    simRatio: (k: string) => `பெரிய முக்கோணியின் ஒவ்வொரு பக்கம் ÷ சிறிய முக்கோணியின் ஒத்த பக்கம் = ${k}`,
    simSides: (a: string, b: string, c: string) => `பெரிய முக்கோணியின் பக்கங்கள்: ${a}, ${b}, ${c}`,
    simNote: "கோணங்கள் மாறாது; மூன்று பக்கங்களும் ஒரே விகிதத்தில் உள்ளன: முக்கோணிகள் வடிவொத்தவை.",
    sin: "sin",
    cos: "cos",
    tan: "tan",
  },
} as const;

const SIZE = 360;
const U = 22.5; // pixels per unit
const C0 = SIZE / 2;
// Drawn numbers are rounded so the server and the browser print exactly the same text (cos/sin differ in the last digits).
const f2 = (n: number) => Math.round(n * 100) / 100;
const sx = (x: number) => f2(C0 + x * U);
const sy = (y: number) => f2(C0 - y * U);
type P = [number, number];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const deg = (rad: number) => (rad * 180) / Math.PI;
const norm = (d: number) => ((d % 360) + 360) % 360;
const onCircle = (d: number, R = 6): P => [Math.round(R * Math.cos((d * Math.PI) / 180) * 1e4) / 1e4, Math.round(R * Math.sin((d * Math.PI) / 180) * 1e4) / 1e4];

/** The angle QPR at P, in degrees. */
function angleAt(p: P, q: P, r: P) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const b = Math.atan2(r[1] - p[1], r[0] - p[0]);
  let d = Math.abs(deg(a - b));
  if (d > 180) d = 360 - d;
  return d;
}

/** Whole-degree angles that still add up to the exact total. */
function wholeAngles(a: number[], total: number) {
  const base = a.map(Math.floor);
  let left = Math.round(total - base.reduce((s, v) => s + v, 0));
  const order = a.map((v, i) => [v - Math.floor(v), i]).sort((x, y) => y[0] - x[0]);
  for (const [, i] of order) if (left-- > 0) base[i]++;
  return base;
}

/** A small arc at corner p between the directions to q and r (screen pixels), with its label. */
function Corner({ p, q, r, text, color = "var(--g1)" }: { p: P; q: P; r: P; text: string; color?: string }) {
  const P0 = [sx(p[0]), sy(p[1])];
  const unit = (t: P) => {
    const dx = sx(t[0]) - P0[0];
    const dy = sy(t[1]) - P0[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  const u = unit(q);
  const v = unit(r);
  const rad = 20;
  const cross = u[0] * v[1] - u[1] * v[0];
  const bis = [u[0] + v[0], u[1] + v[1]];
  const bl = Math.hypot(bis[0], bis[1]);
  const b = bl < 0.05 ? [-u[1], u[0]] : [bis[0] / bl, bis[1] / bl];
  return (
    <g pointerEvents="none">
      <path d={`M${f2(P0[0] + u[0] * rad)} ${f2(P0[1] + u[1] * rad)} A${rad} ${rad} 0 0 ${cross > 0 ? 1 : 0} ${f2(P0[0] + v[0] * rad)} ${f2(P0[1] + v[1] * rad)}`} fill="none" stroke={color} strokeWidth={2.2} />
      <text x={f2(P0[0] + b[0] * 40)} y={f2(P0[1] + b[1] * 40 + 4)} textAnchor="middle" fontSize={12} fontWeight={800} fill={color}>
        {text}
      </text>
    </g>
  );
}

function Label({ p, text, dx = 0, dy = 0 }: { p: P; text: string; dx?: number; dy?: number }) {
  return (
    <text x={sx(p[0]) + dx} y={sy(p[1]) + dy} textAnchor="middle" fontSize={13} fontWeight={800} fill="currentColor" pointerEvents="none">
      {text}
    </text>
  );
}

function Handle({ p, onDown }: { p: P; onDown: (e: React.PointerEvent) => void }) {
  return (
    <g style={{ touchAction: "none", cursor: "grab" }}>
      <circle cx={sx(p[0])} cy={sy(p[1])} r={17} fill="transparent" onPointerDown={onDown} />
      <circle cx={sx(p[0])} cy={sy(p[1])} r={6.5} fill="var(--g1)" stroke="var(--bg, #150f28)" strokeWidth={1.5} pointerEvents="none" />
    </g>
  );
}

function useStage() {
  const svg = useRef<SVGSVGElement>(null);
  const at = (e: React.PointerEvent): P => {
    const r = svg.current!.getBoundingClientRect();
    return [(((e.clientX - r.left) / r.width) * SIZE - C0) / U, (C0 - ((e.clientY - r.top) / r.height) * SIZE) / U];
  };
  const grab = (set: () => void) => (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    set();
  };
  return { svg, at, grab };
}

/* ───────── triangle ───────── */
function TriangleLab({ t }: { t: (typeof T)[Lang] }) {
  const [pts, setPts] = useState<P[]>([[-5, -3], [5, -3], [1, 5]]);
  const [ext, setExt] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const { svg, at, grab } = useStage();
  const [A, B, C] = pts;
  const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
  const ok = area > 0.6;
  const raw = [angleAt(A, B, C), angleAt(B, C, A), angleAt(C, A, B)];
  const [a, b, c] = ok ? wholeAngles(raw, 180) : [0, 0, 0];
  const extension: P = [B[0] + (B[0] - A[0]) * 0.35, B[1] + (B[1] - A[1]) * 0.35];

  return (
    <>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" onPointerMove={(e) => { if (drag !== null) { const p = at(e); setPts((s) => s.map((v, i) => (i === drag ? [clamp(Math.round(p[0] * 4) / 4, -7, 7), clamp(Math.round(p[1] * 4) / 4, -7, 7)] : v))); } }} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} role="img" aria-label={t.angleSum(a, b, c)}>
        <polygon points={pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")} fill="var(--g2)" fillOpacity={0.14} stroke="var(--g2)" strokeWidth={2.8} strokeLinejoin="round" />
        {ext && ok && <line x1={sx(B[0])} y1={sy(B[1])} x2={sx(extension[0])} y2={sy(extension[1])} stroke="var(--g3)" strokeWidth={2.6} strokeDasharray="5 4" />}
        {ok && (
          <>
            <Corner p={A} q={B} r={C} text={`${a}°`} />
            <Corner p={B} q={C} r={A} text={`${b}°`} />
            <Corner p={C} q={A} r={B} text={`${c}°`} />
            {ext && <Corner p={B} q={extension} r={C} text={`${180 - b}°`} color="var(--g3)" />}
          </>
        )}
        <Label p={A} text="A" dx={-12} dy={16} />
        <Label p={B} text="B" dx={12} dy={16} />
        <Label p={C} text="C" dy={-14} />
        {pts.map((p, i) => <Handle key={i} p={p} onDown={grab(() => setDrag(i))} />)}
      </svg>
      <div className="m-graph-eq">{ok ? t.angleSum(a, b, c) : t.line}</div>
      <label className="m-geo-check">
        <input type="checkbox" checked={ext} onChange={(e) => setExt(e.target.checked)} /> {t.exterior}
      </label>
      <ul className="m-graph-notes">
        {ext && ok && <li>{t.extText(180 - b, a, c)}</li>}
        <li>{t.sumNote}</li>
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
    </>
  );
}

/* ───────── circle theorems ───────── */
function CircleLab({ t, mode }: { t: (typeof T)[Lang]; mode: "centre" | "semicircle" | "cyclic" }) {
  const start = mode === "centre" ? [210, 330, 80] : mode === "semicircle" ? [180, 0, 70] : [100, 200, 290, 20];
  const [angs, setAngs] = useState<number[]>(start);
  const [drag, setDrag] = useState<number | null>(null);
  const { svg, at, grab } = useStage();
  const O: P = [0, 0];
  const pts = angs.map((d) => onCircle(d));
  const movable = (i: number) => (mode === "semicircle" ? i === 2 : true);
  const onMove = (e: React.PointerEvent) => {
    if (drag === null) return;
    const p = at(e);
    setAngs((s) => s.map((d, i) => (i === drag ? norm(Math.round(deg(Math.atan2(p[1], p[0])))) : d)));
  };

  let body: React.ReactNode = null;
  let lines: string[] = [];
  let note = "";
  if (mode === "centre" || mode === "semicircle") {
    const [A, B, Pp] = pts;
    const x = mode === "semicircle" ? 90 : angleAt(Pp, A, B);
    const xs = Math.round(x);
    // the arc AB that does not contain P
    const [a, b, p] = angs;
    const span = norm(b - a);
    const pIn = norm(p - a) < span;
    const from = pIn ? b : a;
    const len = pIn ? 360 - span : span;
    const arc = Array.from({ length: 41 }, (_, k) => onCircle(from + (len * k) / 40)).map((q, k) => `${k ? "L" : "M"}${sx(q[0])} ${sy(q[1])}`).join("");
    body = (
      <>
        <path d={arc} fill="none" stroke="var(--g3)" strokeWidth={5} strokeLinecap="round" opacity={0.9} />
        {mode === "centre" && <polyline points={`${sx(A[0])},${sy(A[1])} ${sx(O[0])},${sy(O[1])} ${sx(B[0])},${sy(B[1])}`} fill="none" stroke="var(--g3)" strokeWidth={2.2} />}
        <polyline points={`${sx(A[0])},${sy(A[1])} ${sx(Pp[0])},${sy(Pp[1])} ${sx(B[0])},${sy(B[1])}`} fill="none" stroke="var(--g1)" strokeWidth={2.6} />
        {mode === "semicircle" && <line x1={sx(A[0])} y1={sy(A[1])} x2={sx(B[0])} y2={sy(B[1])} stroke="var(--g2)" strokeWidth={2.6} />}
        <Corner p={Pp} q={A} r={B} text={`${xs}°`} />
        {mode === "centre" && <Corner p={O} q={A} r={B} text={`${Math.round(Math.min(2 * x, 360 - 2 * x))}°`} color="var(--g3)" />}
        <Label p={A} text="A" dx={-14} dy={5} />
        <Label p={B} text="B" dx={14} dy={5} />
        <Label p={Pp} text="P" dx={0} dy={Pp[1] >= 0 ? -13 : 22} />
        <Label p={O} text="O" dx={10} dy={-9} />
      </>
    );
    if (mode === "centre") {
      lines = [t.onCircle(xs), t.atCentre(Math.round(2 * x), xs, 2 * x > 180)];
      note = t.centreNote;
    } else {
      lines = [t.semi];
      note = t.semiNote;
    }
  } else {
    const order = angs.map((d, i) => [d, i]).sort((m, n) => m[0] - n[0]).map(([, i]) => i);
    const q = order.map((i) => pts[i]);
    const names = ["A", "B", "C", "D"];
    const interior = q.map((v, i) => angleAt(v, q[(i + 3) % 4], q[(i + 1) % 4]));
    // A + C and B + D are 180° (whole numbers that still add up)
    const [ia, ic] = wholeAngles([interior[0], interior[2]], 180);
    const [ib, id] = wholeAngles([interior[1], interior[3]], 180);
    const shown = [ia, ib, ic, id];
    body = (
      <>
        <polygon points={q.map((v) => `${sx(v[0])},${sy(v[1])}`).join(" ")} fill="var(--g2)" fillOpacity={0.14} stroke="var(--g2)" strokeWidth={2.6} strokeLinejoin="round" />
        {q.map((v, i) => <Corner key={i} p={v} q={q[(i + 3) % 4]} r={q[(i + 1) % 4]} text={`${shown[i]}°`} color={i % 2 ? "var(--g3)" : "var(--g1)"} />)}
        {q.map((v, i) => <Label key={i} p={v} text={names[i]} dx={f2(v[0] * 4)} dy={f2(v[1] > 0 ? -v[1] * 4 - 6 : -v[1] * 4 + 20)} />)}
      </>
    );
    lines = [t.opp("A", "C", ia + ic), t.opp("B", "D", ib + id)];
    note = t.cyclicNote;
  }

  return (
    <>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} role="img" aria-label={lines.join("; ")}>
        <circle cx={sx(0)} cy={sy(0)} r={6 * U} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={2} />
        {body}
        {pts.map((p, i) => (movable(i) ? <Handle key={i} p={p} onDown={grab(() => setDrag(i))} /> : null))}
      </svg>
      <div className="m-graph-eq" style={{ fontSize: "1.05rem" }}>{lines.map((l) => <div key={l}>{l}</div>)}</div>
      <ul className="m-graph-notes">
        <li>{note}</li>
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
    </>
  );
}

/* ───────── trigonometric ratios ───────── */
function TrigLab({ t }: { t: (typeof T)[Lang] }) {
  const [theta, setTheta] = useState(35);
  const [drag, setDrag] = useState(false);
  const { svg, at, grab } = useStage();
  const H = 12;
  const A: P = [-6, -4];
  const rad = (theta * Math.PI) / 180;
  const adj = H * Math.cos(rad);
  const opp = H * Math.sin(rad);
  const B: P = [A[0] + adj, A[1]];
  const Cc: P = [B[0], A[1] + opp];
  const sq = 12;
  const s = r2(Math.sin(rad));
  const c = r2(Math.cos(rad));
  const tn = r2(Math.tan(rad));
  return (
    <>
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" onPointerMove={(e) => { if (drag) { const p = at(e); setTheta(clamp(Math.round(deg(Math.atan2(p[1] - A[1], p[0] - A[0]))), 5, 85)); } }} onPointerUp={() => setDrag(false)} onPointerLeave={() => setDrag(false)} role="img" aria-label={`θ = ${theta}°`}>
        <polygon points={`${sx(A[0])},${sy(A[1])} ${sx(B[0])},${sy(B[1])} ${sx(Cc[0])},${sy(Cc[1])}`} fill="var(--g2)" fillOpacity={0.14} stroke="var(--g2)" strokeWidth={2.8} strokeLinejoin="round" />
        <path d={`M${sx(B[0]) - sq} ${sy(B[1])} v${-sq} h${sq}`} fill="none" stroke="currentColor" strokeWidth={1.6} opacity={0.8} />
        <Corner p={A} q={B} r={Cc} text={`${theta}°`} />
        <text x={f2((sx(A[0]) + sx(B[0])) / 2)} y={sy(A[1]) + 18} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--g3)">{t.sides.adj} {r1(adj)}</text>
        <text x={sx(B[0]) + 8} y={f2((sy(B[1]) + sy(Cc[1])) / 2)} fontSize={12} fontWeight={700} fill="var(--g1)">{t.sides.opp} {r1(opp)}</text>
        <text x={f2((sx(A[0]) + sx(Cc[0])) / 2 - 8)} y={f2((sy(A[1]) + sy(Cc[1])) / 2 - 8)} textAnchor="end" fontSize={12} fontWeight={700} fill="currentColor">{t.sides.hyp} {H}</text>
        <Handle p={Cc} onDown={grab(() => setDrag(true))} />
      </svg>
      <div className="m-graph-sliders">
        <label className="m-graph-slider">
          <span className="m-graph-slider-top">
            <span>{t.angle}</span>
            <b style={{ color: "var(--g1)" }}>{theta}°</b>
          </span>
          <input type="range" min={5} max={85} step={1} value={theta} onChange={(e) => setTheta(Number(e.target.value))} aria-label={t.angle} />
        </label>
        <div className="m-geo-presets">
          {[30, 45, 60].map((d) => (
            <button key={d} className="m-graph-reset" onClick={() => setTheta(d)}>{d}°</button>
          ))}
        </div>
      </div>
      <ul className="m-graph-notes">
        <li>{t.ratio(t.sin, t.sides.opp, t.sides.hyp, r1(opp), H, String(s))}</li>
        <li>{t.ratio(t.cos, t.sides.adj, t.sides.hyp, r1(adj), H, String(c))}</li>
        <li>{t.ratio(t.tan, t.sides.opp, t.sides.adj, r1(opp), r1(adj), String(tn))}</li>
        <li>{t.trigNote}</li>
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
    </>
  );
}

/* ───────── Pythagoras' theorem ───────── */
function PythagorasLab({ t }: { t: (typeof T)[Lang] }) {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const s = 14;
  const cx = 120;
  const cy = 230;
  const A: P = [cx + a * s, cy]; // end of side a
  const C: P = [cx, cy - b * s]; // end of side b
  const n: P = [b * s, -a * s]; // outward from the hypotenuse
  const sum = a * a + b * b;
  const c = Math.sqrt(sum);
  const whole = Number.isInteger(c);
  const pt = (q: P) => `${f2(q[0])},${f2(q[1])}`;
  const sq = (pts: P[], fill: string) => <polygon points={pts.map(pt).join(" ")} fill={fill} fillOpacity={0.4} stroke={fill} strokeWidth={2} />;
  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={t.pyth1(a, b, a * a, b * b, sum)}>
        {sq([[cx, cy], [cx + a * s, cy], [cx + a * s, cy + a * s], [cx, cy + a * s]], "#34d399")}
        {sq([[cx, cy], [cx - b * s, cy], [cx - b * s, cy - b * s], [cx, cy - b * s]], "#fbbf24")}
        {sq([A, C, [C[0] + n[0], C[1] + n[1]], [A[0] + n[0], A[1] + n[1]]], "#a78bfa")}
        <polygon points={`${pt([cx, cy])} ${pt(A)} ${pt(C)}`} fill="currentColor" fillOpacity={0.12} stroke="currentColor" strokeWidth={2.6} strokeLinejoin="round" />
        <path d={`M${cx + 12} ${cy} v-12 h-12`} fill="none" stroke="currentColor" strokeWidth={1.6} />
        <g fontSize={13} fontWeight={800} fill="currentColor" textAnchor="middle">
          <text x={f2(cx + (a * s) / 2)} y={f2(cy + (a * s) / 2 + 5)}>{`a² = ${a * a}`}</text>
          <text x={f2(cx - (b * s) / 2)} y={f2(cy - (b * s) / 2 + 5)}>{`b² = ${b * b}`}</text>
          <text x={f2((A[0] + C[0] + n[0]) / 2)} y={f2((A[1] + C[1] + n[1]) / 2 + 5)}>{`c² = ${sum}`}</text>
          <text x={f2(cx + (a * s) / 2)} y={cy - 7}>a</text>
          <text x={cx + 9} y={f2(cy - (b * s) / 2)}>b</text>
        </g>
      </svg>
      <div className="m-graph-sliders">
        {([["a", a, setA, t.sideA], ["b", b, setB, t.sideB]] as const).map(([k, v, set, label]) => (
          <label key={k} className="m-graph-slider">
            <span className="m-graph-slider-top">
              <span>{label}</span>
              <b style={{ color: "var(--g1)" }}>{v}</b>
            </span>
            <input type="range" min={1} max={8} step={1} value={v} onChange={(e) => set(Number(e.target.value))} aria-label={label} />
          </label>
        ))}
      </div>
      <div className="m-geo-presets">
        {[[3, 4], [6, 8]].map(([x, y]) => (
          <button key={x} className="m-graph-reset" onClick={() => { setA(x); setB(y); }}>{`${x}, ${y}, ${Math.hypot(x, y)}`}</button>
        ))}
      </div>
      <ul className="m-graph-notes">
        <li>{t.pyth1(a, b, a * a, b * b, sum)}</li>
        <li>{t.pyth2(sum, whole ? String(c) : String(r2(c)))}</li>
        <li>{t.pythSquares(sum, a * a, b * b)}</li>
        {whole && <li className="m-graph-ok">{t.triple}</li>}
      </ul>
    </>
  );
}

/* ───────── similar triangles ───────── */
function SimilarLab({ t }: { t: (typeof T)[Lang] }) {
  const [k, setK] = useState(1.5);
  const u = 40;
  const cx = 24;
  const cy = 320;
  const tri = (m: number) => `${cx},${cy} ${f2(cx + 4 * u * m)},${cy} ${cx},${f2(cy - 3 * u * m)}`;
  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={t.simRatio(String(k))}>
        <polygon points={tri(k)} fill="var(--g1)" fillOpacity={0.14} stroke="var(--g1)" strokeWidth={3} strokeLinejoin="round" strokeDasharray={k === 1 ? undefined : "8 5"} />
        <polygon points={tri(1)} fill="var(--g2)" fillOpacity={0.3} stroke="var(--g2)" strokeWidth={3} strokeLinejoin="round" />
        <path d={`M${cx + 12} ${cy} v-12 h-12`} fill="none" stroke="currentColor" strokeWidth={1.6} />
        <g fontSize={12} fontWeight={800} textAnchor="middle">
          <text x={f2(cx + 2 * u)} y={cy + 16} fill="var(--g2)">4</text>
          <text x={cx + 14} y={f2(cy - 1.5 * u)} fill="var(--g2)">3</text>
          <text x={f2(cx + 2 * u * k)} y={cy + 30} fill="var(--g1)">{r2(4 * k)}</text>
          <text x={cx + 28} y={f2(cy - 1.5 * u * k)} fill="var(--g1)">{r2(3 * k)}</text>
        </g>
      </svg>
      <div className="m-graph-sliders">
        <label className="m-graph-slider">
          <span className="m-graph-slider-top">
            <span>{t.scale}</span>
            <b style={{ color: "var(--g1)" }}>{k}</b>
          </span>
          <input type="range" min={0.5} max={2} step={0.25} value={k} onChange={(e) => setK(Number(e.target.value))} aria-label={t.scale} />
        </label>
      </div>
      <ul className="m-graph-notes">
        <li>{t.simSides(String(r2(3 * k)), String(r2(4 * k)), String(r2(5 * k)))}</li>
        <li>{`${r2(3 * k)} ÷ 3 = ${r2(4 * k)} ÷ 4 = ${r2(5 * k)} ÷ 5 = ${k}`}</li>
        <li>{t.simNote}</li>
      </ul>
    </>
  );
}

export default function GeoLab({ kind, mode = "centre", lang = "en" }: GeoLabProps) {
  const t = T[lang];
  const title = kind === "circle" ? t[mode] : t[kind];
  return (
    <figure className="m-graph" data-kind={kind}>
      <figcaption>{title}</figcaption>
      {kind === "triangle" && <TriangleLab t={t} />}
      {kind === "circle" && <CircleLab t={t} mode={mode} key={mode} />}
      {kind === "trig" && <TrigLab t={t} />}
      {kind === "pythagoras" && <PythagorasLab t={t} />}
      {kind === "similar" && <SimilarLab t={t} />}
    </figure>
  );
}
