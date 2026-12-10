"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "@/components/ui/Link";
import { usePathname } from "next/navigation";
import { Bot, BookOpen, ChartNoAxesColumn, Crown, ExternalLink, Inbox, LayoutGrid, LogOut, Menu, MessageSquareQuote, Settings, Users, X } from "lucide-react";
import { Avatar } from "./ui";

type Item = { href: string; label: string; icon: typeof Inbox; badge?: "pending" | "reviews" };

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Insights",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutGrid },
      { href: "/admin/analytics", label: "Analytics", icon: ChartNoAxesColumn },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/admin/premium", label: "Premium", icon: Crown, badge: "pending" },
      { href: "/admin/students", label: "Students", icon: Users },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote, badge: "reviews" },
      { href: "/admin/content", label: "Content", icon: BookOpen },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/panda", label: "AI Panda", icon: Bot },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const isActive = (path: string, href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));

type Who = { name: string; email: string | null; avatarUrl: string | null | undefined };

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 rounded-md">
      <span className="relative h-7 w-7 overflow-hidden rounded-md border border-a-border">
        <Image src="/studybuddy-logo.jpg" alt="" fill sizes="28px" className="object-cover scale-[1.35] translate-y-[6%]" />
      </span>
      <span className="text-[0.9375rem] font-semibold tracking-tight text-a-fg">StudyBuddy</span>
      <span className="rounded-md border border-a-border px-1.5 py-px text-[0.6875rem] font-medium text-a-muted">Admin</span>
    </Link>
  );
}

function Nav({ pending, reviews, path }: { pending: number; reviews: number; path: string }) {
  return (
    <nav aria-label="Admin" className="space-y-5">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="px-2.5 pb-1.5 text-[0.6875rem] font-medium uppercase tracking-wider text-a-faint">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map(({ href, label, icon: I, badge }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors ${
                      active ? "bg-a-hover font-medium text-a-fg" : "text-a-muted hover:bg-a-hover hover:text-a-fg"
                    }`}
                  >
                    <I size={16} className={active ? "text-a-fg" : "text-a-faint"} />
                    <span className="flex-1 truncate">{label}</span>
                    {badge && (badge === "pending" ? pending : reviews) > 0 && (
                      <span className="rounded-md bg-a-accent-soft px-1.5 text-xs font-medium tabular-nums text-a-accent-text">{badge === "pending" ? pending : reviews}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Account({ who }: { who: Who }) {
  return (
    <div className="space-y-1 border-t border-a-border pt-3">
      <a href="/" target="_blank" rel="noreferrer" className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-a-muted hover:bg-a-hover hover:text-a-fg">
        <ExternalLink size={16} className="text-a-faint" /> View website
      </a>
      <div className="flex items-center gap-2.5 px-2.5 py-2">
        <Avatar name={who.name} url={who.avatarUrl} size={30} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-a-fg">{who.name}</p>
          <p className="truncate text-xs text-a-faint">{who.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon !w-8" aria-label="Sign out" title="Sign out">
            <LogOut size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}

/** Desktop sidebar. */
export function AdminSidebar({ pending, reviews = 0, who }: { pending: number; reviews?: number; who: Who }) {
  const path = usePathname();
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[240px] flex-col border-r border-a-border bg-a-surface px-3 py-4">
      <div className="px-1.5 pb-5">
        <Brand />
      </div>
      <div className="flex-1 overflow-y-auto">
        <Nav pending={pending} reviews={reviews} path={path} />
      </div>
      <Account who={who} />
    </aside>
  );
}

/** Phones and tablets: top bar with a slide-out menu. */
export function AdminTopBar({ pending, reviews = 0, who }: { pending: number; reviews?: number; who: Who }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-a-border bg-a-surface/90 px-3 backdrop-blur">
        <button type="button" onClick={() => setOpen(true)} className="a-btn a-btn-ghost a-btn-icon relative" aria-label="Open menu" aria-expanded={open} aria-controls="admin-drawer">
          <Menu size={20} />
          {pending + reviews > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-a-accent" aria-hidden />}
        </button>
        <Brand />
      </header>

      <div className={`lg:hidden fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} inert={!open}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <div
          id="admin-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
          className={`absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-a-surface px-3 py-3 shadow-[var(--a-shadow-lg)] transition-transform duration-200 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-1.5 pb-4">
            <Brand />
            <button type="button" onClick={() => setOpen(false)} className="a-btn a-btn-ghost a-btn-icon" aria-label="Close menu">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <Nav pending={pending} reviews={reviews} path={path} />
          </div>
          <Account who={who} />
        </div>
      </div>
    </>
  );
}
