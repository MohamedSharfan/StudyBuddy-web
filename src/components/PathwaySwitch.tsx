"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { PATHWAY_COOKIE } from "@/lib/config";

type Pathway = { id: string; name: string; description: string };

/**
 * Foundation / Standard pathway for Mathematics. The choice is remembered on the phone (a cookie, like the medium),
 * and every Maths page shows the notes, flashcards, quiz and solutions of that pathway.
 * `full`: two cards with the descriptions (subject page). Otherwise a compact switch (chapter pages).
 */
export function PathwaySwitch({ pathways, current, full = false }: { pathways: Pathway[]; current: string; full?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const choose = (id: string) => {
    if (id === current) return;
    document.cookie = `${PATHWAY_COOKIE}=${id}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    start(() => router.refresh());
  };

  if (full)
    return (
      <div role="radiogroup" aria-label="Study pathway" className="grid sm:grid-cols-2 gap-3">
        {pathways.map((p) => {
          const on = p.id === current;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(p.id)}
              disabled={pending}
              className={`glass text-left p-4 flex gap-3 items-start transition-colors ${on ? "!border-gold !bg-card-2" : "glass-hover"}`}
            >
              <span className={`grid place-items-center w-6 h-6 rounded-full flex-none mt-0.5 border-2 ${on ? "bg-gold border-gold text-bg" : "border-faint"}`}>
                {on && (pending ? <Loader2 size={13} className="animate-spin" /> : <Check size={14} strokeWidth={3} />)}
              </span>
              <span className="min-w-0">
                <span className="block font-bold">{p.name}</span>
                <span className="block text-sm text-muted mt-0.5 leading-snug">{p.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    );

  return (
    <div role="radiogroup" aria-label="Study pathway" className="inline-flex rounded-xl border border-line p-1 text-sm">
      {pathways.map((p) => {
        const on = p.id === current;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(p.id)}
            disabled={pending}
            title={p.description}
            className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${on ? "bg-card-2 text-white" : "text-muted hover:text-white"}`}
          >
            {on && pending && <Loader2 size={13} className="animate-spin" />}
            {p.name.replace(/\s*Pathway$/, "")}
          </button>
        );
      })}
    </div>
  );
}
