"use client";

import { useEffect, useState } from "react";
import { Globe, MapPin, Monitor, Radio, Smartphone, Tablet } from "lucide-react";
import { getLiveVisitors } from "@/app/admin/analytics/actions";
import type { LiveView } from "@/lib/analytics";
import { TRACK } from "@/lib/track-config";

function duration(secs: number) {
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function place(s: { city: string | null; country: string | null }) {
  let country = s.country ?? "";
  try {
    if (s.country) country = new Intl.DisplayNames(["en"], { type: "region" }).of(s.country) ?? s.country;
  } catch {
    // keep the code
  }
  const flag = s.country ? s.country.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0))) : "";
  return [flag, [s.city, country].filter(Boolean).join(", ") || "Unknown place"].filter(Boolean).join(" ");
}

const DEVICE_ICON = { Mobile: Smartphone, Tablet, Desktop: Monitor } as const;

/** "Who is on the site right now" — refreshes every 10 seconds; time-on-site counts up every second. */
export function LivePanel({ initial }: { initial: LiveView }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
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
  const updated = now === null ? 0 : Math.max(0, Math.round((now - new Date(data.at).getTime()) / 1000));

  return (
    <section className="glass p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-extrabold flex items-center gap-2">
          <Radio size={17} className="text-gold" /> Real time
        </p>
        <p className="text-[11px] text-faint">
          {error ? (
            <span className="text-lilac">Couldn&apos;t refresh: {error}</span>
          ) : (
            `${now === null ? "Updated just now" : `Updated ${updated}s ago`} · refreshes every ${TRACK.liveRefreshMs / 1000}s`
          )}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="space-y-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-muted">
              <span className="relative flex h-2.5 w-2.5">
                {data.online > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />}
                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${data.online > 0 ? "bg-gold" : "bg-faint"}`} />
              </span>
              Online now
            </p>
            <p className="display text-5xl sm:text-6xl font-bold tabular-nums mt-1">{data.online}</p>
            <p className="text-xs text-muted">visitors with the site open right now</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { v: data.last_30_min, l: "visitors, 30 min" },
              { v: data.views_30_min, l: "page views, 30 min" },
              { v: data.today, l: "visitors today" },
            ].map((x) => (
              <div key={x.l} className="rounded-xl bg-card-2 px-2 py-2.5">
                <p className="font-extrabold text-lg tabular-nums">{x.v}</p>
                <p className="text-[10px] leading-tight text-muted">{x.l}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-[11px] text-muted mb-1.5">Page views per minute · last 30 min</p>
            <div className="flex items-end gap-[2px] h-14">
              {data.per_minute.map((m) => {
                const t = new Date(m.minute).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" });
                return (
                  <div key={m.minute} className="group relative flex-1 h-full flex items-end" title={`${t}: ${m.views} views`}>
                    <div
                      className="w-full rounded-t-[3px] bg-gradient-to-t from-electric to-neon"
                      style={{ height: m.views ? `${Math.max(6, (m.views / maxMinute) * 100)}%` : "2px", opacity: m.views ? 0.95 : 0.25 }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] text-faint mt-1">
              <span>30 min ago</span>
              <span>now</span>
            </div>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1fr_1.5fr] min-w-0">
          <div className="min-w-0">
            <p className="text-sm font-bold mb-2">Pages being viewed now</p>
            {data.pages.length === 0 ? (
              <p className="text-sm text-muted">Nobody is on the site right now.</p>
            ) : (
              <ul className="space-y-1.5">
                {data.pages.slice(0, 10).map((p) => (
                  <li key={p.path} className="flex items-center gap-2 rounded-lg bg-card-2 px-3 py-2 text-sm" title={p.path}>
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-semibold">{p.label}</span>
                      {p.detail && (
                        <span lang="ta" className="block truncate text-[11px] text-muted">
                          {p.detail}
                        </span>
                      )}
                    </span>
                    <b className="tabular-nums">{p.visitors}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm font-bold mb-2">Live visitors</p>
            {data.sessions.length === 0 ? (
              <p className="text-sm text-muted">When someone opens the site, they appear here within a few seconds.</p>
            ) : (
              <ul className="space-y-1.5 max-h-[420px] lg:max-h-[360px] overflow-y-auto pr-1">
                {data.sessions.map((s) => {
                  const I = DEVICE_ICON[(s.device ?? "Desktop") as keyof typeof DEVICE_ICON] ?? Globe;
                  return (
                    <li key={s.id} className="rounded-lg bg-card-2 px-3 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <I size={14} className="text-lilac flex-none" />
                        <span className="font-bold truncate min-w-0">{place(s)}</span>
                        <span className="hidden min-[420px]:inline">
                          <span className={`chip !py-0 !text-[10px] ${s.is_new_visitor ? "" : "chip-active"}`}>{s.is_new_visitor ? "New" : "Returning"}</span>
                        </span>
                        <span className="ml-auto whitespace-nowrap tabular-nums font-bold text-gold" title="Time on site">
                          {now === null ? "–" : duration((now - new Date(s.started_at).getTime()) / 1000)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 break-words" title={s.current_path}>
                        <MapPin size={11} className="inline text-faint" /> {s.page.label}
                        {s.page.detail && <span lang="ta" className="text-muted"> · {s.page.detail}</span>}
                      </p>
                      <p className="mt-0.5 text-muted break-words">
                        <span className="min-[420px]:hidden">{s.is_new_visitor ? "New" : "Returning"} · </span>
                        {s.page_count} {s.page_count === 1 ? "page" : "pages"} · from {s.source} · {[s.browser, s.os].filter(Boolean).join(" on ")}
                        {s.medium && ` · ${s.medium} medium`}
                        {s.signed_in && " · signed in"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
