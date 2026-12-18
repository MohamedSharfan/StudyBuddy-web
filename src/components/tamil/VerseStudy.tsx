"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, Feather, Split } from "lucide-react";
import type { TamilVerse } from "@/lib/content";
import { tx } from "./tx";

/** One poem at a time: the text, then each line's meaning, word meanings, overall meaning and literary devices. */
export function VerseStudy({ verses }: { verses: TamilVerse[] }) {
  const [index, setIndex] = useState(0);
  const verse = verses[index];
  const note = verse.text_note?.replace(/;?\s*verification_notes பார்க்க/g, "")
    .replace(/திருத்தம் verification_notes இல் விளக்கப்பட்டுள்ளது\./g, "").trim();
  return (
    <div aria-label="Poem and explanation">
      {verses.length > 1 && (
        <select className="input min-w-0 max-w-full w-full sm:w-auto" aria-label="Poem or quotation" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
          {verses.map((v, i) => <option key={i} value={i}>{v.unit}</option>)}
        </select>
      )}
      <div key={index}>
        <div className="tl-card">
          <span className="tl-label">{verse.unit}</span>
          <p className="text-sm text-muted !mt-1 !mb-0">{verse.poet} · {verse.source_work}</p>
          <p className="!my-3 whitespace-pre-line font-semibold leading-[2.1]" style={{ color: "var(--p-head)" }}>{verse.original_text}</p>
          {note && <p className="text-sm text-muted !mb-0">{note}</p>}
        </div>
        <p className="text-sm text-muted" lang="en">Say the meaning of each line yourself first, then open it to check.</p>
        {verse.line_by_line.map(({ line, meaning }, i) => (
          <details key={i} className="tl-reveal">
            <summary><span className="min-w-0 whitespace-pre-line">{line}</span><span className="tl-tap" lang="en">Meaning<ChevronDown size={15} aria-hidden /></span></summary>
            <div><p className="m-0 whitespace-pre-line">{tx(meaning)}</p></div>
          </details>
        ))}
        <details className="tl-deep">
          <summary lang="en"><Split size={18} aria-hidden />Word split and word meanings<ChevronDown size={18} className="chev" aria-hidden /></summary>
          <p className="whitespace-pre-line">{verse.word_split}</p>
          <dl className="grid gap-2 pb-3 m-0">
            {verse.word_meanings.map(({ term, meaning }, i) => (
              <div key={i} className="grid gap-x-4 sm:grid-cols-[1fr_2fr]">
                <dt className="font-bold" style={{ color: "var(--p-accent)" }}>{term}</dt><dd className="m-0">{tx(meaning)}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details className="tl-deep">
          <summary lang="en"><BookOpen size={18} aria-hidden />Overall meaning and explanation<ChevronDown size={18} className="chev" aria-hidden /></summary>
          <p className="whitespace-pre-line">{tx(verse.overall_meaning)}</p>
          <p className="whitespace-pre-line">{tx(verse.explanation)}</p>
        </details>
        <details className="tl-deep">
          <summary lang="en"><Feather size={18} aria-hidden />Literary devices and evidence<ChevronDown size={18} className="chev" aria-hidden /></summary>
          {verse.literary_devices.map(({ device, example }, i) => (
            <p key={i}><b style={{ color: "var(--p-accent)" }}>{tx(device)}</b>: {tx(example)}</p>
          ))}
          <p className="whitespace-pre-line">{tx(verse.appreciation)}</p>
        </details>
      </div>
    </div>
  );
}
