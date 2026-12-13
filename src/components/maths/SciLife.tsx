"use client";

import { useEffect, useRef, useState } from "react";
import { Choice, Frame, Notes, Slider, clamp, f2, num, tx, type Lang } from "./kit";

/**
 * Chemistry and biology tools for the Science notes (placed by the content build, see scripts/science-widgets.mjs):
 *   atom            build the atoms of the first 20 elements: electrons in shells, group, period
 *   ph              the pH scale: indicator colours and everyday substances
 *   foodtest        pick a test and a food, add the reagent and see the colour
 *   balance         balance chemical equations: atoms on both sides must match
 *   rate            temperature, concentration, particle size and catalyst: how fast is the reaction?
 *   punnett         a Punnett square: cross two parents
 *   photosynthesis  light, carbon dioxide and temperature: which one limits the rate?
 *   particles       particles of a solid, a liquid and a gas as the temperature changes
 */

export type SciLifeProps = { kind: "atom" | "ph" | "foodtest" | "balance" | "rate" | "punnett" | "photosynthesis" | "particles"; lang?: Lang };

const S = 360;

/* ───────── atoms ───────── */
const EL = [
  ["H", "Hydrogen", "ஐதரசன்", 1],
  ["He", "Helium", "ஈலியம்", 4],
  ["Li", "Lithium", "இலிதியம்", 7],
  ["Be", "Beryllium", "பெரிலியம்", 9],
  ["B", "Boron", "போரோன்", 11],
  ["C", "Carbon", "காபன்", 12],
  ["N", "Nitrogen", "நைதரசன்", 14],
  ["O", "Oxygen", "ஒட்சிசன்", 16],
  ["F", "Fluorine", "புளோரின்", 19],
  ["Ne", "Neon", "நியோன்", 20],
  ["Na", "Sodium", "சோடியம்", 23],
  ["Mg", "Magnesium", "மக்னீசியம்", 24],
  ["Al", "Aluminium", "அலுமினியம்", 27],
  ["Si", "Silicon", "சிலிக்கன்", 28],
  ["P", "Phosphorus", "பொசுபரசு", 31],
  ["S", "Sulphur", "கந்தகம்", 32],
  ["Cl", "Chlorine", "குளோரின்", 35],
  ["Ar", "Argon", "ஆகன்", 40],
  ["K", "Potassium", "பொற்றாசியம்", 39],
  ["Ca", "Calcium", "கல்சியம்", 40],
] as const;
const METAL = new Set([3, 4, 11, 12, 13, 19, 20]);
const METALLOID = new Set([5, 14]);

function shellsOf(z: number) {
  const out: number[] = [];
  let left = z;
  for (const cap of [2, 8, 8, 2]) {
    if (left <= 0) break;
    out.push(Math.min(cap, left));
    left -= cap;
  }
  return out;
}

function Atom({ lang }: { lang: Lang }) {
  const [z, setZ] = useState(11);
  const [sym, name, taName, mass] = EL[z - 1];
  const shells = shellsOf(z);
  const outer = shells[shells.length - 1];
  const group = z === 2 ? 18 : outer <= 2 ? outer : 10 + outer;
  const valency = outer <= 4 ? outer : 8 - outer;
  const kind = METAL.has(z) ? tx(lang, "metal", "உலோகம்") : METALLOID.has(z) ? tx(lang, "metalloid", "உலோகப்போலி") : tx(lang, "non-metal", "அலோகம்");
  return (
    <>
      <svg viewBox={`0 0 ${S} ${S}`} className="m-graph-svg" role="img" aria-label={`${sym}: ${shells.join(",")}`}>
        {shells.map((n, i) => {
          const r = 44 + i * 36;
          return (
            <g key={i}>
              <circle cx={180} cy={180} r={r} fill="none" stroke="currentColor" opacity={0.35} strokeWidth={1.6} />
              {Array.from({ length: n }, (_, k) => {
                const a = (k / n) * 2 * Math.PI - Math.PI / 2 + i * 0.4;
                return <circle key={k} cx={f2(180 + r * Math.cos(a))} cy={f2(180 + r * Math.sin(a))} r={5.5} fill="var(--g2)" stroke="var(--bg, #150f28)" strokeWidth={1.2} />;
              })}
            </g>
          );
        })}
        <circle cx={180} cy={180} r={30} fill="var(--g1)" />
        <text x={180} y={177} textAnchor="middle" fontSize={20} fontWeight={900} fill="#1c1233">{sym}</text>
        <text x={180} y={194} textAnchor="middle" fontSize={10} fontWeight={800} fill="#1c1233">{z}p {mass - z}n</text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Atomic number (protons)", "அணு எண் (புரோத்தன்கள்)")} value={z} min={1} max={20} onChange={setZ} />
      </div>
      <Notes
        items={[
          `${tx(lang, name, taName)} (${sym}):  ${z} ${tx(lang, "protons", "புரோத்தன்கள்")}, ${mass - z} ${tx(lang, "neutrons", "நியூத்திரன்கள்")}, ${z} ${tx(lang, "electrons", "இலத்திரன்கள்")}`,
          `${tx(lang, "Electronic configuration", "இலத்திரன் அமைப்பு")}: ${shells.join(", ")}`,
          `${tx(lang, "Period", "ஆவர்த்தனம்")} ${shells.length} · ${tx(lang, "Group", "கூட்டம்")} ${group} · ${tx(lang, "outer electrons", "வெளிச்சுற்று இலத்திரன்கள்")} ${outer}`,
          `${tx(lang, "Valency", "இணைதிறன்")}: ${valency} · ${kind}`,
        ]}
      />
    </>
  );
}

