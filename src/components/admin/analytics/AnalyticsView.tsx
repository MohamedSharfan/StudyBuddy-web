import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Compass,
  DoorOpen,
  Eye,
  Footprints,
  Globe,
  Hourglass,
  Languages,
  Layers,
  Link2,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  Monitor,
  MousePointerClick,
  Repeat,
  Smartphone,
  UserCheck,
  Users,
} from "lucide-react";
import { BarChart, Breakdown, Stat, type Bar } from "./Charts";
import { LivePanel } from "./LivePanel";
import { VisitList } from "./VisitList";
import { countryName, describePath, formatDuration, type AnalyticsSummary, type LiveView, type NameCount, type RecentVisit } from "@/lib/analytics";

export const RANGES = [
  { id: "today", label: "Today", days: 1 },
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
  { id: "365d", label: "12 months", days: 365 },
];

export const METRICS = [
  { id: "visitors", label: "Visitors" },
  { id: "sessions", label: "Visits" },
  { id: "views", label: "Page views" },
] as const;
export type Metric = (typeof METRICS)[number]["id"];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const rows = (list: NameCount[], name: (n: string) => string = (n) => n) => list.map((r) => ({ name: name(r.name ?? "Unknown"), count: Number(r.count) }));

const pageRows = (list: NameCount[]) =>
  list.map((r) => {
    const d = describePath(r.name ?? "/");
    return { name: d.label, detail: d.detail, count: Number(r.count), title: r.name ?? "/" };
  });

export type Range = (typeof RANGES)[number];

export function analyticsHref(range: Range, metric: Metric, over: { range?: string; metric?: string }) {
  const s = new URLSearchParams({ range: range.id, metric, ...over });
  if (s.get("range") === "7d") s.delete("range");
  if (s.get("metric") === "visitors") s.delete("metric");
  const str = s.toString();
  return `/admin/analytics${str ? `?${str}` : ""}`;
}

