import { AnalyticsHeader as Header, AnalyticsView, METRICS, RANGES, type Metric } from "@/components/admin/analytics/AnalyticsView";
import { toLiveView, type AnalyticsSummary, type LiveData, type RecentVisit } from "@/lib/analytics";
import { getDb } from "@/lib/session";

export const metadata = { title: "Analytics" };

export default async function AdminAnalytics({ searchParams }: { searchParams: Promise<{ range?: string; metric?: string }> }) {
  const { range: rangeParam = "7d", metric: metricParam = "visitors" } = await searchParams;
  const range = RANGES.find((r) => r.id === rangeParam) ?? RANGES[1];
  const metric: Metric = METRICS.some((m) => m.id === metricParam) ? (metricParam as Metric) : "visitors";

  const supabase = await getDb();
  const [summaryRes, liveRes, visitsRes] = await Promise.all([
    supabase.rpc("admin_analytics", { p_days: range.days }),
    supabase.rpc("admin_live_visitors"),
    supabase.rpc("admin_recent_visits", { p_limit: 15, p_offset: 0 }),
  ]);

  const error = summaryRes.error ?? liveRes.error ?? visitsRes.error;
  if (error) {
    const missing = /function|does not exist|schema cache/i.test(error.message);
    return (
      <div className="space-y-5">
        <Header />
        <div className="glass p-6 space-y-2">
          <p className="font-bold text-lilac">Analytics isn&apos;t set up in the database yet.</p>
          {missing ? (
            <p className="text-sm text-muted">
              Run <code className="text-gold">supabase/migrations/20261201000005_visitor_analytics.sql</code> in the Supabase SQL editor, then reload this page.
            </p>
          ) : (
            <p className="text-sm text-muted">{error.message}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <AnalyticsView
      s={summaryRes.data as AnalyticsSummary}
      live={toLiveView(liveRes.data as LiveData)}
      visits={(visitsRes.data ?? []) as RecentVisit[]}
      range={range}
      metric={metric}
    />
  );
}
