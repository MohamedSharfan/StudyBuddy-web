"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, BookMarked, ChartColumn, Inbox, LayoutDashboard, Menu, Settings, ShieldCheck, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/ui/Logo";

const ITEMS: { href: string; label: string; short?: string; icon: typeof Inbox }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/requests", label: "Unlock requests", short: "Requests", icon: Inbox },
  { href: "/admin/content", label: "Content", icon: BookMarked },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const isActive = (path: string, href: string) => (href === "/admin" ? path === href : path.startsWith(href));

function NavLinks({ pending, path }: { pending: number; path: string }) {
  return (
    <nav className="flex flex-col gap-1.5">
      {ITEMS.map(({ href, label, icon: I }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(path, href) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 lg:py-2.5 font-bold text-sm transition-colors ${
            isActive(path, href) ? "bg-card-2 text-gold shadow-[inset_3px_0_0_var(--gold)]" : "text-muted hover:text-white hover:bg-white/5"
          }`}
        >
          <I size={18} /> {label}
          {href === "/admin/requests" && pending > 0 && <span className="ml-auto rounded-full bg-lilac text-bg text-[11px] px-2 py-0.5">{pending}</span>}
        </Link>
      ))}
    </nav>
  );
}

type Who = { name: string; email: string | null; avatarUrl: string | null | undefined };

function Account({ who }: { who: Who }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Avatar name={who.name} url={who.avatarUrl} size={36} />
        <div className="min-w-0">
          <p className="text-sm font-bold truncate">{who.name}</p>
          <p className="text-[11px] text-muted truncate">{who.email}</p>
        </div>
      </div>
      <Link href="/home" className="btn btn-ghost btn-sm w-full">
        <ArrowLeft size={14} /> Back to app
      </Link>
    </div>
  );
}

/** Desktop: fixed sidebar. */
export function AdminSidebar({ pending, who }: { pending: number; who: Who }) {
  const path = usePathname();
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[250px] border-r border-line bg-bg-2 p-5 flex-col gap-5 z-30">
      <Logo href="/admin" size={36} />
      <p className="flex items-center gap-2 text-sm font-bold text-gold">
        <ShieldCheck size={15} /> Admin panel
      </p>
      <NavLinks pending={pending} path={path} />
      <div className="mt-auto">
        <Account who={who} />
      </div>
    </aside>
  );
}

/** Phones and tablets: sticky top bar with the current page and a menu that opens every admin page. */
export function AdminTopBar({ pending, who }: { pending: number; who: Who }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = [...ITEMS].reverse().find((i) => isActive(path, i.href)) ?? ITEMS[0];

  // Close after navigating, and on Escape.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden sticky top-0 z-40">
      <header className="flex items-center gap-2 border-b border-line bg-bg-2/95 backdrop-blur px-4 h-14">
        <div className="min-w-0 flex-none">
          <Logo href="/admin" size={30} />
        </div>
        <span className="ml-1 hidden min-[400px]:inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] font-bold text-gold">
          <ShieldCheck size={12} /> Admin
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="admin-menu"
          className="ml-auto relative flex flex-none items-center gap-2 rounded-xl border border-line px-3 h-10 text-sm font-bold text-muted hover:text-white"
        >
          <current.icon size={16} className="text-gold" />
          <span className="hidden min-[360px]:inline max-w-[90px] truncate">{current.short ?? current.label}</span>
          {open ? <X size={18} /> : <Menu size={18} />}
          {pending > 0 && !open && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-lilac" aria-label={`${pending} pending requests`} />}
        </button>
      </header>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 top-14 bg-black/50" onClick={() => setOpen(false)} />
          <div id="admin-menu" className="absolute inset-x-0 top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-line bg-bg-2 p-4 space-y-5 shadow-2xl pop">
            <NavLinks pending={pending} path={path} />
            <div className="border-t border-line pt-4">
              <Account who={who} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
