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

/** Chapters of one grade as a simple list: number, title, step progress and lock state.
 *  Chapters with a group (Tamil units) are listed under the group's heading. */
export function ChapterList({ items, showProgress = true, unit = "Chapter" }: { items: StarItem[]; showProgress?: boolean; unit?: string }) {
  if (items.some((it) => it.chapter.group)) {
    const groups: { name: string; note: string; items: StarItem[] }[] = [];
    for (const it of items) {
      const g = it.chapter.group!;
      if (groups.at(-1)?.name !== g.name) groups.push({ ...g, items: [] });
      groups.at(-1)!.items.push(it);
    }
    return (
      <div className="space-y-6">
        {groups.map((g, i) => (
          <section key={g.name} aria-labelledby={`group-${i}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 mb-2.5">
              <h3 id={`group-${i}`} lang="ta" className="font-bold text-lg leading-8">
                <span className="text-gold mr-2">{i + 1}.</span>{g.name}
              </h3>
              <span className="text-xs text-muted leading-6">{g.note} · {g.items.length} {g.items.length === 1 ? unit.toLowerCase() : `${unit.toLowerCase()}s`}</span>
            </div>
            <List items={g.items} showProgress={showProgress} unit={unit} position />
          </section>
        ))}
      </div>
    );
  }
  return <List items={items} showProgress={showProgress} unit={unit} />;
}

function List({ items, showProgress, unit, position = false }: { items: StarItem[]; showProgress: boolean; unit: string; position?: boolean }) {
  return (
    <ol className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
      {items.map((it, index) => {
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
                  it.state === "done" ? "bg-gold text-bg" : locked ? "bg-card-2 text-gold border border-gold" : "bg-card-2 text-white"
                }`}
              >
                {it.state === "done" ? <Check size={18} strokeWidth={3} /> : locked ? <Lock size={16} /> : position ? index + 1 : c.number}
              </span>
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-2 text-xs text-muted">
                  {position ? `${unit} ${index + 1}` : `${unit} ${c.number}`}
                  {it.free && <span className="text-gold font-semibold">Free</span>}
                  {locked && <span className="text-gold font-semibold">Premium</span>}
                  {showProgress && it.next && <span className="text-gold font-semibold">Up next</span>}
                </span>
                <span className={`chapter-title block font-semibold leading-snug ${position ? "line-clamp-2" : "truncate"} ${locked ? "text-muted" : ""}`}>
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
