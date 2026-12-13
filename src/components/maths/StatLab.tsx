"use client";

import { useState } from "react";

/**
 * Statistics and probability for the Mathematics notes (placed by the content build, see scripts/maths-widgets.mjs):
 *   pie        change the numbers: the angle of every sector is  number ÷ total × 360°
 *   histogram  change the frequencies: bars, and the frequency polygon through the class mid-values
 *   mean       grouped data: f × x for every class, and the mean  Σfx ÷ Σf
 *   dice/coin  roll or toss many times: the relative frequency settles near the probability
 */

type Lang = "en" | "ta";
export type StatLabProps = { kind: "pie" | "histogram" | "mean" | "dice" | "coin"; lang?: Lang };

const T = {
  en: {
    title: {
      pie: "Try it: change the numbers, watch the angles",
      histogram: "Try it: change the frequencies",
      mean: "Try it: find the mean of grouped data",
      dice: "Try it: roll the die",
      coin: "Try it: toss the coin",
    },
    cats: ["Football", "Cricket", "Netball", "Swimming"],
    number: "Number of students",
    angle: "Angle",
    percent: "Percentage",
    total: "Total",
    angleRule: "Angle of a sector = number ÷ total × 360°",
    empty: "Give at least one sector a number above 0.",
    classes: "Class",
    freq: "Frequency (f)",
    mid: "Mid-value (x)",
    fx: "f × x",
    polygon: "Show the frequency polygon",
    modal: (c: string) => `Modal class (most frequent): ${c}`,
    totalF: (n: number) => `Total frequency: ${n}`,
    mean: (sfx: number, sf: number, m: string) => `Mean = Σfx ÷ Σf = ${sfx} ÷ ${sf} = ${m}`,
    noData: "Add some frequencies first.",
    roll1: "Roll once",
    roll10: "Roll 10 times",
    roll100: "Roll 100 times",
    toss1: "Toss once",
    toss10: "Toss 10 times",
    toss100: "Toss 100 times",
    reset: "Start again",
    last: "Last result",
    rolls: (n: number) => `Number of rolls: ${n}`,
    tosses: (n: number) => `Number of tosses: ${n}`,
    chance: (face: string, k: number, n: number, rel: string, p: string) => `${face}: ${k} of ${n} = ${rel}   (probability ${p})`,
    settle: "Roll more and more: the relative frequencies move closer to the probability.",
    settleCoin: "Toss more and more: the relative frequencies move closer to the probability.",
    heads: "Head",
    tails: "Tail",
    hint: "Move the sliders.",
  },
  ta: {
    title: {
      pie: "முயன்று பார்: எண்களை மாற்றி கோணங்களைப் பார்",
      histogram: "முயன்று பார்: மீடிறன்களை மாற்று",
      mean: "முயன்று பார்: கூட்டமாக்கிய தரவின் இடை",
      dice: "முயன்று பார்: பகடையை உருட்டு",
      coin: "முயன்று பார்: நாணயத்தைச் சுண்டு",
    },
    cats: ["காற்பந்து", "துடுப்பாட்டம்", "வலைப்பந்து", "நீச்சல்"],
    number: "மாணவர் எண்ணிக்கை",
    angle: "கோணம்",
    percent: "சதவீதம்",
    total: "மொத்தம்",
    angleRule: "ஒரு ஆரைச்சிறையின் கோணம் = எண்ணிக்கை ÷ மொத்தம் × 360°",
    empty: "குறைந்தது ஒரு பகுதிக்காவது 0 இற்கு மேல் எண்ணைக் கொடுக்கவும்.",
    classes: "வகுப்பாயிடை",
    freq: "மீடிறன் (f)",
    mid: "நடுப்பெறுமானம் (x)",
    fx: "f × x",
    polygon: "மீடிறன் பல்கோணியைக் காட்டுக",
    modal: (c: string) => `அதிக மீடிறனுள்ள வகுப்பாயிடை (முகடு): ${c}`,
    totalF: (n: number) => `மொத்த மீடிறன்: ${n}`,
    mean: (sfx: number, sf: number, m: string) => `இடை = Σfx ÷ Σf = ${sfx} ÷ ${sf} = ${m}`,
    noData: "முதலில் சில மீடிறன்களைக் கொடுக்கவும்.",
    roll1: "ஒரு முறை உருட்டு",
    roll10: "10 முறை உருட்டு",
    roll100: "100 முறை உருட்டு",
    toss1: "ஒரு முறை சுண்டு",
    toss10: "10 முறை சுண்டு",
    toss100: "100 முறை சுண்டு",
    reset: "மீண்டும் தொடங்கு",
    last: "கடைசி முடிவு",
    rolls: (n: number) => `உருட்டிய தடவைகள்: ${n}`,
    tosses: (n: number) => `சுண்டிய தடவைகள்: ${n}`,
    chance: (face: string, k: number, n: number, rel: string, p: string) => `${face}: ${n} இல் ${k} = ${rel}   (நிகழ்தகவு ${p})`,
    settle: "மேலும் மேலும் உருட்டுங்கள்: சாரா மீடிறன்கள் நிகழ்தகவுக்கு அண்மையாகின்றன.",
    settleCoin: "மேலும் மேலும் சுண்டுங்கள்: சாரா மீடிறன்கள் நிகழ்தகவுக்கு அண்மையாகின்றன.",
    heads: "தலை",
    tails: "பூ",
    hint: "நழுவிகளை நகர்த்துங்கள்.",
  },
} as const;

