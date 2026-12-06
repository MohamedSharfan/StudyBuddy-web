import { CircleAlert } from "lucide-react";
import { AnalyticsHeader, AnalyticsView, RANGES } from "@/components/admin/analytics/AnalyticsView";
import { Card, EmptyState } from "@/components/admin/ui";
import { toLiveView, type AnalyticsSummary, type LiveData, type RecentVisit } from "@/lib/analytics";
import { withLiveStudents } from "@/lib/live-students";
import { getDb } from "@/lib/session";

export const metadata = { title: "Analytics" };

export default async function AdminAnalytics({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range: rangeParam = "7d" } = await searchParams;
  const range = RANGES.find((r) => r.id === rangeParam) ?? RANGES[1];

  const supabase = await getDb();
  const [summaryRes, liveRes, visitsRes] = await Promise.all([
    supabase.rpc("admin_analytics", { p_days: range.days }),
    supabase.rpc("admin_live_visitors"),
    supabase.rpc("admin_recent_visits", { p_limit: 10, p_offset: 0 }),
  ]);

  const error = summaryRes.error ?? liveRes.error ?? visitsRes.error;
  if (error) {
    const missing = /function|does not exist|schema cache/i.test(error.message);
    return (
      <>
        <AnalyticsHeader />
        <Card>
          <EmptyState icon={CircleAlert} title={missing ? "Analytics isn't set up in the database yet" : "Couldn't load analytics"}>
            {missing ? (
              <>
                Run <code className="text-a-fg">supabase/migrations/20261201000005_visitor_analytics.sql</code> in the Supabase SQL editor, then reload this page.
              </>
            ) : (
              error.message
            )}
          </EmptyState>
        </Card>
      </>
    );
  }

  return (
    <AnalyticsView
      s={summaryRes.data as AnalyticsSummary}
      live={toLiveView((await withLiveStudents(supabase, liveRes.data as LiveData))!)}
      visits={(visitsRes.data ?? []) as RecentVisit[]}
      range={range}
    />
  );
}
