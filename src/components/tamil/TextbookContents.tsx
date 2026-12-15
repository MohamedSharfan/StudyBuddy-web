"use client";

import { useEffect, useRef, useState } from "react";
import { Check, List, Search } from "lucide-react";
import Link from "@/components/ui/Link";
import { bookNames, type Book } from "@/lib/tamil-textbooks";

export type ContentsItem = { book: Book; title: string; href: string; chapter: string; id: string; pages: string };
export function TextbookContents({ entries, current }: { entries: ContentsItem[]; current: string }) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const query = search.trim().normalize();
  const matches = entries.filter((e) => [e.title, e.chapter, bookNames[e.book], e.pages].join(" ").normalize().includes(query));
  useEffect(() => {
    const menu = list.current;
    const active = menu?.querySelector<HTMLElement>('[aria-current="page"]');
    if (menu && active && !query) menu.scrollTop = Math.max(0, active.offsetTop - menu.clientHeight / 3);
  }, [current, expanded, query]);

  return (
    <nav aria-label="பாடநூல் பகுதிகள்" className="glass p-3 lg:sticky lg:top-32">
      <button className="flex w-full items-center gap-2 px-1 py-2 font-bold text-lilac lg:hidden" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
        <List size={19} />பகுதியைத் தெரிவுசெய்க ({entries.length})
      </button>
      <div className={expanded ? "" : "hidden lg:block"}>
        <h2 className="hidden lg:block text-lilac font-bold mb-3 px-1">பாடப் பகுதிகள் · {entries.length}</h2>
        <label className="relative block">
          <Search size={16} className="absolute top-4 left-3 text-muted" aria-hidden />
          <input type="search" className="input !pl-9 !text-sm" placeholder="பாடத்தைத் தேடுக" aria-label="பாடத்தைத் தேடுக"
            value={search} onChange={(e) => { setSearch(e.target.value); if (list.current) list.current.scrollTop = 0; }} />
        </label>
        <div ref={list} className="relative mt-3 max-h-[45dvh] lg:max-h-[55dvh] overflow-y-auto overscroll-contain">
          {!matches.length && <p className="text-muted p-2 text-sm">பகுதி எதுவும் கிடைக்கவில்லை.</p>}
          {matches.map((item, i) => (
            <div key={item.id}>
              {item.book !== matches[i - 1]?.book && <h3 className="px-2 mt-2 mb-1 text-gold text-sm font-bold">{bookNames[item.book]}</h3>}
              <Link href={item.href} aria-current={current === item.id ? "page" : undefined}
                onClick={() => { setExpanded(false); setSearch(""); }}
                className={`block rounded-xl p-2.5 text-sm leading-6 ${current === item.id ? "bg-card-2 font-bold text-white" : "text-muted hover:text-white"}`}>
                <span className="flex items-start justify-between gap-1">{item.title}{current === item.id && <Check size={16} aria-hidden className="shrink-0 mt-1 text-gold" />}</span>
                <span className="text-xs text-muted">பக். {item.pages}</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
