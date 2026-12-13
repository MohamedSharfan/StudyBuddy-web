"use client";

import { useState, type ReactNode } from "react";

const T = {
  en: {
    try: "Try it yourself first, then check each step.",
    first: "Show step 1",
    next: (k: number, n: number) => `Next step (${k} of ${n})`,
    all: "Show all",
    hide: "Hide the working",
    step: "Step",
  },
  ta: {
    try: "முதலில் நீங்களே முயன்று பாருங்கள்; பின்னர் ஒவ்வொரு படியாகச் சரிபாருங்கள்.",
    first: "படி 1 ஐக் காட்டு",
    next: (k: number, n: number) => `அடுத்த படி (${k} / ${n})`,
    all: "எல்லாவற்றையும் காட்டு",
    hide: "மறை",
    step: "படி",
  },
} as const;

/** The working of a worked example, shown one step at a time. `items` are the already-drawn steps. */
export default function StepReveal({ items, lang = "en" }: { items: ReactNode[]; lang?: "en" | "ta" }) {
  const t = T[lang];
  const [shown, setShown] = useState(0);
  const n = items.length;
  return (
    <div className="m-steps" data-open={shown > 0}>
      {shown === 0 && <p className="m-steps-try">{t.try}</p>}
      {items.slice(0, shown).map((el, i) => (
        <div key={i} className="m-step" aria-live="polite">
          {n > 1 && <span className="m-step-n">{i + 1}</span>}
          <div className="m-step-body">{el}</div>
        </div>
      ))}
      <div className="m-steps-bar">
        {shown < n && (
          <button type="button" className="m-steps-next" onClick={() => setShown((s) => s + 1)}>
            {shown === 0 ? t.first : t.next(shown + 1, n)}
          </button>
        )}
        {shown < n && n - shown > 1 && (
          <button type="button" className="m-steps-all" onClick={() => setShown(n)}>
            {t.all}
          </button>
        )}
        {shown > 0 && (
          <button type="button" className="m-steps-all" onClick={() => setShown(0)}>
            {t.hide}
          </button>
        )}
      </div>
    </div>
  );
}