/** The Analytics page body (data is fetched by app/admin/analytics/page.tsx). */
export function AnalyticsView({ s, live, visits, range, metric }: { s: AnalyticsSummary; live: LiveView; visits: RecentVisit[]; range: Range; metric: Metric }) {
  const href = (over: { range?: string; metric?: string }) => analyticsHref(range, metric, over);

  const bars: Bar[] = s.series.map((d) => {
    const label = range.days === 1 ? d.label : new Date(`${d.label}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return {
      key: d.label,
      label,
      value: d[metric],
      tip: [`${d.visitors} visitors`, `${d.sessions} visits`, `${d.views} page views`],
    };
  });
  const labelEvery = range.days === 1 ? 3 : range.days <= 7 ? 1 : range.days <= 30 ? 5 : range.days <= 90 ? 14 : 60;

  const busiestHour = s.hours.reduce((a, b) => (b.sessions > a.sessions ? b : a), s.hours[0]);
  const hourBars: Bar[] = s.hours.map((h) => ({
    key: String(h.hour),
    label: `${String(h.hour).padStart(2, "0")}`,
    value: h.sessions,
    tip: [`${String(h.hour).padStart(2, "0")}:00–${String(h.hour).padStart(2, "0")}:59`, `${h.sessions} visits`],
  }));
  const busiestDay = s.weekdays.reduce((a, b) => (b.sessions > a.sessions ? b : a), s.weekdays[0]);
  const dayBars: Bar[] = s.weekdays.map((d) => ({ key: String(d.dow), label: WEEKDAYS[d.dow - 1], value: d.sessions, tip: [`${d.sessions} visits`] }));

  const returningShare = s.visitors ? Math.round((s.returning_visitors / s.visitors) * 100) : 0;
  const deviceIcon = s.devices[0]?.name === "Desktop" ? Monitor : Smartphone;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <AnalyticsHeader />
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <Link key={r.id} href={href({ range: r.id })} className={`chip ${r.id === range.id ? "chip-active" : ""}`}>
              {r.label}
            </Link>
          ))}
        </div>
      </div>

      <LivePanel initial={live} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={Users} label="Visitors" value={s.visitors} sub="different people (devices)" change={{ now: s.visitors, before: s.prev.visitors }} />
        <Stat icon={Repeat} label="Visits" value={s.sessions} sub="times the site was used" change={{ now: s.sessions, before: s.prev.sessions }} tone="text-gold" />
        <Stat icon={Eye} label="Page views" value={s.page_views} sub={`${s.pages_per_session} pages per visit`} change={{ now: s.page_views, before: s.prev.page_views }} />
        <Stat icon={Clock} label="Avg. visit length" value={formatDuration(s.avg_session_secs)} sub={`${formatDuration(s.total_secs)} spent in total`} tone="text-gold" />
        <Stat icon={UserCheck} label="Returning visitors" value={`${returningShare}%`} sub={`${s.returning_visitors} came back · ${s.new_visitors} new`} />
        <Stat icon={DoorOpen} label="Bounce rate" value={`${s.bounce_rate}%`} sub="left after one page" tone="text-gold" />
        <Stat icon={deviceIcon} label="Top device" value={s.devices[0]?.name ?? "—"} sub={s.devices[0] && s.visitors ? `${Math.round((Number(s.devices[0].count) / s.visitors) * 100)}% of visitors` : "no data yet"} />
        <Stat icon={LogIn} label="Signed in" value={s.signed_in_visitors} sub="visitors with an account" tone="text-gold" />
      </div>

      <div className="glass p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <p className="font-extrabold flex items-center gap-2">
            <CalendarDays size={16} className="text-lilac" /> {METRICS.find((m) => m.id === metric)!.label} {range.days === 1 ? "per hour today" : `per day · last ${range.label}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {METRICS.map((m) => (
              <Link key={m.id} href={href({ metric: m.id })} className={`chip ${m.id === metric ? "chip-active" : ""}`} scroll={false}>
                {m.label}
              </Link>
            ))}
          </div>
        </div>
        <BarChart bars={bars} labelEvery={labelEvery} />
        <p className="text-[11px] text-faint mt-3">Tap or hover a bar for visitors, visits and page views. Times are Sri Lanka time.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="glass p-4 sm:p-6">
          <p className="font-extrabold flex flex-wrap items-center gap-x-2 mb-6">
            <Clock size={16} className="text-lilac" /> Busiest hours
            {busiestHour?.sessions > 0 && <span className="text-xs font-semibold text-muted">· peak {String(busiestHour.hour).padStart(2, "0")}:00</span>}
          </p>
          <BarChart bars={hourBars} height={130} labelEvery={3} highlight={busiestHour?.sessions ? String(busiestHour.hour) : undefined} />
        </div>
        <div className="glass p-4 sm:p-6">
          <p className="font-extrabold flex flex-wrap items-center gap-x-2 mb-6">
            <CalendarDays size={16} className="text-lilac" /> Busiest days
            {busiestDay?.sessions > 0 && <span className="text-xs font-semibold text-muted">· peak {WEEKDAYS[busiestDay.dow - 1]}</span>}
          </p>
          <BarChart bars={dayBars} height={130} highlight={busiestDay?.sessions ? String(busiestDay.dow) : undefined} />
        </div>
      </div>

      <div className="glass p-4 sm:p-6">
        <p className="font-extrabold flex items-center gap-2">
          <Layers size={16} className="text-lilac" /> Most viewed pages
        </p>
        {s.top_pages.length === 0 ? (
          <p className="text-sm text-muted mt-3">No page views yet.</p>
        ) : (
          <>
          {/* Phones: compact list */}
          <ul className="sm:hidden mt-3 divide-y divide-line">
            {s.top_pages.map((p) => {
              const d = describePath(p.path);
              return (
                <li key={p.path} className="py-2.5" title={p.path}>
                  <div className="flex items-start gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-sm break-words">{d.label}</span>
                      {d.detail && (
                        <span lang="ta" className="block text-xs text-muted truncate">
                          {d.detail}
                        </span>
                      )}
                    </span>
                    <b className="tabular-nums text-sm">{p.views}</b>
                  </div>
                  <p className="text-[11px] text-muted mt-0.5">
                    {p.visitors} visitors · avg. {formatDuration(Number(p.avg_secs))}
                  </p>
                </li>
              );
            })}
          </ul>
          <div className="hidden sm:block overflow-x-auto mt-3">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-line">
                  <th className="py-2 pr-3 font-bold">Page</th>
                  <th className="py-2 px-3 font-bold text-right">Views</th>
                  <th className="py-2 px-3 font-bold text-right">Visitors</th>
                  <th className="py-2 pl-3 font-bold text-right">Avg. time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.top_pages.map((p) => {
                  const d = describePath(p.path);
                  return (
                    <tr key={p.path}>
                      <td className="py-2 pr-3" title={p.path}>
                        <span className="block font-semibold truncate max-w-[420px]">{d.label}</span>
                        {d.detail && (
                          <span lang="ta" className="block text-xs text-muted truncate max-w-[420px]">
                            {d.detail}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums">{p.views}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{p.visitors}</td>
                      <td className="py-2 pl-3 text-right text-muted tabular-nums">{formatDuration(Number(p.avg_secs))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Breakdown title="Where visitors come from" icon={Compass} rows={rows(s.sources)} unit="visits" />
        <Breakdown title="Referring websites" icon={Link2} rows={rows(s.referrers)} unit="visits" empty="No outside websites yet. WhatsApp and app links usually show as Direct." />
        <Breakdown title="Campaign links (utm)" icon={Megaphone} rows={rows(s.campaigns)} unit="visits" empty="Add ?utm_source=whatsapp to links you share to see them here." />
        <Breakdown title="Countries" icon={Globe} rows={rows(s.countries, countryName)} />
        <Breakdown title="Cities" icon={MapPin} rows={rows(s.cities, (n) => n.replace(/, ([A-Z]{2})$/, (_, c: string) => `, ${countryName(c).split(" ").slice(1).join(" ")}`))} empty="City shows once the site runs on Vercel." />
        <Breakdown title="Medium" icon={Languages} rows={rows(s.mediums)} />
        <Breakdown title="Devices" icon={Smartphone} rows={rows(s.devices)} />
        <Breakdown title="Browsers" icon={Globe} rows={rows(s.browsers)} />
        <Breakdown title="Operating systems" icon={Monitor} rows={rows(s.os)} />
        <Breakdown title="How long visits last" icon={Hourglass} rows={rows(s.visit_lengths)} unit="visits" limit={10} />
        <Breakdown title="How often visitors come back" icon={Repeat} rows={rows(s.loyalty)} unit={`visitors · ${range.label.toLowerCase()}`} limit={10} />
        <Breakdown title="Entry pages" icon={MousePointerClick} rows={pageRows(s.landing_pages)} unit="visits" />
        <Breakdown title="Exit pages" icon={LogOut} rows={pageRows(s.exit_pages)} unit="visits" />
      </div>

      <div className="glass p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-extrabold flex items-center gap-2">
            <Footprints size={16} className="text-lilac" /> Latest visits
          </p>
          <Link href="/admin/analytics/visits" className="text-sm font-bold text-gold flex items-center gap-1">
            All visits <ArrowRight size={14} />
          </Link>
        </div>
        <p className="text-xs text-muted mt-1">Open a visit to see every page the visitor opened and how long they stayed on it.</p>
        <div className="mt-2">
          <VisitList visits={visits} />
        </div>
      </div>

      <p className="text-[11px] text-faint">
        A visitor is one phone or computer. A visit ends after 30 minutes without activity. Your own visits while signed in as an admin are not counted.
        No IP addresses are stored.
      </p>
    </div>
  );
}

export function AnalyticsHeader() {
  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="display text-3xl sm:text-4xl font-bold mt-1">Analytics</h1>
    </div>
  );
}
