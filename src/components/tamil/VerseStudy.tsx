"use client";

import { useState } from "react";
import type { TamilVerse } from "@/lib/content";

export function VerseStudy({ verses }: { verses: TamilVerse[] }) {
  const [index, setIndex] = useState(0);
  const verse = verses[index];
  const summary = "py-3 cursor-pointer text-lilac font-bold";
  const note = verse.text_note?.replace(/;?\s*verification_notes பார்க்க/g, "")
    .replace(/திருத்தம் verification_notes இல் விளக்கப்பட்டுள்ளது\./g, "").trim();
  return (
    <section className="my-6 border-y border-line-strong py-4" aria-label="பாடலும் விளக்கமும்">
      <h3 className="text-lg font-bold text-gold mb-2">பாடலும் விளக்கமும்</h3>
      {verses.length > 1 && (
        <select className="input min-w-0 max-w-full" aria-label="பாடல் அல்லது மேற்கோள்" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
          {verses.map((v, i) => <option key={i} value={i}>{v.unit}</option>)}
        </select>
      )}
      <div key={index} className="pt-3">
        <p className="font-bold">{verse.unit}</p>
        <p className="text-sm text-muted leading-7 mt-1">{verse.poet} · {verse.source_work}</p>
        <p className="my-4 whitespace-pre-line font-semibold leading-[2.1]">{verse.original_text}</p>
        {note && <p className="text-sm text-muted leading-7 mb-3">{note}</p>}
        <p className="text-sm leading-7 text-gold">முதலில் பொருளைச் சொல்லிப் பாருங்கள். பின்னர் ஒவ்வோர் அடியையும் அழுத்திச் சரிபாருங்கள்.</p>
        <div className="my-3 space-y-2">
          {verse.line_by_line.map(({ line, meaning }, i) => (
            <details key={i} className="bg-card-2 px-3 rounded-xl">
              <summary className="py-2 cursor-pointer whitespace-pre-line">{line}</summary>
              <p className="pb-3 text-lilac whitespace-pre-line">{meaning}</p>
            </details>
          ))}
        </div>
        <details className="border-t border-line">
          <summary className={summary}>பதம் பிரித்தலும் சொற்பொருளும்</summary>
          <p className="whitespace-pre-line mb-3">{verse.word_split}</p>
          <dl className="space-y-2 pb-3">
            {verse.word_meanings.map(({ term, meaning }, i) => (
              <div key={i} className="sm:grid sm:grid-cols-[1fr_2fr] gap-4">
                <dt className="font-bold text-gold">{term}</dt><dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details className="border-t border-line">
          <summary className={summary}>திரண்ட கருத்தும் விளக்கமும்</summary>
          <p className="mb-3 whitespace-pre-line">{verse.overall_meaning}</p>
          <p className="mb-3 whitespace-pre-line">{verse.explanation}</p>
        </details>
        <details className="border-t border-line">
          <summary className={summary}>இலக்கிய நயங்களும் சான்றுகளும்</summary>
          {verse.literary_devices.map(({ device, example }, i) => (
            <p key={i} className="mb-3"><b className="text-gold">{device}</b> — {example}</p>
          ))}
          <p className="mb-3 whitespace-pre-line">{verse.appreciation}</p>
        </details>
      </div>
    </section>
  );
}