/* ───────── pH scale ───────── */
const STOPS: [number, [number, number, number]][] = [
  [0, [225, 29, 29]],
  [3, [249, 115, 22]],
  [5, [250, 204, 21]],
  [6.5, [163, 230, 53]],
  [7, [34, 197, 94]],
  [8, [20, 184, 166]],
  [10, [59, 130, 246]],
  [12, [124, 58, 237]],
  [14, [88, 28, 135]],
];
function phColor(p: number) {
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, c1] = STOPS[i];
    const [p0, c0] = STOPS[i - 1];
    if (p <= p1) {
      const k = (p - p0) / (p1 - p0);
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(",")})`;
    }
  }
  return "rgb(88,28,135)";
}
const SUBST: [number, string, string][] = [
  [0, "Battery acid", "மின்கல அமிலம்"],
  [1.5, "Stomach acid", "இரைப்பை அமிலம்"],
  [2.5, "Lemon juice", "தோடம்பழச் சாறு"],
  [3, "Vinegar", "காடி"],
  [4, "Tomato", "தக்காளி"],
  [5, "Black coffee", "கறுப்புக் கோப்பி"],
  [6.5, "Milk", "பால்"],
  [7, "Pure water", "தூய நீர்"],
  [7.4, "Blood", "இரத்தம்"],
  [8.3, "Baking soda", "சமையல் சோடா"],
  [10, "Soapy water", "சவர்க்காரத் தண்ணீர்"],
  [11, "Ammonia solution", "அமோனியாக் கரைசல்"],
  [13, "Bleach", "வெளுக்கும் மருந்து"],
  [14, "Sodium hydroxide", "சோடியம் ஐதரொட்சைட்டு"],
];

function Ph({ lang }: { lang: Lang }) {
  const [ph, setPh] = useState(7);
  const near = SUBST.reduce((a, b) => (Math.abs(b[0] - ph) < Math.abs(a[0] - ph) ? b : a));
  const nature =
    ph < 7
      ? ph <= 2
        ? tx(lang, "strong acid", "வலிய அமிலம்")
        : tx(lang, "weak acid", "மென் அமிலம்")
      : ph > 7
        ? ph >= 12
          ? tx(lang, "strong base (alkali)", "வலிய காரம்")
          : tx(lang, "weak base (alkali)", "மென் காரம்")
        : tx(lang, "neutral", "நடுநிலை");
  const col = phColor(ph);
  return (
    <>
      <svg viewBox={`0 0 ${S} 220`} className="m-graph-svg" style={{ aspectRatio: "360 / 220" }} role="img" aria-label={`pH ${ph}`}>
        <defs>
          <linearGradient id="m-ph-bar" x1="0" x2="1">
            {STOPS.map(([p, c]) => (
              <stop key={p} offset={`${(p / 14) * 100}%`} stopColor={`rgb(${c.join(",")})`} />
            ))}
          </linearGradient>
        </defs>
        <rect x={20} y={20} width={320} height={26} rx={6} fill="url(#m-ph-bar)" />
        {Array.from({ length: 15 }, (_, i) => i).map((i) => (
          <text key={i} x={f2(20 + (i / 14) * 320)} y={62} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.8}>{i}</text>
        ))}
        <polygon points={`${f2(20 + (ph / 14) * 320)},48 ${f2(14 + (ph / 14) * 320)},38 ${f2(26 + (ph / 14) * 320)},38`} fill="currentColor" />
        {/* test tube with universal indicator */}
        <g transform="translate(60 90)">
          <rect x={0} y={0} width={44} height={110} rx={6} fill="none" stroke="currentColor" strokeWidth={2.2} />
          <rect x={3} y={30} width={38} height={77} rx={4} fill={col} style={{ transition: "fill .4s" }} />
          <text x={22} y={130} textAnchor="middle" fontSize={10} fill="currentColor">{tx(lang, "universal indicator", "பொதுக் காட்டி")}</text>
        </g>
        {/* litmus papers */}
        <g transform="translate(170 96)">
          <rect x={0} y={0} width={46} height={26} rx={3} fill={ph > 7 ? "#3b82f6" : "#ef4444"} style={{ transition: "fill .4s" }} />
          <text x={52} y={17} fontSize={11} fill="currentColor">{tx(lang, "red litmus", "சிவப்பு லிட்மசு")} → {ph > 7 ? tx(lang, "blue", "நீலம்") : tx(lang, "stays red", "சிவப்பு")}</text>
          <rect x={0} y={44} width={46} height={26} rx={3} fill={ph < 7 ? "#ef4444" : "#3b82f6"} style={{ transition: "fill .4s" }} />
          <text x={52} y={61} fontSize={11} fill="currentColor">{tx(lang, "blue litmus", "நீல லிட்மசு")} → {ph < 7 ? tx(lang, "red", "சிவப்பு") : tx(lang, "stays blue", "நீலம்")}</text>
        </g>
      </svg>
      <div className="m-graph-sliders">
        <Slider label="pH" value={ph} min={0} max={14} step={0.5} tone={col} onChange={setPh} />
      </div>
      <Notes
        items={[
          `pH ${num(ph, 1)}: ${nature}`,
          tx(lang, `Nearest everyday example: ${near[1]} (pH ${near[0]})`, `அண்மையான அன்றாட எடுத்துக்காட்டு: ${near[2]} (pH ${near[0]})`),
          `[H⁺] = 10⁻${num(ph, 1)} mol dm⁻³`,
          tx(lang, "Lower pH = more acidic. Higher pH = more alkaline. Each step is 10 times.", "pH குறையக் குறைய அமிலத்தன்மை கூடும்; pH கூடக் கூட காரத்தன்மை கூடும். ஒவ்வொரு படியும் 10 மடங்கு."),
        ]}
      />
    </>
  );
}

/* ───────── food tests ───────── */
type FoodKey = "starch" | "sugar" | "protein" | "lipid" | "vitc";
const TESTS: Record<string, { en: string; ta: string; reagent: [string, string]; finds: FoodKey; before: string; after: string; result: [string, string]; none: [string, string]; heat?: boolean }> = {
  iodine: { en: "Iodine (starch)", ta: "அயடின் (மாப்பொருள்)", reagent: ["a few drops of iodine solution", "சில துளி அயடின் கரைசல்"], finds: "starch", before: "#b45309", after: "#1e1b4b", result: ["turns blue-black", "நீலக் கறுப்பாக மாறும்"], none: ["stays orange-brown", "செம்பழுப்பாகவே இருக்கும்"] },
  benedict: { en: "Benedict's (reducing sugar)", ta: "பெனடிக்ற் (ஒடுக்கும் வெல்லம்)", reagent: ["Benedict's solution, then heat in a water bath", "பெனடிக்ற் கரைசல்; பின் நீர்த்தொட்டியில் வெப்பமாக்கு"], finds: "sugar", before: "#2563eb", after: "#b91c1c", result: ["blue → green → yellow → brick-red precipitate", "நீலம் → பச்சை → மஞ்சள் → செங்கல்நிற வீழ்படிவு"], none: ["stays blue", "நீலமாகவே இருக்கும்"], heat: true },
  biuret: { en: "Biuret (protein)", ta: "பயூரற் (புரதம்)", reagent: ["sodium hydroxide, then a little copper sulphate", "சோடியம் ஐதரொட்சைட்டு; பின் சிறிது செப்புச் சல்பேற்று"], finds: "protein", before: "#60a5fa", after: "#7e22ce", result: ["turns violet / purple", "ஊதா நிறமாக மாறும்"], none: ["stays blue", "நீலமாகவே இருக்கும்"] },
  ethanol: { en: "Ethanol emulsion (fat / oil)", ta: "எதனோல் குழம்பு (கொழுப்பு / எண்ணெய்)", reagent: ["ethanol, shake, then add water", "எதனோல்; குலுக்கி, பின் நீர் சேர்"], finds: "lipid", before: "#e5e7eb", after: "#ffffff", result: ["a cloudy white emulsion forms", "கலங்கலான வெண் குழம்பு உருவாகும்"], none: ["stays clear", "தெளிவாகவே இருக்கும்"] },
  dcpip: { en: "DCPIP (vitamin C)", ta: "DCPIP (வைட்டமின் C)", reagent: ["a few drops of blue DCPIP", "சில துளி நீல DCPIP"], finds: "vitc", before: "#1d4ed8", after: "#e5e7eb", result: ["the blue colour disappears (colourless)", "நீல நிறம் மறையும் (நிறமற்றது)"], none: ["stays blue", "நீலமாகவே இருக்கும்"] },
};
const FOODS: Record<string, { en: string; ta: string; has: FoodKey[] }> = {
  rice: { en: "Boiled rice", ta: "அவித்த சோறு", has: ["starch"] },
  glucose: { en: "Glucose solution", ta: "குளுக்கோசுக் கரைசல்", has: ["sugar"] },
  egg: { en: "Egg white", ta: "முட்டை வெண்கரு", has: ["protein"] },
  oil: { en: "Coconut oil", ta: "தேங்காய் எண்ணெய்", has: ["lipid"] },
  orange: { en: "Orange juice", ta: "தோடம்பழச் சாறு", has: ["sugar", "vitc"] },
  milk: { en: "Milk", ta: "பால்", has: ["protein", "lipid", "sugar"] },
  water: { en: "Pure water", ta: "தூய நீர்", has: [] },
};

function FoodTest({ lang }: { lang: Lang }) {
  const [test, setTest] = useState("iodine");
  const [food, setFood] = useState("rice");
  const [done, setDone] = useState(false);
  const T = TESTS[test];
  const positive = FOODS[food].has.includes(T.finds);
  const colour = !done ? T.before : positive ? T.after : T.before;
  return (
    <>
      <Choice options={Object.entries(TESTS).map(([k, v]) => [k, tx(lang, v.en, v.ta)] as [string, string])} value={test} onChange={(v) => { setTest(v); setDone(false); }} />
      <Choice options={Object.entries(FOODS).map(([k, v]) => [k, tx(lang, v.en, v.ta)] as [string, string])} value={food} onChange={(v) => { setFood(v); setDone(false); }} />
      <svg viewBox={`0 0 ${S} 200`} className="m-graph-svg" style={{ aspectRatio: "360 / 200" }} role="img" aria-label={tx(lang, "Test tube", "சோதனைக் குழாய்")}>
        <g transform="translate(150 20)">
          <rect x={0} y={0} width={60} height={150} rx={10} fill="none" stroke="currentColor" strokeWidth={3} />
          <rect x={4} y={50} width={52} height={96} rx={8} fill={colour} stroke={colour === "#ffffff" || colour === "#e5e7eb" ? "currentColor" : "none"} strokeOpacity={0.3} style={{ transition: "fill 1.4s ease" }} />
        </g>
        <text x={180} y={190} textAnchor="middle" fontSize={12} fill="currentColor">{tx(lang, FOODS[food].en, FOODS[food].ta)} + {tx(lang, T.en, T.ta).split(" (")[0]}</text>
      </svg>
      <div className="m-steps-bar">
        <button className="m-steps-next" onClick={() => setDone(true)} disabled={done}>
          {tx(lang, `Add: ${T.reagent[0]}`, `சேர்: ${T.reagent[1]}`)}
        </button>
        {done && <button className="m-steps-all" onClick={() => setDone(false)}>{tx(lang, "Start again", "மீண்டும் தொடங்கு")}</button>}
      </div>
      <Notes
        items={[
          done && (positive ? `✓ ${tx(lang, `Positive: ${T.result[0]}`, `நேர்: ${T.result[1]}`)}` : `✗ ${tx(lang, `Negative: ${T.none[0]}`, `எதிர்: ${T.none[1]}`)}`),
          done && positive && tx(lang, `So this food contains ${T.finds === "sugar" ? "a reducing sugar" : T.finds === "vitc" ? "vitamin C" : T.finds === "lipid" ? "fat/oil" : T.finds}.`, "எனவே இவ்வுணவில் இப்பதார்த்தம் உண்டு."),
          !done && tx(lang, "Predict first: will this food give a positive result? Then add the reagent.", "முதலில் ஊகியுங்கள்: இவ்வுணவு நேர் முடிவைத் தருமா? பின்னர் சோதனைப்பொருளைச் சேருங்கள்."),
        ]}
      />
    </>
  );
}

/* ───────── balancing equations ───────── */
type Species = [string, Record<string, number>];
const EQS: { left: Species[]; right: Species[]; answer: number[] }[] = [
  { left: [["H₂", { H: 2 }], ["O₂", { O: 2 }]], right: [["H₂O", { H: 2, O: 1 }]], answer: [2, 1, 2] },
  { left: [["Mg", { Mg: 1 }], ["O₂", { O: 2 }]], right: [["MgO", { Mg: 1, O: 1 }]], answer: [2, 1, 2] },
  { left: [["N₂", { N: 2 }], ["H₂", { H: 2 }]], right: [["NH₃", { N: 1, H: 3 }]], answer: [1, 3, 2] },
  { left: [["CH₄", { C: 1, H: 4 }], ["O₂", { O: 2 }]], right: [["CO₂", { C: 1, O: 2 }], ["H₂O", { H: 2, O: 1 }]], answer: [1, 2, 1, 2] },
  { left: [["Fe", { Fe: 1 }], ["O₂", { O: 2 }]], right: [["Fe₂O₃", { Fe: 2, O: 3 }]], answer: [4, 3, 2] },
];

function Balance({ lang }: { lang: Lang }) {
  const [which, setWhich] = useState(0);
  const eq = EQS[which];
  const all = [...eq.left, ...eq.right];
  const [co, setCo] = useState<number[]>(all.map(() => 1));
  const pick = (i: number) => {
    setWhich(i);
    setCo([...EQS[i].left, ...EQS[i].right].map(() => 1));
  };
  const count = (side: Species[], offset: number) => {
    const t: Record<string, number> = {};
    side.forEach(([, atoms], i) => {
      for (const [el, n] of Object.entries(atoms)) t[el] = (t[el] || 0) + n * co[offset + i];
    });
    return t;
  };
  const L = count(eq.left, 0);
  const R = count(eq.right, eq.left.length);
  const elements = [...new Set([...Object.keys(L), ...Object.keys(R)])];
  const balanced = elements.every((e) => L[e] === R[e]);
  const set = (i: number, d: number) => setCo((c) => c.map((v, j) => (j === i ? clamp(v + d, 1, 9) : v)));
  const term = (sp: Species, i: number) => (
    <span key={i} className="m-bal-term">
      <button aria-label="−" onClick={() => set(i, -1)}>−</button>
      <b>{co[i]}</b>
      <button aria-label="+" onClick={() => set(i, 1)}>+</button>
      <span className="m-bal-f">{sp[0]}</span>
    </span>
  );
  return (
    <>
      <Choice options={EQS.map((e, i) => [i, [...e.left, ...e.right].map((x) => x[0]).slice(0, 4).join(" ")] as [number, string])} value={which} onChange={pick} />
      <div className="m-bal">
        {eq.left.map((sp, i) => <span key={i}>{i > 0 && <span className="m-bal-op">+</span>}{term(sp, i)}</span>)}
        <span className="m-bal-op">→</span>
        {eq.right.map((sp, i) => <span key={i}>{i > 0 && <span className="m-bal-op">+</span>}{term(sp, eq.left.length + i)}</span>)}
      </div>
      <div className="table-wrap">
        <table className="m-stat-table">
          <thead>
            <tr>
              <th>{tx(lang, "Atoms of", "அணுக்கள்")}</th>
              <th>{tx(lang, "Left", "இடது")}</th>
              <th>{tx(lang, "Right", "வலது")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {elements.map((e) => (
              <tr key={e}>
                <td><b>{e}</b></td>
                <td>{L[e] ?? 0}</td>
                <td>{R[e] ?? 0}</td>
                <td style={{ color: L[e] === R[e] ? "var(--g3)" : "#f87171", fontWeight: 800 }}>{L[e] === R[e] ? "✓" : "✗"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-mark-result" data-result={balanced ? "right" : ""} aria-live="polite">
        {balanced ? tx(lang, "Balanced! The same number of each atom on both sides.", "சமநிலை! இருபக்கமும் ஒவ்வோர் அணுவும் சம எண்ணிக்கையில் உள்ளது.") : tx(lang, "Not balanced yet: change the numbers in front of the formulae (never the small numbers inside them).", "இன்னும் சமநிலையில்லை: சூத்திரங்களின் முன்னுள்ள எண்களை மாற்றுங்கள் (அவற்றினுள்ளிருக்கும் சிறிய எண்களை அல்ல).")}
      </p>
    </>
  );
}

/* ───────── rate of reaction ───────── */
function Rate({ lang }: { lang: Lang }) {
  const [T, setT] = useState(20);
  const [c, setC] = useState(1);
  const [size, setSize] = useState(1);
  const [cat, setCat] = useState(false);
  const k = 0.1 * 2 ** ((T - 20) / 10) * c * size * (cat ? 3 : 1);
  const k0 = 0.1;
  const px = (t: number) => f2(40 + t * 14);
  const py = (y: number) => f2(290 - y * 240);
  const curve = (kk: number) => Array.from({ length: 41 }, (_, i) => `${px(i / 2)},${py(1 - Math.exp(-kk * (i / 2)))}`).join(" ");
  const factor = k / k0;
  return (
    <>
      <svg viewBox={`0 0 ${S} ${S}`} className="m-graph-svg" role="img" aria-label={tx(lang, "Product against time", "விளைவு – நேரம்")}>
        <line x1={40} y1={290} x2={340} y2={290} stroke="currentColor" strokeWidth={1.8} opacity={0.6} />
        <line x1={40} y1={40} x2={40} y2={290} stroke="currentColor" strokeWidth={1.8} opacity={0.6} />
        <polyline points={curve(k0)} fill="none" stroke="var(--g2)" strokeWidth={3} strokeDasharray="7 5" />
        <polyline points={curve(k)} fill="none" stroke="var(--g1)" strokeWidth={3.4} strokeLinejoin="round" />
        <text x={340} y={284} textAnchor="end" fontSize={11} fontStyle="italic" fill="currentColor">{tx(lang, "time", "நேரம்")}</text>
        <text x={46} y={34} fontSize={11} fontStyle="italic" fill="currentColor">{tx(lang, "product formed", "உருவான விளைவு")}</text>
        <text x={330} y={64} textAnchor="end" fontSize={11} fill="var(--g2)">{tx(lang, "- - normal conditions", "- - சாதாரண நிபந்தனை")}</text>
        <text x={330} y={80} textAnchor="end" fontSize={11} fill="var(--g1)">{tx(lang, "— your conditions", "— உங்கள் நிபந்தனை")}</text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Temperature", "வெப்பநிலை")} value={T} min={10} max={80} step={10} unit="°C" onChange={setT} />
        <Slider label={tx(lang, "Concentration", "செறிவு")} value={c} min={0.5} max={2} step={0.5} unit="mol dm⁻³" onChange={setC} />
      </div>
      <Choice options={[[1, tx(lang, "Big lumps", "பெரிய துண்டுகள்")], [2, tx(lang, "Small pieces", "சிறு துண்டுகள்")], [4, tx(lang, "Powder", "தூள்")]]} value={size} onChange={setSize} />
      <label className="m-geo-check">
        <input type="checkbox" checked={cat} onChange={(e) => setCat(e.target.checked)} /> {tx(lang, "Add a catalyst", "ஒரு ஊக்கியைச் சேர்")}
      </label>
      <Notes
        items={[
          tx(lang, `This reaction is ${num(factor, 1)} × as fast as normal.`, `இவ்வினை சாதாரணத்தை விட ${num(factor, 1)} மடங்கு வேகமானது.`),
          tx(lang, "Hotter, stronger solutions, smaller pieces and a catalyst all make more particle collisions successful, so the reaction is faster.", "வெப்பமாக்கல், செறிவு கூட்டல், துண்டுகளைச் சிறிதாக்கல், ஊக்கி ஆகியன மோதல்களை அதிகரிப்பதால் வினை வேகமாகும்."),
        ]}
      />
    </>
  );
}

/* ───────── Punnett square ───────── */
const GENO = ["TT", "Tt", "tt"];
function Punnett({ lang }: { lang: Lang }) {
  const [p1, setP1] = useState("Tt");
  const [p2, setP2] = useState("Tt");
  const g1 = p1.split("");
  const g2 = p2.split("");
  const cells = g2.flatMap((b) => g1.map((a) => [a, b].sort().join("")));
  const norm = (x: string) => (x === "tT" ? "Tt" : x);
  const kids = cells.map(norm);
  const cnt = (g: string) => kids.filter((k) => k === g).length;
  const tall = kids.filter((k) => k.includes("T")).length;
  return (
    <>
      <p className="m-mark-q" style={{ fontSize: "0.95rem" }}>{tx(lang, "T = tall (dominant), t = short (recessive)", "T = உயரம் (ஆட்சியுள்ளது), t = குட்டை (ஆட்சியற்றது)")}</p>
      <div className="m-punnett-pick">
        <div>
          <b>{tx(lang, "Parent 1", "பெற்றோர் 1")}</b>
          <Choice options={GENO.map((g) => [g, g] as [string, string])} value={p1} onChange={setP1} />
        </div>
        <div>
          <b>{tx(lang, "Parent 2", "பெற்றோர் 2")}</b>
          <Choice options={GENO.map((g) => [g, g] as [string, string])} value={p2} onChange={setP2} />
        </div>
      </div>
      <div className="m-punnett" role="table" aria-label="Punnett square">
        <span />
        {g1.map((a, i) => <b key={i} className="m-punnett-h">{a}</b>)}
        {g2.map((b, j) => (
          <span key={j} style={{ display: "contents" }}>
            <b className="m-punnett-h">{b}</b>
            {g1.map((a, i) => {
              const k = norm([a, b].sort().join(""));
              return <span key={i} className="m-punnett-c" data-dom={k.includes("T")}>{k}</span>;
            })}
          </span>
        ))}
      </div>
      <Notes
        items={[
          tx(lang, `Genotypes: TT ${cnt("TT")} : Tt ${cnt("Tt")} : tt ${cnt("tt")}  (out of 4)`, `மரபுவகை: TT ${cnt("TT")} : Tt ${cnt("Tt")} : tt ${cnt("tt")}  (4 இல்)`),
          tx(lang, `Phenotypes: tall ${tall} : short ${4 - tall}`, `புறத்தோற்றம்: உயரம் ${tall} : குட்டை ${4 - tall}`),
          tx(lang, `Chance of a short plant: ${4 - tall} in 4 = ${(4 - tall) * 25}%`, `குட்டைத் தாவரம் கிடைக்கும் வாய்ப்பு: 4 இல் ${4 - tall} = ${(4 - tall) * 25}%`),
        ]}
      />
    </>
  );
}

/* ───────── photosynthesis: limiting factors ───────── */
function Photo({ lang }: { lang: Lang }) {
  const [light, setLight] = useState(4);
  const [co2, setCo2] = useState(2);
  const [temp, setTemp] = useState(25);
  const tf = temp <= 35 ? clamp((temp - 5) / 30, 0, 1) : temp <= 45 ? 1 - (temp - 35) / 10 : 0;
  const capT = 10 * tf;
  const capC = co2 * 3.5;
  const cap = Math.min(capT, capC);
  const rate = Math.min(light, cap);
  const limiting = light < cap ? "light" : capC <= capT ? "co2" : "temp";
  const px = (x: number) => f2(40 + x * 29);
  const py = (y: number) => f2(290 - y * 24);
  const pts = Array.from({ length: 11 }, (_, x) => `${px(x)},${py(Math.min(x, cap))}`).join(" ");
  return (
    <>
      <svg viewBox={`0 0 ${S} ${S}`} className="m-graph-svg" role="img" aria-label={tx(lang, "Rate of photosynthesis against light", "ஒளித்தொகுப்பு வீதம் – ஒளி")}>
        <line x1={40} y1={290} x2={340} y2={290} stroke="currentColor" strokeWidth={1.8} opacity={0.6} />
        <line x1={40} y1={40} x2={40} y2={290} stroke="currentColor" strokeWidth={1.8} opacity={0.6} />
        <polyline points={pts} fill="none" stroke="var(--g1)" strokeWidth={3.4} strokeLinejoin="round" />
        <line x1={px(light)} y1={290} x2={px(light)} y2={py(rate)} stroke="var(--g2)" strokeWidth={2} strokeDasharray="5 4" />
        <circle cx={px(light)} cy={py(rate)} r={7} fill="var(--g1)" stroke="var(--bg, #150f28)" strokeWidth={1.6} />
        <text x={340} y={284} textAnchor="end" fontSize={11} fontStyle="italic" fill="currentColor">{tx(lang, "light intensity", "ஒளிச்செறிவு")}</text>
        <text x={46} y={34} fontSize={11} fontStyle="italic" fill="currentColor">{tx(lang, "rate of photosynthesis", "ஒளித்தொகுப்பு வீதம்")}</text>
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Light", "ஒளி")} value={light} min={0} max={10} onChange={setLight} />
        <Slider label={tx(lang, "Temperature", "வெப்பநிலை")} value={temp} min={10} max={50} step={5} unit="°C" onChange={setTemp} />
      </div>
      <Choice options={[[1, tx(lang, "Low CO₂", "குறைந்த CO₂")], [2, tx(lang, "Medium CO₂", "நடுத்தர CO₂")], [3, tx(lang, "High CO₂", "கூடிய CO₂")]]} value={co2} onChange={setCo2} />
      <Notes
        items={[
          tx(lang, `Rate = ${num(rate, 1)}`, `வீதம் = ${num(rate, 1)}`),
          limiting === "light"
            ? tx(lang, "Light is the limiting factor: more light would speed up photosynthesis.", "ஒளியே வரையறுக்கும் காரணி: ஒளியைக் கூட்டினால் ஒளித்தொகுப்பு வேகமாகும்.")
            : limiting === "co2"
              ? tx(lang, "Carbon dioxide is the limiting factor: more light will not help; add CO₂.", "காபனீரொட்சைட்டே வரையறுக்கும் காரணி: ஒளியைக் கூட்டிப் பயனில்லை; CO₂ ஐக் கூட்டுக.")
              : tx(lang, temp > 40 ? "Too hot: the enzymes are damaged." : "Temperature is the limiting factor: warm it up.", temp > 40 ? "மிக வெப்பம்: நொதியங்கள் சேதமடைகின்றன." : "வெப்பநிலையே வரையறுக்கும் காரணி: வெப்பமாக்குக."),
          tx(lang, "The factor in shortest supply sets the rate: the graph levels off.", "மிகக் குறைவாக உள்ள காரணியே வீதத்தை நிர்ணயிக்கும்: வரைபு தட்டையாகும்."),
        ]}
      />
    </>
  );
}

/* ───────── particles of solids, liquids and gases ───────── */
const tri = (x: number) => {
  const m = ((x % 2) + 2) % 2;
  return m < 1 ? m : 2 - m;
};
function Particles({ lang }: { lang: Lang }) {
  const [temp, setTemp] = useState(25);
  const [t, setT] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    let prev = 0;
    const step = (now: number) => {
      const dt = prev ? (now - prev) / 1000 : 0;
      prev = now;
      setT((x) => x + dt);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, []);
  const state = temp < 0 ? "solid" : temp < 100 ? "liquid" : "gas";
  const N = 36;
  const speed = Math.sqrt(temp + 273) / 16;
  const pts = Array.from({ length: N }, (_, i) => {
    const gx = i % 6;
    const gy = Math.floor(i / 6);
    if (state === "solid") {
      const A = 1.5 + Math.max(0, temp + 20) / 60;
      return [60 + gx * 40 + A * Math.sin(8 * t + i), 40 + gy * 40 + A * Math.cos(9 * t + i * 2)];
    }
    if (state === "liquid") {
      return [60 + gx * 40 + 12 * Math.sin(1.3 * t * speed * 4 + i * 1.7), 110 + gy * 24 + 9 * Math.cos(1.1 * t * speed * 4 + i * 2.3)];
    }
    const sx = 0.35 + ((i * 37) % 11) / 14;
    const sy = 0.3 + ((i * 53) % 13) / 16;
    return [20 + 280 * tri(((i * 29) % 100) / 100 * 2 + t * speed * sx), 20 + 190 * tri(((i * 71) % 100) / 100 * 2 + t * speed * sy)];
  });
  return (
    <>
      <svg viewBox={`0 0 ${S} 250`} className="m-graph-svg" style={{ aspectRatio: "360 / 250" }} role="img" aria-label={state}>
        <rect x={20} y={10} width={320} height={220} rx={10} fill="none" stroke="currentColor" opacity={0.4} strokeWidth={2} />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={f2(Math.min(330, Math.max(30, x)))} cy={f2(Math.min(220, Math.max(20, y)))} r={8} fill={state === "solid" ? "var(--g2)" : state === "liquid" ? "var(--g3)" : "var(--g1)"} stroke="var(--bg, #150f28)" strokeWidth={1.2} />
        ))}
      </svg>
      <div className="m-graph-sliders">
        <Slider label={tx(lang, "Temperature of water", "நீரின் வெப்பநிலை")} value={temp} min={-20} max={140} step={5} unit="°C" onChange={setTemp} />
      </div>
      <Notes
        items={[
          state === "solid"
            ? tx(lang, "Solid (ice): particles are packed in fixed positions and only vibrate.", "திண்மம் (பனிக்கட்டி): துணிக்கைகள் நிலையான இடங்களில் நெருக்கமாக இருந்து அதிர்வுறும்.")
            : state === "liquid"
              ? tx(lang, "Liquid (water): particles are close together but slide past each other.", "திரவம் (நீர்): துணிக்கைகள் அருகருகே உள்ளன; ஒன்றையொன்று தாண்டி நகரும்.")
              : tx(lang, "Gas (steam): particles are far apart and move quickly in all directions.", "வாயு (நீராவி): துணிக்கைகள் தொலைவில் இருந்து எல்லாத் திசைகளிலும் வேகமாக இயங்கும்."),
          tx(lang, "Melting point of water 0 °C · boiling point 100 °C. Hotter = faster particles.", "நீரின் உருகுநிலை 0 °C · கொதிநிலை 100 °C. வெப்பம் கூடக் கூட துணிக்கைகள் வேகமாகும்."),
        ]}
      />
    </>
  );
}

const TITLE: Record<SciLifeProps["kind"], [string, string]> = {
  atom: ["Try it: build an atom", "முயன்று பார்: ஓர் அணுவை அமை"],
  ph: ["Try it: the pH scale", "முயன்று பார்: pH அளவுத்திட்டம்"],
  foodtest: ["Try it: test the food", "முயன்று பார்: உணவைச் சோதி"],
  balance: ["Try it: balance the equation", "முயன்று பார்: சமன்பாட்டைச் சமநிலைப்படுத்து"],
  rate: ["Try it: speed up the reaction", "முயன்று பார்: வினையை வேகப்படுத்து"],
  punnett: ["Try it: cross two parents", "முயன்று பார்: இரு பெற்றோரைக் கலப்பிடு"],
  photosynthesis: ["Try it: what limits photosynthesis?", "முயன்று பார்: ஒளித்தொகுப்பை எது வரையறுக்கிறது?"],
  particles: ["Try it: heat and cool the water", "முயன்று பார்: நீரை வெப்பமாக்கு, குளிரவை"],
};

export default function SciLife({ kind, lang = "en" }: SciLifeProps) {
  return (
    <Frame title={tx(lang, ...TITLE[kind])} kind={kind}>
      {kind === "atom" && <Atom lang={lang} />}
      {kind === "ph" && <Ph lang={lang} />}
      {kind === "foodtest" && <FoodTest lang={lang} />}
      {kind === "balance" && <Balance lang={lang} />}
      {kind === "rate" && <Rate lang={lang} />}
      {kind === "punnett" && <Punnett lang={lang} />}
      {kind === "photosynthesis" && <Photo lang={lang} />}
      {kind === "particles" && <Particles lang={lang} />}
    </Frame>
  );
}
