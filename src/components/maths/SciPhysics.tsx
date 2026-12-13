"use client";

import { useEffect, useRef, useState } from "react";
import { Choice, Frame, Notes, Slider, clamp, f2, num, tx, type Lang } from "./kit";

/**
 * Physics simulators for the Science notes (placed by the content build, see scripts/science-widgets.mjs):
 *   motion     velocity–time graph: gradient = acceleration, area = distance
 *   force      F = ma: push a block and watch it speed up
 *   moments    a see-saw: it balances when the clockwise and anticlockwise moments are equal
 *   pressure   pressure in a liquid grows with depth: P = h ρ g
 *   ohm        V = IR: current through a resistor
 *   resistors  two resistors in series or in parallel
 *   lens       a convex lens: where is the image?
 *   wave       wavelength, frequency, amplitude and the speed v = fλ
 */

export type SciPhysicsProps = { kind: "motion" | "force" | "moments" | "pressure" | "ohm" | "resistors" | "lens" | "wave"; lang?: Lang };

const S = 360;

/* ───────── velocity–time graph ───────── */
function Motion({ lang }: { lang: Lang }) {
  const [u, setU] = useState(4);
  const [a, setA] = useState(2);
  const [T, setT] = useState(6);
  const px = (t: number) => f2(40 + t * 30);
  const py = (v: number) => f2(300 - (v + 10) * 3.375);
  const vT = u + a * T;
  const s = u * T + 0.5 * a * T * T;
  return (
    <>
      <svg viewBox={`0 0 ${S} ${S}`} className="m-graph-svg" role="img" aria-label={tx(lang, "Velocity–time graph", "வேகம்–நேரம் வரைபு")}>
        {[0, 2, 4, 6, 8, 10].map((t) => (
          <g key={t}>
            <line x1={px(t)} y1={20} x2={px(t)} y2={300} stroke="currentColor" opacity={0.12} />
            <text x={px(t)} y={py(0) + 14} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.7}>{t}</text>
          </g>
        ))}
        {[-10, 0, 10, 20, 30, 40, 50, 60, 70].map((v) => (
          <g key={v}>
            <line x1={40} y1={py(v)} x2={340} y2={py(v)} stroke="currentColor" opacity={v === 0 ? 0.6 : 0.12} strokeWidth={v === 0 ? 1.8 : 1} />
            <text x={34} y={py(v) + 3.5} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.7}>{num(v)}</text>
          </g>
        ))}
        <polygon points={`${px(0)},${py(0)} ${px(0)},${py(u)} ${px(T)},${py(vT)} ${px(T)},${py(0)}`} fill="var(--g2)" fillOpacity={0.3} />
        <line x1={px(0)} y1={py(u)} x2={px(T)} y2={py(vT)} stroke="var(--g1)" strokeWidth={3.2} strokeLinecap="round" />
        <circle cx={px(T)} cy={py(vT)} r={5.5} fill="var(--g1)" />
        <text x={340} y={py(0) - 6} textAnchor="end" fontSize={11} fontStyle="italic" fill="currentColor">t (s)</text>
        <text x={44} y={26} fontSize={11} fontStyle="italic" fill="currentColor">v (m s⁻¹)</text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Start velocity u", "தொடக்க வேகம் u")} value={u} min={0} max={20} unit="m s⁻¹" onChange={setU} />
        <Slider label={tx(lang, "Acceleration a", "ஆர்முடுகல் a")} value={a} min={-5} max={5} step={0.5} unit="m s⁻²" onChange={setA} />
        <Slider label={tx(lang, "Time t", "நேரம் t")} value={T} min={1} max={10} unit="s" onChange={setT} />
      </div>
      <Notes
        items={[
          tx(lang, `Gradient of the line = acceleration = ${num(a)} m s⁻²`, `கோட்டின் படித்திறன் = ஆர்முடுகல் = ${num(a)} m s⁻²`),
          tx(lang, `Velocity after ${T} s: v = u + at = ${u} + ${num(a)} × ${T} = ${num(vT)} m s⁻¹`, `${T} s இன் பின் வேகம்: v = u + at = ${u} + ${num(a)} × ${T} = ${num(vT)} m s⁻¹`),
          tx(lang, `Shaded area = distance travelled = ${num(s)} m`, `நிழற்றிய பரப்பளவு = இடப்பெயர்ச்சி = ${num(s)} m`),
          a === 0 && tx(lang, "a = 0: the line is flat, the velocity is constant.", "a = 0: கோடு கிடையானது; வேகம் மாறாதது."),
        ]}
      />
    </>
  );
}

