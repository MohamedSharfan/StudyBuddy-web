import Link from "@/components/ui/Link";
import { Check, Lock } from "lucide-react";
import type { ChapterSummary } from "@/lib/catalog";
import { LockedLink } from "@/components/premium/PremiumProvider";

export type StarState = "done" | "progress" | "open" | "locked";

export type StarItem = {
  chapter: ChapterSummary;
  href: string;
  state: StarState;
  steps: boolean[]; // notes, flashcards, quiz, past papers
  next?: boolean;
  /** One of the free chapters while Premium is on. */
  free?: boolean;
};

/** Chapters of one grade as a simple list: number, title, step progress and lock state. */
export function ChapterList({ items, showProgress = true, unit = "Chapter" }: { items: StarItem[]; showProgress?: boolean; unit?: string }) {
  return (
    <ol className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
      {items.map((it) => {
        const c = it.chapter;
        const locked = it.state === "locked";
        const Item = locked ? LockedLink : Link;
        return (
          <li key={c.id} className="min-w-0">
            <Item
              href={it.href}
              className={`glass glass-hover flex items-center gap-3.5 p-3.5 ${showProgress && it.next ? "!border-gold/60" : ""}`}
              aria-label={`${unit} ${c.number}: ${c.title}${locked ? " (locked)" : ""}`}
            >
              <span
                className={`grid place-items-center w-10 h-10 rounded-xl flex-none font-bold ${
                  it.state === "done" ? "bg-gold text-bg" : locked ? "bg-gold/10 text-gold border border-gold/50" : "bg-card-2 text-white"
                }`}
              >
                {it.state === "done" ? <Check size={18} strokeWidth={3} /> : locked ? <Lock size={16} /> : c.number}
              </span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-2 text-xs text-muted">
                  {unit} {c.number}
                  {it.free && <span className="text-gold font-semibold">Free</span>}
                  {locked && <span className="text-gold font-semibold">Premium</span>}
                  {showProgress && it.next && <span className="text-gold font-semibold">Up next</span>}
                </span>
                <span className={`chapter-title block font-semibold leading-snug truncate ${locked ? "text-muted" : ""}`}>
                  {c.title}
                </span>
              </span>
              {showProgress && (
                <span className="hidden sm:flex gap-1 flex-none" aria-hidden>
                  {it.steps.map((s, k) => (
                    <span key={k} className={`h-1.5 w-4 rounded-full ${s ? "bg-gold" : "bg-line"}`} />
                  ))}
                </span>
              )}
            </Item>
          </li>
        );
      })}
    </ol>
  );
}
