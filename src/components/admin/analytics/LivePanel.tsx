"use client";

import { useEffect, useState } from "react";
import Link from "@/components/ui/Link";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { getLiveVisitors } from "@/app/admin/analytics/actions";
import type { LiveView } from "@/lib/analytics";
import { TRACK } from "@/lib/track-config";
import { InfoTip, LiveDot } from "../ui";
import { duration, OnlineStudentList } from "./OnlineStudents";

const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

function place(s: { city: string | null; country: string | null }) {
  let country = s.country ?? "";
  try {
    if (s.country && regionNames) country = regionNames.of(s.country) ?? s.country;
  } catch {
    // keep the code
  }
  return [s.city, country].filter(Boolean).join(", ") || "Unknown location";
}

const DEVICE_ICON = { Mobile: Smartphone, Tablet, Desktop: Monitor } as const;
const SHOW = 6;

/** Who is on the site right now. Refreshes every 10 seconds; time on site counts up every second. */
export function LivePanel({ initial }: { initial: LiveView }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  // null until mounted, so server and browser render the same HTML.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      const r = await getLiveVisitors().catch((e: Error) => ({ error: e.message }));
      if (!alive) return;
      if ("error" in r) setError(r.error);
      else {
        setData(r);
        setError(null);
      }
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

  const maxMinute = Math.max(1, ...data.per_minute.map((m) => m.views));
  const updated = now === null ? null : Math.max(0, Math.round((now - new Date(data.at).getTime()) / 1000));
  const sessions = all ? data.sessions : data.sessions.slice(0, SHOW);

  return (
    <section className="a-card min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-a-border px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold">
          <LiveDot on={data.online > 0} /> Realtime
          <InfoTip text="People with the website open right now (active in the last 75 seconds). This panel refreshes every 10 seconds." />
        </h2>
        <p className="text-xs text-a-faint" aria-live="polite">
          {error ? <span className="text-a-danger">Couldn&apos;t refresh. Retrying…</span> : updated === null ? "Live" : `Updated ${updated}s ago`}
        </p>
      </header>

      <div className="grid divide-y divide-a-border md:grid-cols-[minmax(220px,0.8fr)_1fr_1.3fr] md:divide-x md:divide-y-0">
        {/* Totals */}
        <div className="p-4 sm:p-5">
          <p className="text-[0.8125rem] text-a-muted">Visitors online now</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{data.online}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 md:grid-cols-1 md:gap-2">
            {[
              ...(data.hasStudents
                ? [
                    { l: "Signed-in students", v: data.signed_in_online ?? 0 },
                    { l: "With Premium", v: data.premium_online ?? 0 },
                  ]
                : []),
              { l: "Visitors, last 30 min", v: data.last_30_min },
              { l: "Page views, last 30 min", v: data.views_30_min },
              { l: "Visitors today", v: data.today },
            ].map((x) => (
              <div key={x.l} className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-0.5">
                <dt className="text-a-muted">{x.l}</dt>
                <dd className="text-sm font-medium tabular-nums text-a-fg">{x.v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <div className="flex h-12 items-end gap-[2px]" role="img" aria-label="Page views per minute over the last 30 minutes">
              {data.per_minute.map((m) => (
                <div
                  key={m.minute}
                  className={`flex-1 rounded-t-[2px] ${m.views ? "bg-a-chart" : "bg-a-border"}`}
                  style={{ height: m.views ? `${Math.max(8, (m.views / maxMinute) * 100)}%` : "2px" }}
                  title={`${new Date(m.minute).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" })} · ${m.views} page views`}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[0.6875rem] text-a-faint">
              <span>30 min ago</span>
              <span>Now</span>
            </div>
          </div>
        </div>

        {/* Active pages */}
        <div className="min-w-0 p-4 sm:p-5">
          <div className="mb-2 flex justify-between text-xs text-a-faint">
            <span>Active pages</span>
            <span>Visitors</span>
          </div>
          {data.pages.length === 0 ? (
            <p className="py-6 text-center text-[0.8125rem] text-a-muted">Nobody is on the site right now.</p>
          ) : (
            <ul className="divide-y divide-a-border">
              {data.pages.slice(0, 8).map((p) => (
                <li key={p.path} className="flex items-center gap-3 py-2" title={p.path}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8125rem] text-a-fg">{p.label}</span>
                    {p.detail && (
                      <span lang="ta" className="block truncate text-xs text-a-muted">
                        {p.detail}
                      </span>
                    )}
                  </span>
                  <span className="text-sm font-medium tabular-nums">{p.visitors}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Active visitors */}
        <div className="min-w-0 p-4 sm:p-5">
          <div className="mb-2 flex justify-between text-xs text-a-faint">
            <span>Active visitors</span>
            <span>Time on site</span>
          </div>
          {data.sessions.length === 0 ? (
            <p className="py-6 text-center text-[0.8125rem] text-a-muted">New visitors appear here within a few seconds.</p>
          ) : (
            <>
              <ul className="divide-y divide-a-border">
                {sessions.map((s) => {
                  const I = DEVICE_ICON[(s.device ?? "Desktop") as keyof typeof DEVICE_ICON] ?? Monitor;
                  return (
                    <li key={s.id} className="flex items-start gap-3 py-2">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md bg-a-subtle text-a-muted" title={s.device ?? undefined}>
                        <I size={14} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          {s.user_id && s.name ? (
                            <Link href={`/admin/students/${s.user_id}`} className="truncate text-[0.8125rem] font-semibold text-a-fg hover:underline">
                              {s.name}
                            </Link>
                          ) : (
                            <span className="truncate text-[0.8125rem] font-medium text-a-fg">{place(s)}</span>
                          )}
                          {s.premium === "active" ? (
                            <span className="a-badge a-badge-success !h-[18px] !px-1.5 !text-[0.6875rem]">Premium</span>
                          ) : s.signed_in ? (
                            <span className="a-badge a-badge-accent !h-[18px] !px-1.5 !text-[0.6875rem]">Signed in</span>
                          ) : (
                            <span className="a-badge !h-[18px] !px-1.5 !text-[0.6875rem]">{s.is_new_visitor ? "Guest" : "Returning guest"}</span>
                          )}
                        </span>
                        {s.user_id && s.name && <span className="block truncate text-xs text-a-muted">{place(s)}</span>}
                        <span className="block truncate text-xs text-a-muted" title={s.current_path}>
                          {s.page.label}
                        </span>
                        <span className="block truncate text-xs text-a-faint">
                          {s.source} · {[s.browser, s.os].filter(Boolean).join(", ")} · {s.page_count} {s.page_count === 1 ? "page" : "pages"}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-medium tabular-nums text-a-fg">
                        {now === null ? "—" : duration((now - new Date(s.started_at).getTime()) / 1000)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {data.sessions.length > SHOW && (
                <button type="button" onClick={() => setAll((a) => !a)} className="a-btn a-btn-ghost a-btn-sm mt-2 w-full">
                  {all ? "Show fewer" : `Show all ${data.sessions.length}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {data.hasStudents && (
        <div className="border-t border-a-border p-4 sm:p-5">
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[0.8125rem] font-semibold text-a-fg">Students online now</h3>
            <span className="text-xs text-a-faint">Signed-in students, with their details. Open a name to see their progress.</span>
          </div>
          <OnlineStudentList students={data.students} now={now} />
        </div>
      )}
    </section>
  );
}
