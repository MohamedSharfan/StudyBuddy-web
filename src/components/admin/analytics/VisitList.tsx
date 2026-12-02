import { ChevronRight, Monitor, Smartphone, Tablet } from "lucide-react";
import { describePath, formatDuration, placeName, type RecentVisit } from "@/lib/analytics";
import { shortDate } from "../ui";

const DEVICE_ICON = { Mobile: Smartphone, Tablet, Desktop: Monitor } as const;

/** Recent visits. Each row expands to show the pages the visitor opened and the time spent on each. */
export function VisitList({ visits }: { visits: RecentVisit[] }) {
  if (visits.length === 0) return <p className="px-5 py-10 text-center text-[0.8125rem] text-a-muted">No visits recorded yet.</p>;
  return (
    <div>
      <div className="hidden border-b border-a-border bg-a-subtle px-5 py-2 text-xs font-medium text-a-muted md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_110px_120px_16px] md:gap-4">
        <span>Visitor</span>
        <span>Landing page</span>
        <span className="text-right">Pages · time</span>
        <span className="text-right">Started</span>
        <span />
      </div>
      <ul className="divide-y divide-a-border">
        {visits.map((v) => {
          const I = DEVICE_ICON[(v.device ?? "Desktop") as keyof typeof DEVICE_ICON] ?? Monitor;
          const secs = (new Date(v.last_seen_at).getTime() - new Date(v.started_at).getTime()) / 1000;
          const live = v.is_open && Date.now() - new Date(v.last_seen_at).getTime() < 75_000;
          const landing = describePath(v.landing_path);
          return (
            <li key={v.id}>
              <details className="group">
                <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-3 hover:bg-a-subtle sm:px-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_110px_120px_16px] md:items-center [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-a-subtle text-a-muted" title={v.device ?? undefined}>
                      <I size={15} />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[0.8125rem] font-medium text-a-fg">{placeName(v)}</span>
                        {live && <span className="a-badge a-badge-success !h-[18px] !px-1.5 !text-[0.6875rem]">Online</span>}
                      </span>
                      <span className="block truncate text-xs text-a-muted">
                        {v.is_new_visitor ? "First visit" : `Visit ${v.visit_number}`} · {v.source}
                        {v.medium && ` · ${v.medium} medium`}
                      </span>
                    </span>
                  </span>
                  <span className="text-right text-xs md:hidden">
                    <span className="block font-medium tabular-nums text-a-fg">{formatDuration(secs)}</span>
                    <span className="text-a-faint">{shortDate(v.started_at, true)}</span>
                  </span>
                  <span className="col-span-2 min-w-0 text-xs text-a-muted md:col-span-1 md:text-[0.8125rem]">
                    <span className="md:hidden">Landed on </span>
                    <span className="text-a-fg md:text-a-fg">{landing.label}</span>
                    <span className="md:hidden">
                      {" "}
                      · {v.page_count} {v.page_count === 1 ? "page" : "pages"}
                    </span>
                    <span className="hidden truncate text-xs text-a-faint md:block">{[v.browser, v.os].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="hidden text-right text-[0.8125rem] tabular-nums md:block">
                    {v.page_count} · {formatDuration(secs)}
                  </span>
                  <span className="hidden text-right text-[0.8125rem] text-a-muted md:block">{shortDate(v.started_at, true)}</span>
                  <ChevronRight size={15} className="hidden text-a-faint transition-transform group-open:rotate-90 md:block" />
                </summary>
                <div className="border-t border-a-border bg-a-subtle px-4 py-3 sm:px-5">
                  <p className="mb-2 text-xs font-medium text-a-muted">Pages in this visit</p>
                  <ol className="space-y-1.5">
                    {v.pages.map((p, i) => {
                      const d = describePath(p.path);
                      return (
                        <li key={`${p.at}-${i}`} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-baseline gap-3 text-[0.8125rem]" title={p.path}>
                          <span className="tabular-nums text-xs text-a-faint">
                            {new Date(p.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Colombo" })}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-a-fg">{d.label}</span>
                            {d.detail && (
                              <span lang="ta" className="block truncate text-xs text-a-muted">
                                {d.detail}
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums text-xs text-a-muted">{formatDuration(p.secs)}</span>
                        </li>
                      );
                    })}
                  </ol>
                  {(v.referrer_host || v.utm_source) && (
                    <p className="mt-2 text-xs text-a-faint">
                      Came from {v.referrer_host ?? "a tagged link"}
                      {v.utm_source ? ` (utm_source: ${v.utm_source})` : ""}
                    </p>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
