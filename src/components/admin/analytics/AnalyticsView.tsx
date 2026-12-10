import Link from "@/components/ui/Link";
import { ArrowRight, CalendarClock, Compass, FileText, Smartphone, TrendingUp, UserCheck } from "lucide-react";
import { countryName, describePath, formatDuration, type AnalyticsSummary, type LiveView, type NameCount, type RecentVisit } from "@/lib/analytics";
import { TabbedPanel } from "../ClientUi";
import { BarList, Card, Delta, fmt, PageHeader, SegmentedLinks, StatCard, type BarRow } from "../ui";
import { ColumnChart, type Column } from "./Charts";
import { LivePanel } from "./LivePanel";
import { TrendChart, type TrendPoint } from "./TrendChart";
import { VisitList } from "./VisitList";

export const RANGES = [
  { id: "today", label: "Today", short: "Today", long: "Today", days: 1, vs: "vs yesterday" },
  { id: "7d", label: "7 days", short: "7D", long: "Last 7 days", days: 7, vs: "vs previous 7 days" },
  { id: "30d", label: "30 days", short: "30D", long: "Last 30 days", days: 30, vs: "vs previous 30 days" },
  { id: "90d", label: "90 days", short: "90D", long: "Last 90 days", days: 90, vs: "vs previous 90 days" },
  { id: "365d", label: "12 months", short: "12M", long: "Last 12 months", days: 365, vs: "vs previous 12 months" },
] as const;
export type Range = (typeof RANGES)[number];

/** Plain-language definitions, shown next to each number. */
const HELP = {
  visitors: "Different devices that opened the website. One person on a phone and a laptop counts as two visitors.",
  visits: "Each time someone uses the website. A visit ends after 30 minutes without activity.",
  views: "Every page opened, including the same page opened again.",
  duration: "Average time between the first and the last activity in a visit.",
  bounce: "Share of visits that ended after a single page. Lower usually means people found something worth exploring.",
};

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SOURCE_HELP: Record<string, string> = {
  Direct: "Typed the address, used a bookmark, or tapped a link in WhatsApp or another app",
};

const rows = (list: NameCount[], label: (n: string) => string = (n) => n): BarRow[] =>
  list.map((r) => ({ key: r.name ?? "unknown", label: label(r.name ?? "Unknown"), value: Number(r.count), title: SOURCE_HELP[r.name ?? ""] }));

const pageRows = (list: NameCount[]): BarRow[] =>
  list.map((r) => {
    const d = describePath(r.name ?? "/");
    return { key: r.name ?? "/", label: d.label, sub: d.detail ? <span lang="ta">{d.detail}</span> : undefined, value: Number(r.count), title: r.name ?? "/" };
  });

function hourRange(h: number) {
  const f = (x: number) => (x % 12 === 0 ? 12 : x % 12) + (x < 12 || x === 24 ? " am" : " pm");
  return `${f(h)}–${f(h + 1)}`;
}

function colomboHour() {
  return Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Colombo" }).format(new Date())) % 24;
}

