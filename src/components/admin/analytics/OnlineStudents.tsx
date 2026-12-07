"use client";

import { useEffect, useState } from "react";
import Link from "@/components/ui/Link";
import { Monitor, Smartphone, Tablet, UserRound } from "lucide-react";
import { getLiveVisitors } from "@/app/admin/analytics/actions";
import type { LiveView } from "@/lib/analytics";
import { prettyPhone } from "@/lib/premium";
import { TRACK } from "@/lib/track-config";
import { Avatar, PremiumBadge } from "../ui";

type Student = LiveView["students"][number];

const DEVICE_ICON = { Mobile: Smartphone, Tablet, Desktop: Monitor } as const;

export function duration(secs: number) {
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

const whatsapp = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, "").replace(/^0/, "94")}`;

function gradeLine(s: Student) {
  // Students are asked only O/L or A/L now (grade 12/13 means A/L).
  return s.grade ? `${s.grade >= 12 ? "A/L" : "O/L"} student` : "";
}

/** Signed-in students with the website open now: who they are, how to reach them, and what they're looking at. */
export function OnlineStudentList({ students, now, limit }: { students: Student[]; now: number | null; limit?: number }) {
  const rows = limit ? students.slice(0, limit) : students;
  if (students.length === 0)
    return (
      <div className="flex flex-col items-center px-6 py-8 text-center">
        <span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-a-subtle text-a-faint">
          <UserRound size={18} />
        </span>
        <p className="text-sm font-medium text-a-fg">No signed-in students online</p>
        <p className="mt-1 max-w-sm text-[0.8125rem] text-a-muted">When a student who is signed in opens the website, their name appears here within a few seconds.</p>
      </div>
    );

  return (
    <ul className="divide-y divide-a-border">
      {rows.map((s) => {
        const I = DEVICE_ICON[(s.device ?? "Desktop") as keyof typeof DEVICE_ICON] ?? Monitor;
        const contact = [s.phone ? prettyPhone(s.phone) : null, s.email].filter(Boolean);
        return (
          <li key={s.user_id} className="flex items-start gap-3 py-3">
            <Avatar name={s.name} url={s.avatar_url} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Link href={`/admin/students/${s.user_id}`} className="truncate text-[0.875rem] font-semibold text-a-fg hover:underline">
                  {s.name}
                </Link>
                <PremiumBadge status={s.premium} />
              </div>
              {gradeLine(s) && <p className="truncate text-xs text-a-muted">{gradeLine(s)}</p>}
              <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
                {s.phone && (
                  <a href={whatsapp(s.phone)} target="_blank" rel="noreferrer" className="text-a-accent-text hover:underline" title="Message on WhatsApp">
                    {prettyPhone(s.phone)}
                  </a>
                )}
                {s.email && <span className="max-w-[260px] truncate text-a-muted">{s.email}</span>}
                {contact.length === 0 && <span className="text-a-faint">No contact details yet</span>}
              </p>
              <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-a-faint" title={s.current_path}>
                <I size={12} className="shrink-0" />
                <span className="truncate">
                  Now on <span className="text-a-muted">{s.page.label}</span>
                  {s.page_count > 1 && ` · ${s.page_count} pages`}
                  {s.city && ` · ${s.city}`}
                </span>
              </p>
            </div>
            <span className="shrink-0 text-right text-xs">
              <span className="block font-medium tabular-nums text-a-fg">{now === null ? "—" : duration((now - new Date(s.started_at).getTime()) / 1000)}</span>
              <span className="block text-a-faint">on site</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The same list on the Overview page, refreshing every 10 seconds. */
export function OnlineStudentsCard({ initial }: { initial: LiveView }) {
  const [data, setData] = useState(initial);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await getLiveVisitors().catch(() => null);
      if (alive && r && !("error" in r)) setData(r);
    };
    const poll = window.setInterval(load, TRACK.liveRefreshMs);
    setNow(Date.now());
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(poll);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const guests = Math.max(0, data.online - (data.signed_in_online ?? 0));
  return (
    <section className="a-card min-w-0">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-semibold text-a-fg">Students online now</h2>
          <p className="mt-0.5 text-[0.8125rem] text-a-muted">
            {data.hasStudents
              ? `${data.signed_in_online ?? 0} signed in${data.premium_online ? ` (${data.premium_online} with Premium)` : ""} · ${guests} ${guests === 1 ? "guest" : "guests"} not signed in`
              : "Run the live-students migration in Supabase to see names here."}
          </p>
        </div>
        <Link href="/admin/analytics" className="a-btn a-btn-ghost a-btn-sm">
          Realtime
        </Link>
      </header>
      <div className="px-4 pb-2 sm:px-5">{data.hasStudents && <OnlineStudentList students={data.students} now={now} limit={8} />}</div>
      {data.students.length > 8 && (
        <p className="border-t border-a-border px-5 py-2.5 text-xs text-a-muted">
          +{data.students.length - 8} more in <Link href="/admin/analytics" className="text-a-accent-text hover:underline">Analytics → Realtime</Link>
        </p>
      )}
    </section>
  );
}