const SIZE = 360;
const f2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: number) => String(Math.round(v * 10) / 10);
const COLORS = ["#fbbf24", "#a78bfa", "#34d399", "#f87171", "#60a5fa", "#f472b6"];

function Slider({ label, value, min, max, onChange, color }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; color?: string }) {
  return (
    <label className="m-graph-slider">
      <span className="m-graph-slider-top">
        <span>{label}</span>
        <b style={color ? { color } : undefined}>{value}</b>
      </span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </label>
  );
}

/* ───────── pie chart ───────── */
function PieLab({ t }: { t: (typeof T)[Lang] }) {
  const start = [12, 9, 6, 3];
  const [v, setV] = useState(start);
  const total = v.reduce((a, b) => a + b, 0);
  const cx = 180;
  const cy = 170;
  const R = 130;
  const point = (deg: number, r = R) => [f2(cx + r * Math.sin((deg * Math.PI) / 180)), f2(cy - r * Math.cos((deg * Math.PI) / 180))];
  let acc = 0;
  const sectors = v.map((n, i) => {
    const a0 = total ? (acc / total) * 360 : 0;
    acc += n;
    const a1 = total ? (acc / total) * 360 : 0;
    return { i, n, a0, a1, angle: a1 - a0 };
  });
  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={t.angleRule}>
        {total === 0 ? (
          <text x={cx} y={cy} textAnchor="middle" fontSize={13} fill="currentColor">{t.empty}</text>
        ) : (
          sectors.map((s) => {
            if (s.n === 0) return null;
            if (s.angle >= 359.99) return <circle key={s.i} cx={cx} cy={cy} r={R} fill={COLORS[s.i]} />;
            const [x0, y0] = point(s.a0);
            const [x1, y1] = point(s.a1);
            const [lx, ly] = point((s.a0 + s.a1) / 2, R * 0.66);
            return (
              <g key={s.i}>
                <path d={`M${cx} ${cy} L${x0} ${y0} A${R} ${R} 0 ${s.angle > 180 ? 1 : 0} 1 ${x1} ${y1} Z`} fill={COLORS[s.i]} stroke="var(--bg, #150f28)" strokeWidth={2} />
                {s.angle > 14 && (
                  <text x={lx} y={f2(ly + 4)} textAnchor="middle" fontSize={13} fontWeight={800} fill="#1c1233">
                    {num(s.angle)}°
                  </text>
                )}
              </g>
            );
          })
        )}
      </svg>
      <div className="m-graph-sliders">
        {v.map((n, i) => (
          <Slider key={i} label={t.cats[i]} value={n} min={0} max={30} color={COLORS[i]} onChange={(x) => setV((s) => s.map((y, j) => (j === i ? x : y)))} />
        ))}
      </div>
      <div className="table-wrap">
        <table className="m-stat-table">
          <thead>
            <tr>
              <th />
              <th>{t.number}</th>
              <th>{t.angle}</th>
              <th>{t.percent}</th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((s) => (
              <tr key={s.i}>
                <td>
                  <span className="m-dot" style={{ background: COLORS[s.i] }} /> {t.cats[s.i]}
                </td>
                <td>{s.n}</td>
                <td>{total ? `${s.n} ÷ ${total} × 360 = ${num(s.angle)}°` : "–"}</td>
                <td>{total ? `${num((s.n / total) * 100)}%` : "–"}</td>
              </tr>
            ))}
            <tr>
              <td>
                <b>{t.total}</b>
              </td>
              <td>
                <b>{total}</b>
              </td>
              <td>
                <b>{total ? "360°" : "–"}</b>
              </td>
              <td>
                <b>{total ? "100%" : "–"}</b>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="m-graph-notes">
        <li>{t.angleRule}</li>
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
      <button className="m-graph-reset" onClick={() => setV(start)}>{t.reset}</button>
    </>
  );
}