/* ───────── F = ma ───────── */
function Force({ lang }: { lang: Lang }) {
  const [F, setF] = useState(12);
  const [m, setM] = useState(3);
  const [t, setT] = useState(0);
  const [run, setRun] = useState(false);
  const raf = useRef(0);
  const last = useRef(0);
  const a = F / m;

  useEffect(() => {
    if (!run) return;
    const step = (now: number) => {
      const dt = last.current ? (now - last.current) / 1000 : 0;
      last.current = now;
      setT((x) => {
        const nx = x + dt;
        if (nx >= 4) {
          setRun(false);
          return 4;
        }
        return nx;
      });
      raf.current = requestAnimationFrame(step);
    };
    last.current = 0;
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [run]);

  const dist = 0.5 * a * t * t;
  const x = clamp(30 + dist * 8, 30, 250);
  return (
    <>
      <svg viewBox={`0 0 ${S} 200`} className="m-graph-svg" style={{ aspectRatio: "360 / 200" }} role="img" aria-label="F = ma">
        <line x1={10} y1={150} x2={350} y2={150} stroke="currentColor" strokeWidth={3} opacity={0.6} />
        <rect x={x} y={150 - 30 - m * 2} width={50 + m * 2} height={30 + m * 2} rx={4} fill="var(--g2)" opacity={0.9} />
        <text x={x + (50 + m * 2) / 2} y={150 - (30 + m * 2) / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#1c1233">{m} kg</text>
        <g stroke="var(--g1)" strokeWidth={4} strokeLinecap="round">
          <line x1={x - 6 - F * 4} y1={150 - 30 - m} x2={x - 6} y2={150 - 30 - m} />
          <path d={`M${x - 16} ${150 - 40 - m} L${x - 6} ${150 - 30 - m} L${x - 16} ${150 - 20 - m}`} fill="none" />
        </g>
        <text x={Math.max(14, x - 6 - F * 4)} y={150 - 52 - m} fontSize={12} fontWeight={800} fill="var(--g1)">F = {F} N</text>
        <text x={14} y={186} fontSize={12} fill="currentColor">{tx(lang, `Distance moved: ${num(dist, 1)} m after ${num(t, 1)} s`, `${num(t, 1)} s இல் சென்ற தூரம்: ${num(dist, 1)} m`)}</text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Force F", "விசை F")} value={F} min={0} max={20} unit="N" onChange={(v) => { setF(v); setT(0); setRun(false); }} />
        <Slider label={tx(lang, "Mass m", "திணிவு m")} value={m} min={1} max={10} unit="kg" onChange={(v) => { setM(v); setT(0); setRun(false); }} />
      </div>
      <div className="m-steps-bar">
        <button className="m-steps-next" onClick={() => { setT(0); setRun(true); }}>{tx(lang, "Push", "தள்ளு")}</button>
        <button className="m-steps-all" onClick={() => { setRun(false); setT(0); }}>{tx(lang, "Reset", "மீளமை")}</button>
      </div>
      <Notes
        items={[
          tx(lang, `a = F ÷ m = ${F} ÷ ${m} = ${num(a)} m s⁻²`, `a = F ÷ m = ${F} ÷ ${m} = ${num(a)} m s⁻²`),
          tx(lang, "A bigger force gives a bigger acceleration; a bigger mass gives a smaller one.", "பெரிய விசை பெரிய ஆர்முடுகலைத் தரும்; பெரிய திணிவு சிறிய ஆர்முடுகலைத் தரும்."),
        ]}
      />
    </>
  );
}

/* ───────── moments ───────── */
function Moments({ lang }: { lang: Lang }) {
  const [w1, setW1] = useState(4);
  const [d1, setD1] = useState(3);
  const [w2, setW2] = useState(6);
  const [d2, setD2] = useState(2);
  const m1 = w1 * d1;
  const m2 = w2 * d2;
  const balanced = m1 === m2;
  const angle = clamp((m2 - m1) * 0.7, -16, 16);
  const U = 34;
  return (
    <>
      <svg viewBox={`0 0 ${S} 240`} className="m-graph-svg" style={{ aspectRatio: "360 / 240" }} role="img" aria-label={tx(lang, "See-saw", "சீசா")}>
        <polygon points="180,200 160,232 200,232" fill="currentColor" opacity={0.6} />
        <g transform={`rotate(${f2(angle)} 180 196)`}>
          <rect x={5} y={190} width={350} height={12} rx={3} fill="var(--g1)" />
          {[[-d1, w1, "var(--g2)", `${w1} N`], [d2, w2, "var(--g3)", `${w2} N`]].map(([d, w, c, label], i) => {
            const x = f2(180 + (d as number) * U);
            const size = 14 + (w as number) * 2.4;
            return (
              <g key={i}>
                <line x1={x} y1={202} x2={x} y2={202 + 16} stroke="currentColor" strokeWidth={2} />
                <rect x={x - size / 2} y={218} width={size} height={size} rx={3} fill={c as string} />
                <text x={x} y={218 + size / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#1c1233">{label}</text>
              </g>
            );
          })}
        </g>
        <text x={180} y={20} textAnchor="middle" fontSize={14} fontWeight={800} fill={balanced ? "var(--g3)" : "currentColor"}>
          {balanced ? tx(lang, "Balanced!", "சமநிலை!") : tx(lang, "Not balanced", "சமநிலை இல்லை")}
        </text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Left weight", "இடது நிறை")} value={w1} min={1} max={10} unit="N" tone="var(--g2)" onChange={setW1} />
        <Slider label={tx(lang, "Left distance", "இடது தூரம்")} value={d1} min={1} max={5} unit="m" tone="var(--g2)" onChange={setD1} />
        <Slider label={tx(lang, "Right weight", "வலது நிறை")} value={w2} min={1} max={10} unit="N" tone="var(--g3)" onChange={setW2} />
        <Slider label={tx(lang, "Right distance", "வலது தூரம்")} value={d2} min={1} max={5} unit="m" tone="var(--g3)" onChange={setD2} />
      </div>
      <Notes
        items={[
          tx(lang, `Anticlockwise moment = ${w1} × ${d1} = ${m1} N m`, `எதிர்ப்புறச்சுழல் moment = ${w1} × ${d1} = ${m1} N m`),
          tx(lang, `Clockwise moment = ${w2} × ${d2} = ${m2} N m`, `வலஞ்சுழி moment = ${w2} × ${d2} = ${m2} N m`),
          balanced
            ? tx(lang, "The moments are equal, so the see-saw is in equilibrium (principle of moments).", "moment கள் சமன்; எனவே சீசா சமநிலையில் உள்ளது (moment களின் தத்துவம்).")
            : m1 > m2
              ? tx(lang, "The anticlockwise moment is bigger: the left side goes down.", "எதிர்ப்புறச்சுழல் moment பெரியது: இடது பக்கம் கீழே செல்கிறது.")
              : tx(lang, "The clockwise moment is bigger: the right side goes down.", "வலஞ்சுழி moment பெரியது: வலது பக்கம் கீழே செல்கிறது."),
        ]}
      />
    </>
  );
}

/* ───────── liquid pressure ───────── */
function Pressure({ lang }: { lang: Lang }) {
  const [h, setH] = useState(6);
  const [rho, setRho] = useState(1000);
  const g = 10;
  const P = h * rho * g;
  const names: Record<number, string> = { 800: tx(lang, "Oil", "எண்ணெய்"), 1000: tx(lang, "Water", "நீர்"), 13600: tx(lang, "Mercury", "பாதரசம்") };
  const top = 40;
  const depthPx = 22;
  const max = 10 * 13600 * g;
  return (
    <>
      <svg viewBox={`0 0 ${S} 300`} className="m-graph-svg" style={{ aspectRatio: "360 / 300" }} role="img" aria-label="P = hρg">
        <rect x={40} y={top} width={130} height={10 * depthPx} fill="var(--g2)" fillOpacity={rho === 13600 ? 0.7 : rho === 800 ? 0.25 : 0.4} stroke="currentColor" strokeWidth={2} />
        {Array.from({ length: 11 }, (_, i) => i).map((d) => (
          <g key={d}>
            <line x1={170} y1={top + d * depthPx} x2={176} y2={top + d * depthPx} stroke="currentColor" opacity={0.6} />
            {d % 2 === 0 && <text x={181} y={top + d * depthPx + 4} fontSize={10} fill="currentColor" opacity={0.8}>{d} m</text>}
          </g>
        ))}
        {[2, 4, 6, 8, 10].map((d) => {
          const len = (d * rho * g) / max * 150;
          return <line key={d} x1={40} y1={top + d * depthPx - 2} x2={40 + 6 + len} y2={top + d * depthPx - 2} stroke="var(--g1)" strokeWidth={3} opacity={0.35} />;
        })}
        <line x1={40} y1={top + h * depthPx} x2={40 + 6 + (P / max) * 150} y2={top + h * depthPx} stroke="var(--g1)" strokeWidth={6} strokeLinecap="round" />
        <circle cx={40} cy={top + h * depthPx} r={6} fill="var(--g1)" />
        <text x={220} y={top + 14} fontSize={12} fontWeight={800} fill="currentColor">{names[rho]}</text>
        <text x={220} y={top + 34} fontSize={12} fill="currentColor">ρ = {rho} kg m⁻³</text>
        <text x={220} y={top + 54} fontSize={12} fill="currentColor">h = {h} m</text>
        <text x={220} y={top + 78} fontSize={13} fontWeight={800} fill="var(--g1)">P = {num(P / 1000, 1)} kPa</text>
      </svg>
      <Choice options={[[800, names[800]], [1000, names[1000]], [13600, names[13600]]]} value={rho} onChange={setRho} />
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Depth h", "ஆழம் h")} value={h} min={0} max={10} unit="m" onChange={setH} />
      </div>
      <Notes
        items={[
          tx(lang, `P = h ρ g = ${h} × ${rho} × ${g} = ${P} Pa`, `P = h ρ g = ${h} × ${rho} × ${g} = ${P} Pa`),
          tx(lang, "Pressure grows with depth, and a denser liquid gives a bigger pressure at the same depth.", "ஆழம் கூடக் கூட அமுக்கம் கூடும்; அடர்த்தி கூடிய திரவம் அதே ஆழத்தில் கூடிய அமுக்கத்தைத் தரும்."),
          tx(lang, "The pressure does not depend on the shape of the container.", "அமுக்கம் கொள்கலனின் வடிவத்தில் தங்கியிருப்பதில்லை."),
        ]}
      />
    </>
  );
}

/* ───────── V = IR ───────── */
function Ohm({ lang }: { lang: Lang }) {
  const [V, setV] = useState(6);
  const [R, setR] = useState(2);
  const I = V / R;
  const px = (v: number) => f2(40 + v * 24);
  const py = (i: number) => f2(290 - i * 22);
  const glow = clamp(I / 6, 0.05, 1);
  return (
    <>
      <svg viewBox={`0 0 ${S} ${S}`} className="m-graph-svg" role="img" aria-label="V = IR">
        {[0, 2, 4, 6, 8, 10, 12].map((v) => (
          <g key={v}>
            <line x1={px(v)} y1={40} x2={px(v)} y2={290} stroke="currentColor" opacity={0.12} />
            <text x={px(v)} y={306} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.7}>{v}</text>
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <g key={i}>
            <line x1={40} y1={py(i)} x2={330} y2={py(i)} stroke="currentColor" opacity={0.12} />
            <text x={34} y={py(i) + 3.5} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.7}>{i}</text>
          </g>
        ))}
        <line x1={40} y1={290} x2={px(12)} y2={py(clamp(12 / R, 0, 12))} stroke="var(--g1)" strokeWidth={3.2} strokeLinecap="round" />
        <line x1={px(V)} y1={290} x2={px(V)} y2={py(I)} stroke="var(--g2)" strokeWidth={2} strokeDasharray="5 4" />
        <line x1={40} y1={py(I)} x2={px(V)} y2={py(I)} stroke="var(--g2)" strokeWidth={2} strokeDasharray="5 4" />
        <circle cx={px(V)} cy={py(I)} r={6.5} fill="var(--g1)" stroke="var(--bg, #150f28)" strokeWidth={1.6} />
        <text x={330} y={284} textAnchor="end" fontSize={11} fontStyle="italic" fill="currentColor">V (V)</text>
        <text x={44} y={34} fontSize={11} fontStyle="italic" fill="currentColor">I (A)</text>
        <g transform="translate(250 56)">
          <circle r={20} fill="var(--g1)" opacity={glow} />
          <circle r={20} fill="none" stroke="currentColor" strokeWidth={2} />
          <path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="currentColor" strokeWidth={2} />
        </g>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Potential difference V", "அழுத்த வித்தியாசம் V")} value={V} min={0} max={12} unit="V" onChange={setV} />
        <Slider label={tx(lang, "Resistance R", "தடை R")} value={R} min={1} max={10} unit="Ω" onChange={setR} />
      </div>
      <Notes
        items={[
          tx(lang, `I = V ÷ R = ${V} ÷ ${R} = ${num(I)} A`, `I = V ÷ R = ${V} ÷ ${R} = ${num(I)} A`),
          tx(lang, "The graph of V against I is a straight line through the origin: current is proportional to the voltage (Ohm's law).", "V இற்கு எதிராக I இன் வரைபு உற்பத்தியூடான நேர்கோடு: மின்னோட்டம் வோல்ற்றளவுக்கு நேர்விகிதசமன் (ஓமின் விதி)."),
          tx(lang, "A bigger resistance gives a smaller current (a flatter line).", "கூடிய தடை குறைந்த மின்னோட்டத்தைத் தரும் (தட்டையான கோடு)."),
        ]}
      />
    </>
  );
}

/* ───────── resistors ───────── */
function Resistors({ lang }: { lang: Lang }) {
  const [r1, setR1] = useState(4);
  const [r2, setR2] = useState(6);
  const [mode, setMode] = useState<"series" | "parallel">("series");
  const total = mode === "series" ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const box = (x: number, y: number, r: number, c: string) => (
    <g>
      <rect x={x} y={y} width={70} height={26} rx={3} fill="none" stroke={c} strokeWidth={3} />
      <text x={x + 35} y={y + 18} textAnchor="middle" fontSize={13} fontWeight={800} fill={c}>{r} Ω</text>
    </g>
  );
  return (
    <>
      <Choice options={[["series", tx(lang, "In series", "தொடராக")], ["parallel", tx(lang, "In parallel", "சமாந்தரமாக")]]} value={mode} onChange={setMode} />
      <svg viewBox={`0 0 ${S} 200`} className="m-graph-svg" style={{ aspectRatio: "360 / 200" }} role="img" aria-label={mode}>
        {mode === "series" ? (
          <g stroke="currentColor" strokeWidth={2.5} fill="none">
            <line x1={20} y1={100} x2={70} y2={100} />
            {box(70, 87, r1, "var(--g1)")}
            <line x1={140} y1={100} x2={190} y2={100} />
            {box(190, 87, r2, "var(--g2)")}
            <line x1={260} y1={100} x2={340} y2={100} />
          </g>
        ) : (
          <g stroke="currentColor" strokeWidth={2.5} fill="none">
            <line x1={20} y1={100} x2={90} y2={100} />
            <line x1={90} y1={50} x2={90} y2={150} />
            <line x1={90} y1={50} x2={115} y2={50} />
            <line x1={90} y1={150} x2={115} y2={150} />
            {box(115, 37, r1, "var(--g1)")}
            {box(115, 137, r2, "var(--g2)")}
            <line x1={185} y1={50} x2={230} y2={50} />
            <line x1={185} y1={150} x2={230} y2={150} />
            <line x1={230} y1={50} x2={230} y2={150} />
            <line x1={230} y1={100} x2={340} y2={100} />
          </g>
        )}
      </svg>
      <div className="m-graph-sliders">
        <Slider label="R₁" value={r1} min={1} max={10} unit="Ω" tone="var(--g1)" onChange={setR1} />
        <Slider label="R₂" value={r2} min={1} max={10} unit="Ω" tone="var(--g2)" onChange={setR2} />
      </div>
      <Notes
        items={[
          mode === "series" ? `R = R₁ + R₂ = ${r1} + ${r2} = ${num(total)} Ω` : `1/R = 1/R₁ + 1/R₂,  R = (R₁ × R₂) ÷ (R₁ + R₂) = ${num(total)} Ω`,
          mode === "series"
            ? tx(lang, "In series the total resistance is bigger than either resistor.", "தொடராக இணைக்கும்போது மொத்தத் தடை எந்த ஒரு தடையியினதையும் விடப் பெரியது.")
            : tx(lang, "In parallel the total resistance is smaller than the smaller resistor.", "சமாந்தரமாக இணைக்கும்போது மொத்தத் தடை சிறிய தடையியினதையும் விடச் சிறியது."),
        ]}
      />
    </>
  );
}

/* ───────── convex lens ───────── */
function Lens({ lang }: { lang: Lang }) {
  const f = 6;
  const [u, setU] = useState(10);
  const k = 9; // px per cm
  const cx = 180;
  const cy = 130;
  const h = 3;
  const v = (u * f) / (u - f); // lens formula (real is positive)
  const m = -v / u; // magnification
  const hi = m * h;
  const X = (x: number) => f2(cx + x * k);
  const Y = (y: number) => f2(cy - y * k);
  const far = Math.abs(v) > 17;
  const real = v > 0;
  const nature = far
    ? tx(lang, "The image is very far away (the object is almost at F).", "விம்பம் மிகத் தொலைவில் உள்ளது (பொருள் ஏறத்தாழ F இல் உள்ளது).")
    : [
        real ? tx(lang, "real", "மெய்") : tx(lang, "virtual", "ஆளுமை"),
        real ? tx(lang, "inverted", "தலைகீழ்") : tx(lang, "upright", "நிமிர்ந்த"),
        Math.abs(m) > 1.02 ? tx(lang, "magnified", "பெரிதாக்கிய") : Math.abs(m) < 0.98 ? tx(lang, "diminished", "சிறிதாக்கிய") : tx(lang, "same size", "அதே பருமன்"),
      ].join(", ");
  const imgX = clamp(v, -17, 17);
  const imgH = clamp(hi, -6, 6);
  return (
    <>
      <svg viewBox={`0 0 ${S} 260`} className="m-graph-svg" style={{ aspectRatio: "360 / 260" }} role="img" aria-label={tx(lang, "Convex lens", "குவிவில்லை")}>
        <line x1={0} y1={cy} x2={S} y2={cy} stroke="currentColor" opacity={0.5} />
        <path d={`M${cx} ${cy - 105} Q${cx + 14} ${cy} ${cx} ${cy + 105} Q${cx - 14} ${cy} ${cx} ${cy - 105}`} fill="var(--g2)" fillOpacity={0.35} stroke="var(--g2)" strokeWidth={2} />
        {[-f, f, -2 * f, 2 * f].map((x) => (
          <g key={x}>
            <circle cx={X(x)} cy={cy} r={3} fill="currentColor" />
            <text x={X(x)} y={cy + 16} textAnchor="middle" fontSize={10} fill="currentColor">{Math.abs(x) === f ? "F" : "2F"}</text>
          </g>
        ))}
        {/* object */}
        <line x1={X(-u)} y1={cy} x2={X(-u)} y2={Y(h)} stroke="var(--g1)" strokeWidth={4} strokeLinecap="round" />
        <polygon points={`${X(-u)},${Y(h) - 6} ${X(-u) - 5},${Y(h) + 4} ${X(-u) + 5},${Y(h) + 4}`} fill="var(--g1)" />
        {/* rays: parallel → through F, and through the centre */}
        {(() => {
          const tipX = X(-u);
          const tipY = Y(h);
          const yOnLens = Y(h);
          const imgTipX = X(imgX);
          const imgTipY = Y(imgH);
          const rays = [
            [tipX, tipY, cx, yOnLens],
            [cx, yOnLens, X(f), cy],
            [tipX, tipY, cx, cy],
          ];
          return (
            <g stroke="var(--g3)" strokeWidth={2} fill="none" opacity={0.95}>
              <line x1={rays[0][0]} y1={rays[0][1]} x2={rays[0][2]} y2={rays[0][3]} />
              <line x1={cx} y1={yOnLens} x2={imgTipX} y2={imgTipY} strokeDasharray={real ? undefined : "5 4"} />
              <line x1={tipX} y1={tipY} x2={cx} y2={cy} />
              <line x1={cx} y1={cy} x2={imgTipX} y2={imgTipY} strokeDasharray={real ? undefined : "5 4"} />
            </g>
          );
        })()}
        {/* image */}
        {!far && (
          <g>
            <line x1={X(imgX)} y1={cy} x2={X(imgX)} y2={Y(imgH)} stroke="var(--g3)" strokeWidth={4} strokeLinecap="round" strokeDasharray={real ? undefined : "6 4"} />
          </g>
        )}
        <text x={X(-u)} y={cy + 32} textAnchor="middle" fontSize={11} fill="var(--g1)">{tx(lang, "object", "பொருள்")}</text>
        {!far && <text x={X(imgX)} y={cy + 32} textAnchor="middle" fontSize={11} fill="var(--g3)">{tx(lang, "image", "விம்பம்")}</text>}
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Object distance u", "பொருள் தூரம் u")} value={u} min={3} max={18} step={0.5} unit="cm" onChange={setU} />
      </div>
      <Notes
        items={[
          tx(lang, `Focal length f = ${f} cm`, `குவியத்தூரம் f = ${f} cm`),
          !far && `1/v = 1/f − 1/u  →  v = ${num(v, 1)} cm`,
          !far && tx(lang, `Magnification = ${num(Math.abs(m), 2)}`, `உருப்பெருக்கம் = ${num(Math.abs(m), 2)}`),
          `${tx(lang, "Image", "விம்பம்")}: ${nature}`,
          u < f && tx(lang, "u < f: the lens works as a magnifying glass (a virtual, upright, magnified image).", "u < f: வில்லை பெருக்குக் கண்ணாடியாகத் தொழிற்படுகிறது (ஆளுமை, நிமிர்ந்த, பெரிதாக்கிய விம்பம்)."),
        ]}
      />
    </>
  );
}

/* ───────── waves ───────── */
function Wave({ lang }: { lang: Lang }) {
  const [lam, setLam] = useState(3);
  const [fr, setFr] = useState(4);
  const [amp, setAmp] = useState(1.5);
  const [go, setGo] = useState(false);
  const [phase, setPhase] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!go) return;
    let prev = 0;
    const step = (now: number) => {
      const dt = prev ? (now - prev) / 1000 : 0;
      prev = now;
      setPhase((p) => (p + dt * fr * 0.5) % 1);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [go, fr]);
  const U = 28;
  const cy = 130;
  const pts = Array.from({ length: 181 }, (_, i) => {
    const x = (i / 180) * 12;
    const y = amp * Math.sin(2 * Math.PI * (x / lam - phase));
    return `${f2(14 + x * U)},${f2(cy - y * 30)}`;
  }).join(" ");
  return (
    <>
      <svg viewBox={`0 0 ${S} 260`} className="m-graph-svg" style={{ aspectRatio: "360 / 260" }} role="img" aria-label={tx(lang, "Wave", "அலை")}>
        <line x1={14} y1={cy} x2={350} y2={cy} stroke="currentColor" opacity={0.4} />
        <polyline points={pts} fill="none" stroke="var(--g1)" strokeWidth={3.2} strokeLinejoin="round" />
        {phase === 0 && (
          <g>
            <line x1={14 + 0} y1={cy + 70} x2={f2(14 + lam * U)} y2={cy + 70} stroke="var(--g2)" strokeWidth={3} />
            <line x1={14} y1={cy + 62} x2={14} y2={cy + 78} stroke="var(--g2)" strokeWidth={2} />
            <line x1={f2(14 + lam * U)} y1={cy + 62} x2={f2(14 + lam * U)} y2={cy + 78} stroke="var(--g2)" strokeWidth={2} />
            <text x={f2(14 + (lam * U) / 2)} y={cy + 94} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--g2)">λ = {lam} m</text>
            <line x1={330} y1={cy} x2={330} y2={f2(cy - amp * 30)} stroke="var(--g3)" strokeWidth={3} />
            <text x={326} y={f2(cy - amp * 15)} textAnchor="end" fontSize={12} fontWeight={800} fill="var(--g3)">A</text>
          </g>
        )}
      </svg>
      <div className="m-steps-bar">
        <button className="m-steps-next" onClick={() => { setGo((g) => !g); if (go) setPhase(0); }}>{go ? tx(lang, "Stop", "நிறுத்து") : tx(lang, "Make it move", "அசையச் செய்")}</button>
      </div>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Wavelength λ", "அலைநீளம் λ")} value={lam} min={1} max={6} step={0.5} unit="m" tone="var(--g2)" onChange={setLam} />
        <Slider label={tx(lang, "Frequency f", "மீடிறன் f")} value={fr} min={1} max={10} unit="Hz" onChange={setFr} />
        <Slider label={tx(lang, "Amplitude A", "வீச்சம் A")} value={amp} min={0.5} max={3} step={0.5} unit="m" tone="var(--g3)" onChange={setAmp} />
      </div>
      <Notes
        items={[
          tx(lang, `Wave speed v = f × λ = ${fr} × ${lam} = ${num(fr * lam)} m s⁻¹`, `அலை வேகம் v = f × λ = ${fr} × ${lam} = ${num(fr * lam)} m s⁻¹`),
          tx(lang, "Frequency = waves per second. Wavelength = length of one wave. Amplitude = the biggest displacement.", "மீடிறன் = ஒரு செக்கனுக்கான அலைகள்; அலைநீளம் = ஓர் அலையின் நீளம்; வீச்சம் = உயர் இடப்பெயர்ச்சி."),
        ]}
      />
    </>
  );
}

