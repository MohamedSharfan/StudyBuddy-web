import { ChevronDown, Monitor, Smartphone, Tablet } from "lucide-react";
import { describePath, formatDuration, placeName, type RecentVisit } from "@/lib/analytics";

const DEVICE_ICON = { Mobile: Smartphone, Tablet, Desktop: Monitor } as const;

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" });
}

/** Recent visits; open one to see the visitor's page-by-page journey and time on each page. */
export function VisitList({ visits }: { visits: RecentVisit[] }) {
  if (visits.length === 0) return <p className="text-sm text-muted">No visits recorded yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {visits.map((v) => {
        const I = DEVICE_ICON[(v.device ?? "Desktop") as keyof typeof DEVICE_ICON] ?? Monitor;
        const secs = (new Date(v.last_seen_at).getTime() - new Date(v.started_at).getTime()) / 1000;
        const live = v.is_open && Date.now() - new Date(v.last_seen_at).getTime() < 75_000;
        const landing = describePath(v.landing_path);
        return (
          <li key={v.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-start gap-3 py-3 text-sm [&::-webkit-details-marker]:hidden">
                <I size={16} className="flex-none text-lilac mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <b className="min-w-0 break-words">{placeName(v)}</b>
                    {live && <span className="chip !py-0 !text-[10px] chip-active">● Online</span>}
                  </span>
                  <span className="block text-[11px] text-muted">
                    {v.is_new_visitor ? "First visit" : `Visit #${v.visit_number}`} · {v.source}
                    {v.medium && ` · ${v.medium}`}
                    {v.signed_in && " · signed in"}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    Landed on {landing.label} · {[v.browser, v.os].filter(Boolean).join(" on ")}
                  </span>
                  {/* Phones: totals under the details */}
                  <span className="sm:hidden mt-1 block text-xs">
                    <b className="tabular-nums">
                      {v.page_count} {v.page_count === 1 ? "page" : "pages"} · {formatDuration(secs)}
                    </b>
                    <span className="text-muted"> · {when(v.started_at)}</span>
                  </span>
                </span>
                <span className="hidden sm:block text-right text-xs flex-none">
                  <b className="block tabular-nums whitespace-nowrap">
                    {v.page_count} {v.page_count === 1 ? "page" : "pages"} · {formatDuration(secs)}
                  </b>
                  <span className="text-muted whitespace-nowrap">{when(v.started_at)}</span>
                </span>
                <ChevronDown size={15} className="flex-none text-faint transition-transform group-open:rotate-180 mt-0.5" />
              </summary>
              <ol className="mb-3 ml-2 sm:ml-7 space-y-1.5 border-l border-line pl-3 sm:pl-4">
                {v.pages.map((p, i) => {
                  const d = describePath(p.path);
                  return (
                    <li key={`${p.at}-${i}`} className="flex items-baseline gap-3 text-xs" title={p.path}>
                      <span className="w-10 sm:w-12 flex-none text-faint tabular-nums">
                        {new Date(p.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" })}
                      </span>
                      <span className="min-w-0 flex-1 line-clamp-2 sm:truncate break-words">
                        {d.label}
                        {d.detail && (
                          <span lang="ta" className="text-muted">
                            {" "}
                            · {d.detail}
                          </span>
                        )}
                      </span>
                      <span className="flex-none text-muted tabular-nums">{formatDuration(p.secs)}</span>
                    </li>
                  );
                })}
                {v.referrer_host && <li className="text-[11px] text-faint">Came from {v.referrer_host}{v.utm_source ? ` (utm: ${v.utm_source})` : ""}</li>}
              </ol>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