/* ───────── histogram / grouped mean ───────── */
const CLASSES = ["0–10", "10–20", "20–30", "30–40", "40–50"];
const MIDS = [5, 15, 25, 35, 45];

function FreqLab({ t, withMean }: { t: (typeof T)[Lang]; withMean: boolean }) {
  const start = [3, 7, 12, 8, 4];
  const [f, setF] = useState(start);
  const [poly, setPoly] = useState(false);
  const n = f.reduce((a, b) => a + b, 0);
  const sfx = f.reduce((a, b, i) => a + b * MIDS[i], 0);
  const mean = n ? sfx / n : 0;
  const max = Math.max(10, ...f);
  const L = 36;
  const B = 300;
  const W = 300 / 5;
  const hy = (v: number) => f2(B - (v / max) * 250);
  const px = (m: number) => f2(L + (m / 50) * 300);
  const best = n ? f.indexOf(Math.max(...f)) : -1;
  return (
    <>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={withMean ? t.title.mean : t.title.histogram}>
        <g stroke="currentColor" opacity={0.15}>
          {[0, 0.25, 0.5, 0.75, 1].map((k) => (
            <line key={k} x1={L} y1={hy(max * k)} x2={L + 300} y2={hy(max * k)} />
          ))}
        </g>
        <line x1={L} y1={B} x2={L + 300} y2={B} stroke="currentColor" strokeWidth={1.6} opacity={0.6} />
        <line x1={L} y1={50} x2={L} y2={B} stroke="currentColor" strokeWidth={1.6} opacity={0.6} />
        {f.map((v, i) => (
          <g key={i}>
            <rect x={L + i * W + 1} y={hy(v)} width={W - 2} height={f2(B - hy(v))} fill="var(--g2)" opacity={0.85} />
            <text x={L + i * W + W / 2} y={hy(v) - 5} textAnchor="middle" fontSize={11} fontWeight={800} fill="currentColor">{v}</text>
            <text x={L + i * W + W / 2} y={B + 14} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.8}>{CLASSES[i]}</text>
          </g>
        ))}
        {poly && (
          <polyline
            points={[[-5, 0], ...MIDS.map((m, i) => [m, f[i]]), [55, 0]].map(([m, v]) => `${Math.max(L - 6, px(m))},${hy(v)}`).join(" ")}
            fill="none"
            stroke="var(--g1)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )}
        {withMean && n > 0 && (
          <g>
            <line x1={px(mean)} y1={44} x2={px(mean)} y2={B} stroke="var(--g3)" strokeWidth={2.6} strokeDasharray="6 4" />
            <text x={px(mean)} y={38} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--g3)">{`x̄ = ${f2(mean)}`}</text>
          </g>
        )}
      </svg>
      <div className="m-graph-sliders">
        {f.map((v, i) => (
          <Slider key={i} label={`${CLASSES[i]}`} value={v} min={0} max={20} onChange={(x) => setF((s) => s.map((y, j) => (j === i ? x : y)))} />
        ))}
      </div>
      {!withMean && (
        <label className="m-geo-check">
          <input type="checkbox" checked={poly} onChange={(e) => setPoly(e.target.checked)} /> {t.polygon}
        </label>
      )}
      {withMean && (
        <div className="table-wrap">
          <table className="m-stat-table">
            <thead>
              <tr>
                <th>{t.classes}</th>
                <th>{t.freq}</th>
                <th>{t.mid}</th>
                <th>{t.fx}</th>
              </tr>
            </thead>
            <tbody>
              {f.map((v, i) => (
                <tr key={i}>
                  <td>{CLASSES[i]}</td>
                  <td>{v}</td>
                  <td>{MIDS[i]}</td>
                  <td>{v * MIDS[i]}</td>
                </tr>
              ))}
              <tr>
                <td>
                  <b>{t.total}</b>
                </td>
                <td>
                  <b>{n}</b>
                </td>
                <td />
                <td>
                  <b>{sfx}</b>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <ul className="m-graph-notes">
        {withMean ? <li>{n ? t.mean(sfx, n, String(f2(mean))) : t.noData}</li> : <li>{t.totalF(n)}</li>}
        {!withMean && best >= 0 && <li>{t.modal(CLASSES[best])}</li>}
        <li className="m-graph-hint">{t.hint}</li>
      </ul>
      <button className="m-graph-reset" onClick={() => setF(start)}>{t.reset}</button>
    </>
  );
}

/* ───────── dice and coin ───────── */
function ChanceLab({ t, coin }: { t: (typeof T)[Lang]; coin: boolean }) {
  const faces = coin ? 2 : 6;
  const [counts, setCounts] = useState<number[]>(Array(faces).fill(0));
  const [last, setLast] = useState<number | null>(null);
  const n = counts.reduce((a, b) => a + b, 0);
  const label = (i: number) => (coin ? [t.heads, t.tails][i] : String(i + 1));
  const roll = (times: number) => {
    const next = [...counts];
    let r = 0;
    for (let k = 0; k < times; k++) {
      r = Math.floor(Math.random() * faces);
      next[r]++;
    }
    setCounts(next);
    setLast(r);
  };
  const p = 1 / faces;
  const H = 230;
  const bw = coin ? 90 : 40;
  const gap = coin ? 40 : 14;
  const x0 = (SIZE - (faces * bw + (faces - 1) * gap)) / 2;
  const py = (rel: number) => f2(280 - rel * H * (coin ? 1.6 : 3.2));
  return (
    <>
      <div className="m-dice-last" aria-live="polite">
        <span>{t.last}</span>
        <b>{last === null ? "–" : label(last)}</b>
      </div>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="m-graph-svg" role="img" aria-label={coin ? t.title.coin : t.title.dice}>
        <line x1={20} y1={280} x2={340} y2={280} stroke="currentColor" strokeWidth={1.6} opacity={0.6} />
        {counts.map((c, i) => {
          const rel = n ? c / n : 0;
          return (
            <g key={i}>
              <rect x={x0 + i * (bw + gap)} y={py(rel)} width={bw} height={f2(280 - py(rel))} rx={4} fill={COLORS[i % COLORS.length]} />
              <text x={x0 + i * (bw + gap) + bw / 2} y={py(rel) - 5} textAnchor="middle" fontSize={11} fontWeight={800} fill="currentColor">
                {n ? f2(rel) : ""}
              </text>
              <text x={x0 + i * (bw + gap) + bw / 2} y={298} textAnchor="middle" fontSize={13} fontWeight={800} fill="currentColor">
                {label(i)}
              </text>
            </g>
          );
        })}
        <line x1={20} y1={py(p)} x2={340} y2={py(p)} stroke="var(--g3)" strokeWidth={2.4} strokeDasharray="7 5" />
        <text x={338} y={py(p) - 6} textAnchor="end" fontSize={11} fontWeight={800} fill="var(--g3)">{coin ? "½" : "1/6"} = {f2(p)}</text>
      </svg>
      <div className="m-steps-bar" style={{ justifyContent: "center" }}>
        <button className="m-steps-next" onClick={() => roll(1)}>{coin ? t.toss1 : t.roll1}</button>
        <button className="m-steps-all" onClick={() => roll(10)}>{coin ? t.toss10 : t.roll10}</button>
        <button className="m-steps-all" onClick={() => roll(100)}>{coin ? t.toss100 : t.roll100}</button>
        <button className="m-steps-all" onClick={() => { setCounts(Array(faces).fill(0)); setLast(null); }}>{t.reset}</button>
      </div>
      <ul className="m-graph-notes">
        <li>{coin ? t.tosses(n) : t.rolls(n)}</li>
        {n > 0 &&
          counts.map((c, i) => (
            <li key={i}>{t.chance(label(i), c, n, String(f2(c / n)), coin ? "1/2 = 0.5" : "1/6 = 0.17")}</li>
          ))}
        <li className="m-graph-hint">{coin ? t.settleCoin : t.settle}</li>
      </ul>
    </>
  );
}

export default function StatLab({ kind, lang = "en" }: StatLabProps) {
  const t = T[lang];
  return (
    <figure className="m-graph" data-kind={kind}>
      <figcaption>{t.title[kind]}</figcaption>
      {kind === "pie" && <PieLab t={t} />}
      {kind === "histogram" && <FreqLab t={t} withMean={false} />}
      {kind === "mean" && <FreqLab t={t} withMean />}
      {kind === "dice" && <ChanceLab t={t} coin={false} />}
      {kind === "coin" && <ChanceLab t={t} coin />}
    </figure>
  );
}
