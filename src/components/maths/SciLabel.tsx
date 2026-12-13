"use client";

import { useState } from "react";
import { Frame, tx, type Lang } from "./kit";

/**
 * "Label the diagram" for the Science notes, in the spirit of History map marking: numbered pins sit on a diagram
 * and the student names each part from a word bank (tap a pin, then a name; or a name, then a pin).
 * Wrong answers are counted, right ones turn green and show their name.
 */

export type SciLabelProps = { kind: "label"; diagram: "animalcell" | "plantcell" | "circuit"; lang?: Lang };

type Pin = { id: string; x: number; y: number; en: string; ta: string; dx?: number; dy?: number };
type Spec = { title: [string, string]; art: React.ReactNode; pins: Pin[] };

const stroke = "currentColor";

const SPECS: Record<SciLabelProps["diagram"], Spec> = {
  animalcell: {
    title: ["Label the animal cell", "விலங்குக் கலத்தை பெயரிடுக"],
    art: (
      <g>
        <ellipse cx={180} cy={150} rx={150} ry={112} fill="var(--g3)" fillOpacity={0.14} stroke="var(--g3)" strokeWidth={4} />
        <circle cx={160} cy={140} r={42} fill="var(--g2)" fillOpacity={0.35} stroke="var(--g2)" strokeWidth={3} />
        <circle cx={152} cy={134} r={12} fill="var(--g2)" fillOpacity={0.8} />
        <g transform="rotate(-25 255 100)">
          <ellipse cx={255} cy={100} rx={26} ry={12} fill="#fb923c" fillOpacity={0.5} stroke="#fb923c" strokeWidth={2.5} />
          <path d="M238 100 q5 -8 9 0 t9 0 t9 0" fill="none" stroke="#fb923c" strokeWidth={2} />
        </g>
        <g transform="rotate(20 110 215)">
          <ellipse cx={110} cy={215} rx={26} ry={12} fill="#fb923c" fillOpacity={0.5} stroke="#fb923c" strokeWidth={2.5} />
          <path d="M93 215 q5 -8 9 0 t9 0 t9 0" fill="none" stroke="#fb923c" strokeWidth={2} />
        </g>
        <path d="M215 150 q10 -12 20 0 t20 0 t20 0 M215 164 q10 -12 20 0 t20 0 t20 0 M215 178 q10 -12 20 0 t20 0 t20 0" fill="none" stroke="var(--g1)" strokeWidth={3} strokeLinecap="round" />
        <g fill="none" stroke="#f472b6" strokeWidth={3} strokeLinecap="round">
          <path d="M82 92 q28 -12 56 0" />
          <path d="M84 102 q26 -12 52 0" />
          <path d="M86 112 q24 -12 48 0" />
        </g>
        {[[205, 215], [290, 165], [90, 160], [230, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill={stroke} opacity={0.7} />)}
      </g>
    ),
    pins: [
      { id: "membrane", x: 330, y: 150, en: "Cell membrane", ta: "முதலுருமென்சவ்வு", dx: -4, dy: -16 },
      { id: "cytoplasm", x: 70, y: 170, en: "Cytoplasm", ta: "முதலுரு", dy: 22 },
      { id: "nucleus", x: 170, y: 150, en: "Nucleus", ta: "கரு", dy: 28 },
      { id: "mito", x: 255, y: 100, en: "Mitochondrion", ta: "இழைமணி", dy: -16 },
      { id: "er", x: 255, y: 168, en: "Endoplasmic reticulum", ta: "அகமுதலுருச் சிறுவலை", dy: 26 },
      { id: "golgi", x: 110, y: 100, en: "Golgi body", ta: "கொல்கிப்பொருள்", dy: -16 },
    ],
  },
  plantcell: {
    title: ["Label the plant cell", "தாவரக் கலத்தை பெயரிடுக"],
    art: (
      <g>
        <rect x={20} y={30} width={320} height={240} rx={10} fill="none" stroke="var(--g1)" strokeWidth={9} />
        <rect x={32} y={42} width={296} height={216} rx={6} fill="var(--g3)" fillOpacity={0.12} stroke="var(--g3)" strokeWidth={3} />
        <ellipse cx={190} cy={152} rx={88} ry={66} fill="#60a5fa" fillOpacity={0.3} stroke="#60a5fa" strokeWidth={3} />
        <circle cx={84} cy={92} r={30} fill="var(--g2)" fillOpacity={0.35} stroke="var(--g2)" strokeWidth={3} />
        <circle cx={80} cy={88} r={9} fill="var(--g2)" fillOpacity={0.8} />
        {[[285, 78], [292, 214], [78, 212]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={24} ry={13} fill="#22c55e" fillOpacity={0.6} stroke="#16a34a" strokeWidth={2.5} />
        ))}
        <g transform="rotate(-15 150 228)">
          <ellipse cx={150} cy={232} rx={20} ry={9} fill="#fb923c" fillOpacity={0.5} stroke="#fb923c" strokeWidth={2.2} />
        </g>
      </g>
    ),
    pins: [
      { id: "wall", x: 24, y: 150, en: "Cell wall", ta: "கலச்சுவர்", dx: 38, dy: 4 },
      { id: "membrane", x: 36, y: 110, en: "Cell membrane", ta: "முதலுருமென்சவ்வு", dx: 62, dy: 4 },
      { id: "nucleus", x: 84, y: 92, en: "Nucleus", ta: "கரு", dy: -38 },
      { id: "chloroplast", x: 285, y: 78, en: "Chloroplast", ta: "பச்சையவுருமணி", dy: -22 },
      { id: "vacuole", x: 190, y: 152, en: "Large vacuole", ta: "பெரிய புன்வெற்றிடம்", dy: 28 },
      { id: "cytoplasm", x: 300, y: 146, en: "Cytoplasm", ta: "முதலுரு", dy: -20 },
      { id: "mito", x: 150, y: 232, en: "Mitochondrion", ta: "இழைமணி", dy: 26 },
    ],
  },
  circuit: {
    title: ["Label the electric circuit", "மின்சுற்றை பெயரிடுக"],
    art: (
      <g fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round">
        <path d="M50 130 V60 H134 M166 60 H310 V100 M310 190 V230 H196 M164 230 H50 V160" />
        <path d="M310 100 H345 V129 M345 161 V190 H310" />
        <g strokeWidth={4}>
          <line x1={32} y1={130} x2={68} y2={130} />
          <line x1={40} y1={150} x2={60} y2={150} strokeWidth={7} />
        </g>
        <line x1={50} y1={150} x2={50} y2={160} />
        <circle cx={150} cy={60} r={16} fill="var(--g1)" fillOpacity={0.25} />
        <text x={150} y={66} textAnchor="middle" fontSize={16} fontWeight={800} fill={stroke} stroke="none">A</text>
        <circle cx={345} cy={145} r={16} fill="var(--g2)" fillOpacity={0.3} />
        <text x={345} y={151} textAnchor="middle" fontSize={16} fontWeight={800} fill={stroke} stroke="none">V</text>
        <circle cx={310} cy={145} r={22} fill="var(--g1)" fillOpacity={0.18} />
        <path d="M295 130 L325 160 M325 130 L295 160" />
        <circle cx={196} cy={230} r={3} fill={stroke} />
        <line x1={196} y1={230} x2={168} y2={210} />
        <circle cx={164} cy={230} r={3} fill={stroke} />
      </g>
    ),
    pins: [
      { id: "cell", x: 50, y: 140, en: "Cell (battery)", ta: "மின்கலம்", dx: 8, dy: 36 },
      { id: "switch", x: 180, y: 220, en: "Switch", ta: "சுவிட்சு", dy: 34 },
      { id: "bulb", x: 310, y: 145, en: "Bulb", ta: "மின்குமிழ்", dx: -34, dy: 4 },
      { id: "ammeter", x: 150, y: 60, en: "Ammeter", ta: "அம்பியர்மானி", dy: -26 },
      { id: "voltmeter", x: 345, y: 145, en: "Voltmeter", ta: "வோல்ற்றுமானி", dx: -2, dy: 36 },
    ],
  },
};