/** Short, factual takeaways so a new admin knows what the numbers mean. */
function highlights(s: AnalyticsSummary, range: Range) {
  const out: { icon: typeof TrendingUp; text: React.ReactNode }[] = [];
  const period = range.days === 1 ? "yesterday" : `the previous ${range.long.replace("Last ", "").toLowerCase()}`;

  if (s.visitors === 0) out.push({ icon: TrendingUp, text: "No visitors were recorded in this period yet." });
  else if (s.prev.visitors > 0) {
    const pct = Math.round(((s.visitors - s.prev.visitors) / s.prev.visitors) * 100);
    out.push({
      icon: TrendingUp,
      text:
        pct === 0 ? (
          <>Visitor numbers are the same as {period}.</>
        ) : (
          <>
            Visitors are <b>{pct > 0 ? "up" : "down"} {Math.abs(pct)}%</b> compared with {period} ({fmt(s.prev.visitors)} → {fmt(s.visitors)}).
          </>
        ),
    });
  } else out.push({ icon: TrendingUp, text: <>There is no earlier data to compare with yet. This period had <b>{fmt(s.visitors)}</b> visitors.</> });

  const totalVisits = s.sources.reduce((n, r) => n + Number(r.count), 0);
  const top = s.sources[0];
  if (top && totalVisits) {
    const pct = Math.round((Number(top.count) / totalVisits) * 100);
    out.push({
      icon: Compass,
      text:
        top.name === "Direct" ? (
          <>
            <b>{pct}%</b> of visits come directly: a typed address, a bookmark, or a link shared in WhatsApp or another app.
          </>
        ) : (
          <>
            <b>{top.name}</b> brings the most visits ({pct}%).
          </>
        ),
    });
  }

  const peakHour = s.hours.reduce((a, b) => (b.sessions > a.sessions ? b : a), s.hours[0]);
  const peakDay = s.weekdays.reduce((a, b) => (b.sessions > a.sessions ? b : a), s.weekdays[0]);
  if (peakHour?.sessions > 0)
    out.push({
      icon: CalendarClock,
      text: (
        <>
          The busiest time is <b>{hourRange(peakHour.hour)}</b>
          {range.days >= 7 && peakDay?.sessions > 0 && (
            <>
              , and <b>{WEEKDAYS[peakDay.dow - 1]}</b> is the busiest day
            </>
          )}
          .
        </>
      ),
    });

  const study = s.top_pages.find((p) => p.path.startsWith("/learn/"));
  if (study) {
    const d = describePath(study.path);
    out.push({
      icon: FileText,
      text: (
        <>
          The most viewed study page is <b>{d.label}</b> with {fmt(study.views)} views.
        </>
      ),
    });
  }

  const mobile = s.devices.find((d) => d.name === "Mobile");
  if (mobile && s.visitors) out.push({ icon: Smartphone, text: <><b>{Math.round((Number(mobile.count) / s.visitors) * 100)}%</b> of visitors use a phone.</> });

  if (s.visitors && s.returning_visitors)
    out.push({ icon: UserCheck, text: <><b>{Math.round((s.returning_visitors / s.visitors) * 100)}%</b> of visitors had been on the site before.</> });

  return out.slice(0, 5);
}

export function AnalyticsHeader({ range }: { range?: Range }) {
  return (
    <PageHeader
      title="Analytics"
      description="Who visits studybuddy.com.lk, where they come from and what they read. Times are in Sri Lanka time."
      actions={
        range && (
          <SegmentedLinks
            label="Date range"
            current={range.id}
            items={RANGES.map((r) => ({ id: r.id, label: r.label, short: r.short, href: r.id === "7d" ? "/admin/analytics" : `/admin/analytics?range=${r.id}` }))}
          />
        )
      }
    />
  );
}

