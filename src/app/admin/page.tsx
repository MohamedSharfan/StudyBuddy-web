import Link from "@/components/ui/Link";
import { ArrowRight, CircleAlert, CircleCheck } from "lucide-react";
import { ColumnChart } from "@/components/admin/analytics/Charts";
import { OnlineStudentsCard } from "@/components/admin/analytics/OnlineStudents";
import { TrendChart, type TrendPoint } from "@/components/admin/analytics/TrendChart";
import { Avatar, BarList, Card, EmptyState, fmt, LiveDot, PageHeader, relativeTime, StatCard } from "@/components/admin/ui";
import { describePath, toLiveView, type AnalyticsSummary, type LiveData } from "@/lib/analytics";
import { getChapterSummary, getSubject, parseChapterId } from "@/lib/catalog";
import type { AdminPremiumRow, AdminPremiumStats } from "@/lib/admin-types";
import { withLiveStudents } from "@/lib/live-students";
import { getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Overview" };

type Stats = {
  students: number;
  new_this_week: number;
  unlocked_students: number;
  pending_requests: number;
  /** Students with Premium now (after the Premium migration). */
  premium_active?: number;
  active_today: number;
  completions_week: number;
  signups_by_day: { day: string; count: number }[];
  top_chapters: { item_id: string; completions: number }[];
};

export default async function AdminOverview() {
  const supabase = await getDb();
  const [{ data: statsRaw, error }, { data: reqs }, { data: liveRaw }, { data: trafficRaw }, settings, { data: premiumRaw }] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase.rpc("admin_premium_list", { p_search: "", p_payment: "all", p_access: "free", p_from: null, p_to: null, p_limit: 6, p_offset: 0 }),
    supabase.rpc("admin_live_visitors"),
    supabase.rpc("admin_analytics", { p_days: 14 }),
    getSettings(),
    supabase.rpc("admin_premium_stats"),
  ]);
  const premium = premiumRaw as AdminPremiumStats | null;

  if (error) {
    return (
      <>
        <PageHeader title="Overview" />
        <Card>
          <EmptyState icon={CircleAlert} title="Couldn't load the overview">
            {error.message}
          </EmptyState>
        </Card>
      </>
    );
  }

  const s = statsRaw as Stats;
  const liveData = await withLiveStudents(supabase, liveRaw as LiveData | null);
  const live = liveData ? toLiveView(liveData) : null;
  const traffic = trafficRaw as AnalyticsSummary | null;

  // Students who tapped Unlock Premium and aren't unlocked yet (the list puts them first).
  const asked = ((reqs ?? []) as AdminPremiumRow[]).filter((r) => r.purchase_id !== null).slice(0, 5);

  const points: TrendPoint[] = (traffic?.series ?? []).map((d) => {
    const date = new Date(`${d.label}T00:00:00Z`);
    return {
      key: d.label,
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      long: date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }),
      visitors: d.visitors,
      sessions: d.sessions,
      views: d.views,
    };
  });
  const conversion = s.students ? Math.round((s.unlocked_students / s.students) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description="A quick look at the website and your students."
        actions={
          <Link href="/admin/analytics" className="a-btn a-btn-secondary">
            Open analytics <ArrowRight size={15} />
          </Link>
        }
      />

      <div className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Online now"
            href="/admin/analytics"
            value={
              <span className="inline-flex items-center gap-2.5">
                {live?.online ?? "—"} <LiveDot on={(live?.online ?? 0) > 0} />
              </span>
            }
            footer={
              <span className="text-xs text-a-faint">
                {!live ? "Analytics not set up" : live.hasStudents ? `${fmt(live.signed_in_online ?? 0)} signed in · ${fmt(live.premium_online ?? 0)} Premium` : `${fmt(live.last_30_min)} in the last 30 min`}
              </span>
            }
          />
          <StatCard
            label="Visitors today"
            href="/admin/analytics?range=today"
            info="Different devices that opened the website today (Sri Lanka time)."
            value={live ? fmt(live.today) : "—"}
            footer={<span className="text-xs text-a-faint">{traffic ? `${fmt(traffic.visitors)} in the last 14 days` : " "}</span>}
          />
          <StatCard
            label="Students"
            href="/admin/students"
            info="Accounts created on the website."
            value={fmt(s.students)}
            footer={<span className="text-xs text-a-faint">+{fmt(s.new_this_week)} this week</span>}
          />
          <StatCard
            label="Premium students"
            href="/admin/premium"
            info={settings.premium.enabled ? "Students with StudyBuddy Premium unlocked now." : "Premium is off: the whole website is free."}
            value={fmt(s.premium_active ?? premium?.active ?? 0)}
            footer={
              (premium?.requested ?? 0) > 0 ? (
                <span className="text-xs font-medium text-a-warning">{fmt(premium!.requested)} asked to unlock</span>
              ) : (
                <span className="text-xs text-a-success">All caught up</span>
              )
            }
          />
        </div>

        {live && <OnlineStudentsCard initial={live} />}

        <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
          <Card title="Website traffic" description="Last 14 days" className="xl:col-span-2">
            {traffic ? (
              <TrendChart points={points} height={230} />
            ) : (
              <EmptyState title="Visitor analytics isn't set up yet">Run the visitor analytics migration in Supabase to see traffic here.</EmptyState>
            )}
          </Card>

          <Card
            title="Needs your attention"
            description="Students who asked to unlock Premium"
            bodyClassName="px-2 pb-2 pt-2"
            action={
              asked.length > 0 && (
                <Link href="/admin/premium?access=free" className="a-btn a-btn-ghost a-btn-sm">
                  View all
                </Link>
              )
            }
          >
            {asked.length === 0 ? (
              <EmptyState icon={CircleCheck} title="Nobody is waiting">
                Students who tap &ldquo;Unlock Premium&rdquo; will appear here.
              </EmptyState>
            ) : (
              <ul>
                {asked.map((r) => (
                  <li key={r.user_id}>
                    <Link href={`/admin/premium/${r.user_id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-a-subtle">
                      <Avatar name={r.display_name} url={r.avatar_url} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.8125rem] font-medium">{r.display_name}</span>
                        <span className="block truncate text-xs text-a-muted">{r.phone ?? r.email ?? "No contact"}</span>
                      </span>
                      <span className="shrink-0 text-xs text-a-faint">{relativeTime(r.updated_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Card title="Most viewed pages" description="Last 14 days">
            {traffic ? (
              <BarList
                valueLabel="Views"
                limit={6}
                rows={traffic.top_pages.map((p) => {
                  const d = describePath(p.path);
                  return { key: p.path, label: d.label, sub: d.detail ? <span lang="ta">{d.detail}</span> : undefined, value: Number(p.views), title: p.path };
                })}
              />
            ) : (
              <EmptyState title="No data yet" />
            )}
          </Card>

          <Card title="Most studied chapters" description="Completed activities, all time">
            <BarList
              valueLabel="Completions"
              limit={6}
              empty="Students haven't completed any activities yet."
              rows={s.top_chapters.map((t) => {
                const id = parseChapterId(t.item_id);
                const c = id && getChapterSummary(id.subjectId, id.grade, id.number);
                const subj = id && getSubject(id.subjectId);
                return {
                  key: t.item_id,
                  label: c ? `${subj?.name ?? ""} ${subj?.medium ? `(${subj.medium})` : ""} · G${c.grade} Ch ${c.number}` : t.item_id,
                  sub: c ? <span lang="ta">{c.title}</span> : undefined,
                  value: Number(t.completions),
                };
              })}
            />
          </Card>

          <Card title="Student activity" description="Accounts and study progress" className="md:col-span-2 xl:col-span-1">
            <dl className="grid grid-cols-3 gap-3 border-b border-a-border pb-4">
              {[
                { l: "Active today", v: fmt(s.active_today) },
                { l: "Activities, 7 days", v: fmt(s.completions_week) },
                { l: "Unlocked", v: `${conversion}%` },
              ].map((x) => (
                <div key={x.l}>
                  <dt className="text-xs text-a-muted">{x.l}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums">{x.v}</dd>
                </div>
              ))}
            </dl>
            <p className="mb-3 mt-4 text-xs font-medium text-a-muted">New accounts, last 14 days</p>
            <ColumnChart
              height={90}
              unit="new accounts"
              labelEvery={2}
              columns={s.signups_by_day.map((d) => ({
                key: d.day,
                label: d.day.slice(8),
                value: d.count,
                tip: new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
              }))}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