export default function SciLabel({ diagram, lang = "en" }: SciLabelProps) {
  const spec = SPECS[diagram];
  const name = (p: Pin) => tx(lang, p.en, p.ta);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [selPin, setSelPin] = useState<string | null>(null);
  const [selChip, setSelChip] = useState<string | null>(null);
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);

  const bank = [...spec.pins].sort((a, b) => name(a).localeCompare(name(b), lang === "ta" ? "ta" : "en"));
  const used = new Set(Object.values(placed));
  const done = Object.keys(placed).length === spec.pins.length;

  const attempt = (pin: string, chip: string) => {
    if (pin === chip) setPlaced((p) => ({ ...p, [pin]: chip }));
    else {
      setWrong((w) => w + 1);
      setFlash(pin);
      setTimeout(() => setFlash(null), 600);
    }
    setSelPin(null);
    setSelChip(null);
  };
  const tapPin = (id: string) => {
    if (placed[id]) return;
    if (selChip) attempt(id, selChip);
    else setSelPin(id === selPin ? null : id);
  };
  const tapChip = (id: string) => {
    if (used.has(id)) return;
    if (selPin) attempt(selPin, id);
    else setSelChip(id === selChip ? null : id);
  };
  const reset = () => {
    setPlaced({});
    setWrong(0);
    setSelPin(null);
    setSelChip(null);
  };
  const reveal = () => setPlaced(Object.fromEntries(spec.pins.map((p) => [p.id, p.id])));

  return (
    <Frame title={tx(lang, ...spec.title)} kind="label">
      <svg viewBox="0 0 360 300" className="m-graph-svg" style={{ aspectRatio: "360 / 300" }} role="group" aria-label={tx(lang, ...spec.title)}>
        {spec.art}
        {spec.pins.map((p, i) => {
          const ok = Boolean(placed[p.id]);
          const sel = selPin === p.id;
          return (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={ok ? name(p) : `${i + 1}`}
              onClick={() => tapPin(p.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  tapPin(p.id);
                }
              }}
              style={{ cursor: ok ? "default" : "pointer" }}
            >
              <circle cx={p.x} cy={p.y} r={19} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={11} fill={ok ? "var(--g3)" : flash === p.id ? "#f87171" : sel ? "var(--g1)" : "var(--g2)"} stroke="#fff" strokeWidth={2} />
              <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12} fontWeight={900} fill="#1c1233" pointerEvents="none">{ok ? "✓" : i + 1}</text>
              {ok && (
                <text x={Math.min(300, Math.max(60, p.x + (p.dx ?? 0)))} y={p.y + (p.dy ?? 24)} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--g3)" stroke="var(--bg, #150f28)" strokeWidth={3} paintOrder="stroke" pointerEvents="none">
                  {name(p)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="m-label-bank" role="group" aria-label={tx(lang, "Word bank", "சொற்களஞ்சியம்")}>
        {bank.map((p) => (
          <button key={p.id} className="m-label-chip" data-used={used.has(p.id)} data-sel={selChip === p.id} disabled={used.has(p.id)} onClick={() => tapChip(p.id)}>
            {name(p)}
          </button>
        ))}
      </div>
      <p className="m-mark-result" data-result={done ? "right" : wrong ? "wrong" : ""} aria-live="polite">
        {done
          ? tx(lang, `All labelled! ${wrong === 0 ? "No mistakes." : `${wrong} mistake${wrong === 1 ? "" : "s"}.`}`, `எல்லாம் பெயரிடப்பட்டது! ${wrong === 0 ? "தவறுகள் இல்லை." : `${wrong} தவறு(கள்).`}`)
          : selPin || selChip
            ? tx(lang, "Now tap the matching " + (selPin ? "name below." : "number on the diagram."), "இப்போது பொருந்தும் " + (selPin ? "பெயரைத் தொடுங்கள்." : "எண்ணைத் தொடுங்கள்."))
            : tx(lang, "Tap a number on the diagram, then tap its name. (Wrong tries: " + wrong + ")", "வரிப்படத்தில் ஓர் எண்ணைத் தொட்டு, அதன் பெயரைத் தொடுங்கள். (தவறான முயற்சிகள்: " + wrong + ")")}
      </p>
      <div className="m-steps-bar">
        <button className="m-steps-all" onClick={reset}>{tx(lang, "Start again", "மீண்டும் தொடங்கு")}</button>
        <button className="m-steps-all" onClick={reveal}>{tx(lang, "Show answers", "விடைகளைக் காட்டு")}</button>
      </div>
    </Frame>
  );
}
