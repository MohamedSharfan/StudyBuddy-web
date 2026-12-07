"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, BookOpen, Moon, Sparkles, X } from "lucide-react";
import { DUA, EXAM_COPY, ISLAM_EXAM, examPhase, type ExamPhase } from "@/lib/exam-wishes";

/**
 * Exam Day Special (Islam only): opens by itself once per browser when a student comes into the Islam
 * section, and the banner on the subject page opens it again whenever they like. Hides itself when the
 * exam day ends (Sri Lanka time), even on a page that stays open.
 */

function seen() {
  try {
    return localStorage.getItem(ISLAM_EXAM.storageKey) !== null;
  } catch {
    return true; // Storage blocked: don't risk showing it on every page.
  }
}
function markSeen() {
  try {
    localStorage.setItem(ISLAM_EXAM.storageKey, String(Date.now()));
  } catch {
    // ignore
  }
}

export function ExamWishes({ lang, initialPhase, banner = false }: { lang: string; initialPhase: ExamPhase; banner?: boolean }) {
  const copy = EXAM_COPY[lang === "ta" ? "ta" : "en"];
  const [phase, setPhase] = useState<ExamPhase | null>(initialPhase);
  const [open, setOpen] = useState(false);

  // "Tomorrow" turns into "Today" at midnight, and everything goes when the exam day ends.
  useEffect(() => {
    const check = () => setPhase(examPhase());
    check();
    const t = window.setInterval(check, 60_000);
    return () => window.clearInterval(t);
  }, []);

  // Once per browser, as soon as no other pop-up is open.
  useEffect(() => {
    if (seen() || examPhase() === null) return;
    const t = window.setInterval(() => {
      if (document.visibilityState !== "visible" || document.querySelector('[aria-modal="true"]')) return;
      window.clearInterval(t);
      if (seen()) return;
      markSeen();
      setOpen(true);
    }, 600);
    return () => window.clearInterval(t);
  }, []);

  const close = useCallback(() => setOpen(false), []);
  if (!phase) return null;

  return (
    <>
      {banner && (
        <section
          aria-label={copy.bannerTitle[phase]}
          className="mb-5 relative overflow-hidden rounded-2xl border border-lilac/25 bg-gradient-to-r from-royal/40 via-card-2 to-card p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <Sparkles aria-hidden size={56} className="absolute -right-3 -top-3 text-lilac/10" />
          <span aria-hidden className="shrink-0 hidden sm:grid place-items-center w-11 h-11 rounded-full bg-gold/15 text-gold border border-gold/30">
            <Moon size={20} className="fill-gold/30" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-snug">🌙 {copy.bannerTitle[phase]}</p>
            <p className="text-sm text-muted mt-0.5">{copy.bannerText}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gold/40 bg-gold/[0.06] text-gold font-bold text-sm hover:bg-gold/10"
          >
            {copy.bannerButton} <ArrowRight size={16} aria-hidden className="shrink-0" />
          </button>
        </section>
      )}
      {/* On document.body, so the page's header and bottom menu can't sit on top of it. */}
      {open && createPortal(<ExamDialog lang={lang} phase={phase} onClose={close} />, document.body)}
    </>
  );
}

function ExamDialog({ lang, phase, onClose }: { lang: string; phase: ExamPhase; onClose: () => void }) {
  const copy = EXAM_COPY[lang === "ta" ? "ta" : "en"];
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    box.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const tips = copy.tips.filter((t) => phase === "tomorrow" || !t.tomorrowOnly);

  return (
    <div className="fixed inset-0 z-[66] flex items-end sm:items-center justify-center sm:p-4">
      <button type="button" aria-label={copy.close} tabIndex={-1} className="absolute inset-0 bg-black/70 cursor-default" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-wishes-title"
        tabIndex={-1}
        lang={lang === "ta" ? "ta" : "en"}
        style={{ outline: "none" }}
        className="relative w-full sm:max-w-[520px] max-h-[94dvh] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] border border-lilac/20 bg-bg-2 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="absolute right-3 top-3 z-10 grid place-items-center w-9 h-9 rounded-full text-muted hover:text-white hover:bg-white/10"
        >
          <X size={20} />
        </button>

        {/* Header: a quiet night sky with a crescent moon and a few stars. */}
        <div className="relative px-6 sm:px-8 pt-8 pb-5 text-center bg-gradient-to-b from-royal/35 to-transparent">
          <span aria-hidden className="absolute left-7 top-6 text-gold/50 text-xs">✦</span>
          <span aria-hidden className="absolute right-16 top-10 text-lilac/50 text-[10px]">✦</span>
          <span aria-hidden className="absolute left-16 top-16 text-lilac/40 text-[8px]">✦</span>
          <span aria-hidden className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-gold/15 text-gold border border-gold/40">
            <Moon size={26} className="fill-gold/30" />
          </span>
          <h2 id="exam-wishes-title" className="display text-xl sm:text-2xl font-bold mt-4 leading-snug text-balance">
            🌙 {copy.title[phase]}
          </h2>
          <p className="text-muted mt-2 leading-relaxed">{copy.intro}</p>
        </div>

        <div className="px-6 sm:px-8 pb-7 space-y-5">
          {/* The dua, in its own softly lit card. */}
          <section aria-labelledby="exam-dua-title" className="rounded-2xl border border-gold/25 bg-gradient-to-b from-gold/[0.07] to-lilac/[0.05] p-5">
            <h3 id="exam-dua-title" className="font-bold text-gold text-center">
              🤲 {copy.duaTitle}
            </h3>
            <p dir="rtl" lang="ar" className="mt-3 text-center text-[1.7rem] sm:text-[1.9rem] leading-[2.1] text-text" style={{ fontFamily: "var(--font-arabic)" }}>
              {DUA.arabic}
            </p>
            <div className="mt-3 pt-3 border-t border-white/10 space-y-2 text-sm leading-relaxed">
              <p>
                <span className="font-semibold text-lilac">{copy.transliteration}: </span>
                <span lang="en" className="italic text-muted">
                  {DUA.transliteration}
                </span>
              </p>
              <p>
                <span className="font-semibold text-lilac">{copy.meaningLabel}: </span>
                <span className="text-muted">{copy.meaning}</span>
              </p>
            </div>
          </section>

          <section aria-labelledby="exam-tips-title">
            <h3 id="exam-tips-title" className="font-bold flex items-center gap-2">
              <BookOpen size={18} className="text-lilac shrink-0" aria-hidden /> 📚 {copy.tipsTitle}
            </h3>
            <ul className="mt-3 space-y-2">
              {tips.map((t) => (
                <li key={t.text} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                  <span aria-hidden className="mt-[0.55em] w-1.5 h-1.5 rounded-full bg-gold/70 shrink-0" />
                  <span>{t.text}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="rounded-2xl bg-card-2/70 border border-line p-4 text-sm leading-relaxed space-y-2">
            <p>{copy.prayer}</p>
            <p className="text-lilac">{copy.worth}</p>
          </div>

          <p className="text-sm text-muted text-center">
            {copy.signOff}
            <br />
            <span className="font-semibold text-text">{copy.team}</span>
          </p>

          <button type="button" onClick={onClose} className="btn btn-gold w-full">
            {copy.continue}
          </button>
        </div>
      </div>
    </div>
  );
}