const TITLE: Record<SciPhysicsProps["kind"], [string, string]> = {
  motion: ["Try it: change the motion, watch the graph", "முயன்று பார்: இயக்கத்தை மாற்றி வரைபைப் பார்"],
  force: ["Try it: push the block (F = ma)", "முயன்று பார்: கட்டையைத் தள்ளு (F = ma)"],
  moments: ["Try it: balance the see-saw", "முயன்று பார்: சீசாவைச் சமநிலைப்படுத்து"],
  pressure: ["Try it: dive deeper into the liquid", "முயன்று பார்: திரவத்தில் ஆழமாகச் செல்"],
  ohm: ["Try it: change V and R, find I", "முயன்று பார்: V, R ஐ மாற்றி I ஐக் காண்"],
  resistors: ["Try it: join two resistors", "முயன்று பார்: இரு தடையிகளை இணை"],
  lens: ["Try it: move the object, find the image", "முயன்று பார்: பொருளை நகர்த்தி விம்பத்தைக் காண்"],
  wave: ["Try it: change the wave", "முயன்று பார்: அலையை மாற்று"],
};

export default function SciPhysics({ kind, lang = "en" }: SciPhysicsProps) {
  return (
    <Frame title={tx(lang, ...TITLE[kind])} kind={kind}>
      {kind === "motion" && <Motion lang={lang} />}
      {kind === "force" && <Force lang={lang} />}
      {kind === "moments" && <Moments lang={lang} />}
      {kind === "pressure" && <Pressure lang={lang} />}
      {kind === "ohm" && <Ohm lang={lang} />}
      {kind === "resistors" && <Resistors lang={lang} />}
      {kind === "lens" && <Lens lang={lang} />}
      {kind === "wave" && <Wave lang={lang} />}
    </Frame>
  );
}
