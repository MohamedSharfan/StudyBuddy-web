/* eslint-disable @next/next/no-img-element */
import Link from "@/components/ui/Link";
import { ArrowDownRight, ArrowUpRight, ChevronLeft } from "lucide-react";
import { InfoTip } from "./ClientUi";

export { InfoTip };

/**
 * Admin UI primitives. Server-safe (no hooks); interactive pieces live in ClientUi.tsx.
 * Styling comes from app/admin/admin.css tokens.
 */

const nf = new Intl.NumberFormat("en-US");
export const fmt = (n: number | null | undefined) => nf.format(Math.round(Number(n ?? 0)));

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-a-muted hover:text-a-fg">
          <ChevronLeft size={15} /> {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[1.375rem] sm:text-2xl font-semibold tracking-tight text-a-fg">{title}</h1>
          {description && <p className="mt-1 text-sm text-a-muted max-w-2xl">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  description,
  action,
  children,
  className = "",
  bodyClassName = "p-4 sm:p-5",
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`a-card min-w-0 ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 sm:px-5 pt-4 sm:pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-[0.9375rem] font-semibold text-a-fg">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.8125rem] text-a-muted">{description}</p>}
          </div>
          {action && <div className="flex items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Change against the previous period, e.g. "▲ 12%" in green. */
export function Delta({ now, before, invert = false, suffix }: { now: number; before: number | null | undefined; invert?: boolean; suffix?: string }) {
  if (before == null) return null;
  if (before === 0) {
    return now > 0 ? <span className="text-xs text-a-faint">No data in the previous period</span> : null;
  }
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="text-xs text-a-faint">No change{suffix ? ` ${suffix}` : ""}</span>;
  const good = invert ? pct < 0 : pct > 0;
  const Icon = pct > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-xs">
      <span className={`inline-flex items-center gap-0.5 font-medium ${good ? "text-a-success" : "text-a-danger"}`}>
        <Icon size={13} />
        {Math.abs(pct)}%
      </span>
      {suffix && <span className="text-a-faint">{suffix}</span>}
    </span>
  );
}

export function StatCard({
  label,
  value,
  info,
  footer,
  href,
}: {
  label: string;
  value: React.ReactNode;
  info?: string;
  footer?: React.ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-1.5 text-[0.8125rem] text-a-muted">
        <span className="truncate">{label}</span>
        {info && <InfoTip text={info} />}
      </div>
      <div className="mt-1.5 text-2xl sm:text-[1.75rem] font-semibold tracking-tight tabular-nums text-a-fg truncate">{value}</div>
      {footer && <div className="mt-1 min-h-[18px]">{footer}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="a-card block p-4 min-w-0 transition-colors hover:border-a-border-strong">
      {body}
    </Link>
  ) : (
    <div className="a-card p-4 min-w-0">{body}</div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "accent" | "success" | "warning" | "danger"; children: React.ReactNode }) {
  return <span className={`a-badge ${tone === "neutral" ? "" : `a-badge-${tone}`}`}>{children}</span>;
}

/** A student's Premium for the current package (requested | active | expired | revoked | free). */
export function PremiumBadge({ status }: { status: string | null }) {
  if (status === "active") return <Badge tone="success">Premium unlocked</Badge>;
  if (status === "requested") return <Badge tone="warning">Asked to unlock</Badge>;
  if (status === "expired") return <Badge>Premium ended</Badge>;
  if (status === "revoked") return <Badge tone="danger">Locked again</Badge>;
  return <Badge>Free chapters</Badge>;
}

/** The same, from a Premium list row: access (free | active | expired | revoked) and whether they asked. */
export function premiumStatusOf(access: string, asked: boolean) {
  return access === "free" ? (asked ? "requested" : "free") : access;
}

export function EmptyState({ icon: I, title, children }: { icon?: React.ComponentType<{ size?: number; className?: string }>; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {I && (
        <span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-a-subtle text-a-faint">
          <I size={18} />
        </span>
      )}
      <p className="text-sm font-medium text-a-fg">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[0.8125rem] text-a-muted">{children}</p>}
    </div>
  );
}

export type BarRow = { key: string; label: React.ReactNode; sub?: React.ReactNode; value: number; title?: string };

/** Ranked list with a proportional bar behind each row (Plausible-style). */
export function BarList({ rows, valueLabel, limit = 8, empty = "No data for this period." }: { rows: BarRow[]; valueLabel: string; limit?: number; empty?: string }) {
  const total = rows.reduce((n, r) => n + r.value, 0);
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length || total === 0) return <p className="py-6 text-center text-[0.8125rem] text-a-muted">{empty}</p>;
  return (
    <div>
      <div className="flex justify-between px-1 pb-2 text-xs text-a-faint">
        <span>Name</span>
        <span>{valueLabel}</span>
      </div>
      <ul className="space-y-1">
        {rows.slice(0, limit).map((r) => (
          <li key={r.key} className="relative flex items-center gap-3 rounded-md px-2.5 py-1.5 text-[0.8125rem]" title={r.title}>
            <span className="absolute inset-y-0 left-0 rounded-md bg-a-chart-soft opacity-70" style={{ width: `${(r.value / max) * 100}%` }} />
            <span className="relative min-w-0 flex-1">
              <span className="block truncate text-a-fg">{r.label}</span>
              {r.sub && <span className="block truncate text-xs text-a-muted">{r.sub}</span>}
            </span>
            <span className="relative shrink-0 tabular-nums font-medium text-a-fg">{fmt(r.value)}</span>
            <span className="relative w-10 shrink-0 text-right tabular-nums text-xs text-a-faint">{Math.round((r.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: number }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?";
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-a-accent-soft font-semibold text-a-accent-text"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" referrerPolicy="no-referrer" /> : initials}
    </span>
  );
}

/** Link-based segmented control (keeps state in the URL). */
export function SegmentedLinks({ items, current, label }: { items: { id: string; label: string; short?: string; href: string }[]; current: string; label: string }) {
  return (
    <nav className="a-seg" aria-label={label}>
      {items.map((i) => (
        <Link key={i.id} href={i.href} aria-current={i.id === current ? "page" : undefined} scroll={false} aria-label={i.short ? i.label : undefined}>
          {i.short ? (
            <>
              <span className="sm:hidden">{i.short}</span>
              <span className="hidden sm:inline">{i.label}</span>
            </>
          ) : (
            i.label
          )}
        </Link>
      ))}
    </nav>
  );
}

export function LiveDot({ on = true }: { on?: boolean }) {
  return (
    <span className="relative inline-flex h-2 w-2">
      {on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-a-success opacity-50 motion-reduce:animate-none" />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${on ? "bg-a-success" : "bg-a-faint"}`} />
    </span>
  );
}

export function relativeTime(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function shortDate(iso: string, withTime = false) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Colombo",
  });
}
