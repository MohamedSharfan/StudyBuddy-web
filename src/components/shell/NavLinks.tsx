"use client";

import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { Bot, House, LayoutGrid, MessageCircle, ShieldCheck, Star, Trophy, UserRound } from "lucide-react";
import { PANDA_ENABLED, RANKS_ENABLED, teacherWhatsAppLink } from "@/lib/config";

// "Ask tutor" (WhatsApp) is for every student, free or Premium.
const ITEMS: { href: string; label: string; icon: typeof House; match: string[]; external?: boolean; sideLabel?: string }[] = [
  { href: "/home", label: "Home", icon: House, match: ["/home"] },
  { href: "/subjects", label: "Subjects", icon: LayoutGrid, match: ["/subjects", "/learn"] },
  { href: teacherWhatsAppLink(), label: "Ask tutor", sideLabel: "Ask a tutor", icon: MessageCircle, match: [], external: true },
  { href: "/leaderboard", label: "Ranks", icon: Trophy, match: ["/leaderboard"] },
  { href: "/panda", label: "AI Panda", icon: Bot, match: ["/panda"] },
  { href: "/profile", label: "Profile", icon: UserRound, match: ["/profile", "/rewards", "/u/"] },
  // Side menu only (see BottomNav).
  { href: "/reviews", label: "Reviews", icon: Star, match: ["/reviews"] },
].filter((i) => (i.href !== "/leaderboard" || RANKS_ENABLED) && (i.href !== "/panda" || PANDA_ENABLED));

function useActive() {
  const path = usePathname();
  return (match: string[]) => match.some((m) => path === m || path.startsWith(m.endsWith("/") ? m : m + "/") || path.startsWith(m));
}

export function SideNav({ isAdmin }: { isAdmin: boolean }) {
  const isActive = useActive();
  return (
    <nav className="flex flex-col gap-1.5" aria-label="Main">
      {ITEMS.map(({ href, label, sideLabel, icon: I, match, external }) => {
        const active = !external && isActive(match);
        const cls = `flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold ${active ? "bg-card-2 text-white" : "text-muted hover:text-white hover:bg-white/[.04]"}`;
        const inner = (
          <>
            <I size={19} className={active ? "text-gold" : ""} />
            {sideLabel ?? label}
          </>
        );
        return external ? (
          <a key={label} href={href} target="_blank" rel="noreferrer" className={cls}>
            {inner}
          </a>
        ) : (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cls}>
            {inner}
          </Link>
        );
      })}
      {isAdmin && (
        <Link
          href="/admin"
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold text-gold hover:bg-card-2 border border-gold"
        >
          <ShieldCheck size={19} /> Admin panel
        </Link>
      )}
    </nav>
  );
}

export function BottomNav() {
  const isActive = useActive();
  const items = ITEMS.filter((i) => i.href !== "/leaderboard" && i.href !== "/reviews");
  return (
    <nav
      aria-label="Main"
      className="app-bottomnav lg:hidden fixed bottom-0 inset-x-0 z-40 bg-bg-2 border-t border-line px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex justify-around"
    >
      {items.map(({ href, label, icon: I, match, external }) => {
        const active = !external && isActive(match);
        const cls = "flex flex-col items-center gap-0.5 px-2 py-1.5 min-w-[60px]";
        const inner = (
          <>
            <I size={21} className={active ? "text-gold" : "text-muted"} />
            <span className={`text-[11px] font-semibold ${active ? "text-white" : "text-muted"}`}>{label}</span>
          </>
        );
        return external ? (
          <a key={label} href={href} target="_blank" rel="noreferrer" className={cls}>
            {inner}
          </a>
        ) : (
          <Link key={href} href={href} className={cls} aria-current={active ? "page" : undefined}>
            {inner}
          </Link>
        );
      })}
    </nav>
  );
}
