"use client";

import Link from "@/components/ui/Link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Clock, Eye, EyeOff, ListTree, Loader2, Minus, Plus, Type } from "lucide-react";
import { REWARDS_ENABLED } from "@/lib/config";
import { withArabic } from "@/components/ArabicText";
import { RewardModal, useAward } from "@/components/Reward";
import { useLaunch } from "@/components/premium/PremiumProvider";

type Heading = { depth: number; text: string; id: string };

/** Page colours for reading: Night (the app's purple), Dusk (warm and soft) and Paper (light, like a book). */
const THEMES = [
  { id: "night", label: "Night", swatch: "#1c1336", ink: "#e6e0fa" },
  { id: "dusk", label: "Dusk", swatch: "#1f1a24", ink: "#e8dfcf" },
  { id: "paper", label: "Paper", swatch: "#fbf6ec", ink: "#2e2742" },
] as const;
type Theme = (typeof THEMES)[number]["id"];

/** Words a student reads in a minute: a calm study pace, slower than reading for fun. */
const WORDS_PER_MINUTE = 160;

export function NoteReader({
  itemId,
  headings,
  done,
  nextHref,
  children,
}: {
  itemId: string;
  headings: Heading[];
  done: boolean;
  nextHref: string;
  children: React.ReactNode;
}) {
  const [size, setSize] = useState(1.06);
  const [focus, setFocus] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("night");
  const [menuOpen, setMenuOpen] = useState(false);
  const [minutes, setMinutes] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const { result, pending, claim, clear } = useAward("lesson", itemId);
  const launch = useLaunch();
  const tracked = launch.accounts && launch.signedIn;
  const [claimed, setClaimed] = useState(done);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    try {
      const s = Number(localStorage.getItem("sb-font"));
      if (s >= 0.9 && s <= 1.5) setSize(s);
      const t = localStorage.getItem("sb-note-theme");
      if (THEMES.some((x) => x.id === t)) setTheme(t as Theme);
    } catch {}
  }, []);

  // Reading time from the words on the page.
  useEffect(() => {
    const words = ref.current?.textContent?.trim().split(/\s+/).length ?? 0;
    setMinutes(Math.max(1, Math.round(words / WORDS_PER_MINUTE)));
  }, [itemId]);

  // Close the reading settings when tapping outside them.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight * 0.6;
      setProgress(Math.max(0, Math.min(1, -rect.top / Math.max(1, total))));
      let current: string | null = null;
      for (const h of headings) {
        const node = document.getElementById(h.id);
        if (node && node.getBoundingClientRect().top < 140) current = h.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [headings]);

  useEffect(() => {
    document.documentElement.classList.toggle("focus-mode", focus);
    return () => document.documentElement.classList.remove("focus-mode");
  }, [focus]);

  const changeSize = (d: number) => {
    const s = Math.round(Math.max(0.9, Math.min(1.5, size + d)) * 100) / 100;
    setSize(s);
    try {
      localStorage.setItem("sb-font", String(s));
    } catch {}
  };

  const pickTheme = (t: Theme) => {
    setTheme(t);
    try {
      localStorage.setItem("sb-note-theme", t);
    } catch {}
  };

  const left = Math.max(0, Math.ceil(minutes * (1 - progress)));

  const finish = async () => {
    const r = await claim();
    if (r.ok) setClaimed(true);
  };

  const toc = headings.filter((h) => h.depth === 2);

  return (
    <>
      {/* Reading progress along the top of the screen, above the header (portal: outside the page's stacking order). */}
      {mounted &&
        createPortal(
          <div className="fixed top-0 inset-x-0 h-1 z-50 pointer-events-none">
            <div className="h-full bg-gold" style={{ width: `${progress * 100}%` }} />
          </div>,
          document.body,
        )}

      <div className={`grid gap-8 ${focus ? "" : "xl:grid-cols-[1fr_250px]"}`}>
        <article
          ref={ref}
          data-theme={theme}
          className={`note-reader glass p-4 sm:p-10 ${focus ? "max-w-[820px] mx-auto w-full" : ""}`}
        >
          <div className="flex items-center justify-end gap-2 -mt-1 mb-2 sm:sticky sm:top-[72px] z-10">
            <div className="relative" ref={menuRef}>
              <div className="glass !rounded-full flex items-center p-1 shadow-lg">
                {minutes > 0 && (
                  <>
                    <span className="h-8 pl-2.5 pr-2 flex items-center gap-1.5 text-xs font-bold text-muted whitespace-nowrap" title="Reading time">
                      <Clock size={14} />
                      {progress > 0.02 && left < minutes ? (left > 0 ? `${left} min left` : "Almost done") : `${minutes} min`}
                    </span>
                    <span className="w-px h-5 bg-line mx-1" />
                  </>
                )}
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className={`nr-btn h-8 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold ${menuOpen ? "bg-[var(--line)]" : ""}`}
                  aria-expanded={menuOpen}
                  aria-haspopup="dialog"
                >
                  <Type size={14} /> Aa
                </button>
                <span className="w-px h-5 bg-line mx-1" />
                <button
                  onClick={() => setFocus((f) => !f)}
                  className={`nr-btn h-8 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold ${focus ? "!bg-gold !text-bg" : ""}`}
                  aria-pressed={focus}
                >
                  {focus ? <EyeOff size={14} /> : <Eye size={14} />} Focus
                </button>
                <button onClick={() => setTocOpen((o) => !o)} className="nr-btn xl:hidden w-8 h-8 grid place-items-center rounded-full" aria-label="Contents">
                  <ListTree size={15} />
                </button>
              </div>

              {menuOpen && (
                <div role="dialog" aria-label="Reading settings" className="glass absolute right-0 top-full mt-2 w-64 p-4 shadow-2xl !rounded-2xl">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Text size</p>
                  <div className="mt-2 flex items-center justify-between rounded-full bg-[var(--card-2)] p-1">
                    <button onClick={() => changeSize(-0.06)} className="nr-btn w-9 h-9 grid place-items-center rounded-full" aria-label="Smaller text">
                      <Minus size={16} />
                    </button>
                    <span className="text-sm font-bold">{Math.round((size * 100) / 1.06)}%</span>
                    <button onClick={() => changeSize(0.06)} className="nr-btn w-9 h-9 grid place-items-center rounded-full" aria-label="Larger text">
                      <Plus size={16} />
                    </button>
                  </div>
                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-muted">Page colour</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => pickTheme(t.id)}
                        aria-pressed={theme === t.id}
                        className={`rounded-xl p-1.5 text-xs font-bold transition ${theme === t.id ? "ring-2 ring-gold" : "ring-1 ring-[var(--line-strong)] hover:ring-[var(--muted)]"}`}
                      >
                        <span className="block h-10 rounded-lg grid place-items-center text-base font-extrabold" style={{ background: t.swatch, color: t.ink }}>
                          Aa
                        </span>
                        <span className="block mt-1">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          {tocOpen && (
            <nav className="xl:hidden glass !rounded-2xl p-3 mb-4 text-sm">
              {toc.map((h) => (
                <a key={h.id} href={`#${h.id}`} onClick={() => setTocOpen(false)} className="nr-btn block py-1.5 px-2 rounded-lg text-muted">
                  {withArabic(h.text)}
                </a>
              ))}
            </nav>
          )}

          {/* Text size: the student's choice, a little smaller on phones (globals.css, .nr-body). */}
          <div style={{ "--nr-size": size } as React.CSSProperties} className="nr-body">
            {children}
          </div>

          <div className="mt-12 rounded-2xl p-6 text-center border border-line bg-card">
            {!tracked ? (
              <>
                <p className="display text-2xl font-bold">Finished reading?</p>
                <p className="text-sm text-muted mt-1">Next: test your memory with flashcards.</p>
                <Link href={nextHref} className="btn btn-gold mt-4">
                  Go to flashcards →
                </Link>
              </>
            ) : claimed ? (
              <>
                <p className="display text-2xl font-bold flex items-center justify-center gap-2">
                  <Check className="text-gold" /> Notes done
                </p>
                <p className="text-sm text-muted mt-1">Next: test your memory with flashcards.</p>
                <Link href={nextHref} className="btn btn-gold mt-4">
                  Go to flashcards →
                </Link>
              </>
            ) : (
              <>
                <p className="display text-2xl font-bold">Finished reading?</p>
                <p className="text-sm text-muted mt-1">Mark it as read to complete step 1 of this chapter.</p>
                <button onClick={finish} disabled={pending} className="btn btn-gold mt-4">
                  {pending ? <Loader2 size={16} className="animate-spin" /> : REWARDS_ENABLED ? <span className="coin" /> : <Check size={16} />} Mark as read{REWARDS_ENABLED && " · +1"}
                </button>
              </>
            )}
          </div>
        </article>

        {!focus && (
          <aside className="hidden xl:block">
            <nav className="sticky top-24 glass p-4 max-h-[calc(100dvh-120px)] overflow-y-auto" aria-label="Contents">
              <p className="eyebrow mb-3">Contents</p>
              {toc.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block text-[13px] leading-snug py-1.5 pl-3 border-l-2 transition-colors ${
                    active === h.id ? "border-gold text-white font-bold" : "border-line text-muted hover:text-white"
                  }`}
                >
                  {withArabic(h.text)}
                </a>
              ))}
              <div className="mt-4">
                <div className="bar">
                  <span style={{ width: `${progress * 100}%` }} />
                </div>
                <p className="text-[11px] text-muted mt-1.5">{Math.round(progress * 100)}% read</p>
              </div>
            </nav>
          </aside>
        )}
      </div>

      <RewardModal kind="lesson" result={result} onClose={clear} nextHref={nextHref} nextLabel="Next: Flashcards →" />
    </>
  );
}
