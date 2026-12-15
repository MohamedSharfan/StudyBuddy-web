"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, FileText, ZoomIn, ZoomOut } from "lucide-react";
import { bookNames, type Book } from "@/lib/tamil-textbooks";

const control = "min-h-11 min-w-11 rounded-xl border border-line-strong flex justify-center items-center cursor-pointer hover:border-lilac disabled:opacity-40 disabled:cursor-default";

/** Original page art uses the PDF's embedded Tamil fonts, tables and illustrations.
 * Only request one protected page at a time, and only when opened. */
export function TextbookPages({ book, start, end }: { book: Book; start: number; end: number }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(start);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  function turn(next: number) {
    setPage(next);
    setFailed(false);
  }
  return (
    <div className="my-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-2 text-gold font-bold text-sm border border-line-strong bg-card-2 rounded-xl px-3 py-2.5 cursor-pointer hover:border-gold">
        <FileText size={17} aria-hidden />
        {open ? "பாடநூலை மூடுக" : "மூலப் பாடநூலைப் பார்க்க"} · {start === end ? start : `${start}–${end}`}
      </button>
      {open && (
        <div className="mt-3">
          <div className="flex items-center flex-wrap gap-2 mb-3">
            <button className={control} onClick={() => turn(page - 1)} disabled={page === start} aria-label="முந்தைய பக்கம்"><ChevronLeft size={18} /></button>
            <select className="input !w-auto min-w-0 !text-sm" value={page} onChange={(e) => turn(Number(e.target.value))} aria-label="பாடநூல் பக்கம்">
              {Array.from({ length: end - start + 1 }, (_, i) => <option key={i} value={start + i}>பக். {start + i}</option>)}
            </select>
            <button className={control} onClick={() => turn(page + 1)} disabled={page === end} aria-label="அடுத்த பக்கம்"><ChevronRight size={18} /></button>
            <button className={control + " ml-auto"} aria-pressed={zoom} onClick={() => setZoom(!zoom)} aria-label={zoom ? "சிறிதாக்கு" : "பெரிதாக்கு"}>
              {zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
            </button>
          </div>
          {failed ? (
            <button className={control + " w-full p-2 text-sm"} onClick={() => { setAttempt(attempt + 1); setFailed(false); }}>
              பக்கம் திறக்கவில்லை. மீண்டும் முயல்க.
            </button>
          ) : (
            <div key={page} className="overflow-auto max-h-[72dvh] rounded-lg bg-white" tabIndex={0}>
              {/* An authenticated request is required. The shared image optimiser must never cache it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={attempt} src={`/api/tamil-textbook/${book}/${page}`} onError={() => setFailed(true)}
                alt={`${bookNames[book]} · கல்வி வெளியீட்டுத் திணைக்களம் · பக்கம் ${page}`}
                className={`block h-auto max-w-none ${zoom ? "w-[max(900px,155%)]" : "w-full"}`} />
            </div>
          )}
          <p className="text-xs leading-6 mt-2 text-muted">கல்வி வெளியீட்டுத் திணைக்களம் · {bookNames[book]} · பக். {page}</p>
        </div>
      )}
    </div>
  );
}