/** The Analytics page body (data is fetched by app/admin/analytics/page.tsx). */
export function AnalyticsView({ s, live, visits, range }: { s: AnalyticsSummary; live: LiveView; visits: RecentVisit[]; range: Range }) {
  const series = range.days === 1 ? s.series.slice(0, colomboHour() + 1) : s.series;
  const points: TrendPoint[] = series.map((d) => {
    if (range.days === 1) return { key: d.label, label: d.label, long: `Today, ${d.label}`, visitors: d.visitors, sessions: d.sessions, views: d.views };
    const date = new Date(`${d.label}T00:00:00Z`);
    return {
      key: d.label,
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      long: date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
      visitors: d.visitors,
      sessions: d.sessions,
      views: d.views,
    };
  });

  const hourCols: Column[] = s.hours.map((h) => ({
    key: String(h.hour),
    label: String(h.hour).padStart(2, "0"),
    value: h.sessions,
    tip: `${String(h.hour).padStart(2, "0")}:00–${String(h.hour).padStart(2, "0")}:59`,
  }));
  const dayCols: Column[] = s.weekdays.map((d) => ({ key: String(d.dow), label: WEEKDAYS[d.dow - 1].slice(0, 3), value: d.sessions, tip: WEEKDAYS[d.dow - 1] }));
  const notes = highlights(s, range);
  const cityRows = rows(s.cities, (n) => n.replace(/, ([A-Z]{2})$/, (_, c: string) => `, ${countryName(c)}`));

  return (
    <div className="space-y-4 sm:space-y-5">
      <AnalyticsHeader range={range} />

      <LivePanel initial={live} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Visitors" info={HELP.visitors} value={fmt(s.visitors)} footer={<Delta now={s.visitors} before={s.prev.visitors} suffix={range.vs} />} />
        <StatCard label="Visits" info={HELP.visits} value={fmt(s.sessions)} footer={<Delta now={s.sessions} before={s.prev.sessions} suffix={range.vs} />} />
        <StatCard label="Page views" info={HELP.views} value={fmt(s.page_views)} footer={<Delta now={s.page_views} before={s.prev.page_views} suffix={range.vs} />} />
        <StatCard label="Avg. visit duration" info={HELP.duration} value={formatDuration(s.avg_session_secs)} footer={<span className="text-xs text-a-faint">{s.pages_per_session} pages per visit</span>} />
        <StatCard
          label="Bounce rate"
          info={HELP.bounce}
          value={`${s.bounce_rate}%`}
          footer={<span className="text-xs text-a-faint">{s.sessions ? "of visits viewed one page" : "No visits yet"}</span>}
        />
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
        <Card title="Traffic over time" description={range.days === 1 ? "Per hour, today so far" : `Per day, ${range.long.toLowerCase()}`} className="xl:col-span-2">
          <TrendChart points={points} />
        </Card>
        <Card title="Highlights" description="What stands out in this period">
          {notes.length === 0 ? (
            <p className="text-[0.8125rem] text-a-muted">Not enough data yet.</p>
          ) : (
            <ul className="space-y-3.5">
              {notes.map((n, i) => (
                <li key={i} className="flex gap-3 text-[0.8125rem] leading-relaxed text-a-muted [&_b]:font-medium [&_b]:text-a-fg">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-a-subtle text-a-muted">
                    <n.icon size={13} />
                  </span>
                  <span>{n.text}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
        <Card title="Top pages" description="The pages people opened most" className="xl:col-span-2" bodyClassName="pb-1">
          {s.top_pages.length === 0 ? (
            <p className="px-5 py-8 text-center text-[0.8125rem] text-a-muted">No page views in this period.</p>
          ) : (
            <>
              <div className="mt-3 hidden overflow-x-auto sm:block">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th className="num">Visitors</th>
                      <th className="num">Views</th>
                      <th className="num">Avg. time on page</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.top_pages.slice(0, 10).map((p) => {
                      const d = describePath(p.path);
                      return (
                        <tr key={p.path}>
                          <td className="max-w-0 w-full" title={p.path}>
                            <span className="block truncate text-a-fg">{d.label}</span>
                            {d.detail && (
                              <span lang="ta" className="block truncate text-xs text-a-muted">
                                {d.detail}
                              </span>
                            )}
                          </td>
                          <td className="num">{fmt(p.visitors)}</td>
                          <td className="num font-medium">{fmt(p.views)}</td>
                          <td className="num text-a-muted">{formatDuration(Number(p.avg_secs))}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="mt-2 divide-y divide-a-border px-4 sm:hidden">
                {s.top_pages.slice(0, 10).map((p) => {
                  const d = describePath(p.path);
                  return (
                    <li key={p.path} className="flex items-start gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.8125rem] text-a-fg">{d.label}</span>
                        <span className="block text-xs text-a-muted">
                          {fmt(p.visitors)} visitors · {formatDuration(Number(p.avg_secs))} avg.
                        </span>
                      </span>
                      <span className="text-sm font-medium tabular-nums">{fmt(p.views)}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Card>

        <Card title="Traffic sources" description="How visitors found the site" bodyClassName="">
          <TabbedPanel
            tabs={[
              { id: "channels", label: "Channels", content: <BarList rows={rows(s.sources)} valueLabel="Visits" /> },
              {
                id: "sites",
                label: "Websites",
                content: <BarList rows={rows(s.referrers)} valueLabel="Visits" empty="No other websites linked to the site in this period." />,
              },
              {
                id: "campaigns",
                label: "Campaigns",
                content: (
                  <BarList rows={rows(s.campaigns)} valueLabel="Visits" empty="Add ?utm_source=whatsapp&utm_campaign=name to links you share to track them here." />
                ),
              },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
        <Card title="When people visit" description="Visits by hour of day and day of week" className="xl:col-span-2">
          <div className="grid gap-6 md:grid-cols-[1.7fr_1fr]">
            <div className="min-w-0">
              <p className="mb-3 text-xs font-medium text-a-muted">Hour of day</p>
              <ColumnChart columns={hourCols} labelEvery={6} unit="visits" />
            </div>
            <div className="min-w-0">
              <p className="mb-3 text-xs font-medium text-a-muted">Day of week</p>
              <ColumnChart columns={dayCols} unit="visits" />
            </div>
          </div>
        </Card>

        <Card title="Locations" description="Based on the visitor's network" bodyClassName="">
          <TabbedPanel
            tabs={[
              { id: "countries", label: "Countries", content: <BarList rows={rows(s.countries, countryName)} valueLabel="Visitors" /> },
              { id: "cities", label: "Cities", content: <BarList rows={cityRows} valueLabel="Visitors" empty="City data appears once the site runs on Vercel." /> },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card title="Devices" bodyClassName="">
          <TabbedPanel
            tabs={[
              { id: "type", label: "Device", content: <BarList rows={rows(s.devices)} valueLabel="Visitors" /> },
              { id: "browser", label: "Browser", content: <BarList rows={rows(s.browsers)} valueLabel="Visitors" /> },
              { id: "os", label: "Operating system", content: <BarList rows={rows(s.os)} valueLabel="Visitors" /> },
            ]}
          />
        </Card>
        <Card title="Engagement" bodyClassName="">
          <TabbedPanel
            tabs={[
              { id: "length", label: "Visit length", content: <BarList rows={rows(s.visit_lengths)} valueLabel="Visits" limit={10} /> },
              { id: "loyalty", label: "Return visits", content: <BarList rows={rows(s.loyalty)} valueLabel="Visitors" limit={10} /> },
              { id: "medium", label: "Medium", content: <BarList rows={rows(s.mediums)} valueLabel="Visitors" /> },
            ]}
          />
        </Card>
        <Card title="Entry and exit pages" bodyClassName="" className="md:col-span-2 xl:col-span-1">
          <TabbedPanel
            tabs={[
              { id: "entry", label: "Entry pages", content: <BarList rows={pageRows(s.landing_pages)} valueLabel="Visits" /> },
              { id: "exit", label: "Exit pages", content: <BarList rows={pageRows(s.exit_pages)} valueLabel="Visits" /> },
            ]}
          />
        </Card>
      </div>

      <Card
        title="Recent visits"
        description="Open a visit to see each page the visitor opened and how long they stayed."
        action={
          <Link href="/admin/analytics/visits" className="a-btn a-btn-secondary a-btn-sm">
            View all <ArrowRight size={14} />
          </Link>
        }
        bodyClassName="mt-4 border-t border-a-border"
      >
        <VisitList visits={visits} />
      </Card>

      <p className="text-xs text-a-faint">
        Admin visits are not counted. No IP addresses or cookies are stored; a visitor is identified by an anonymous ID on their device.
      </p>
    </div>
  );
}
