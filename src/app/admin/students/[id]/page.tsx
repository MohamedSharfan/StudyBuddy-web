import { notFound } from "next/navigation";
import { REWARDS_ENABLED } from "@/lib/config";
import Link from "@/components/ui/Link";
import { Crown, KeyRound, Mail, MessageCircle } from "lucide-react";
import { ResetPin } from "@/components/admin/ResetPin";
import { UnlockToggle } from "@/components/admin/UnlockToggle";
import { Avatar, Badge, Card, EmptyState, fmt, LiveDot, PageHeader, PremiumBadge, relativeTime, shortDate } from "@/components/admin/ui";
import { describePath } from "@/lib/analytics";
import { catalog, getChapterSummary, getSubject, parseChapterId } from "@/lib/catalog";
import { subjectProgress } from "@/lib/progress";
import type { AdminStudent } from "@/lib/admin-types";
import { getDb } from "@/lib/session";

export const metadata = { title: "Student" };

type Detail = {
  completions: { item_id: string; kind: string; score_percent: number | null; completed_at: string; coins_awarded: number }[];
  events: { id: number; subject_id: string; action: string; note: string; created_at: string; admin_id: string | null }[];
  requests: { id: number; subject_id: string; status: string; message: string; phone: string | null; created_at: string }[];
};

const KIND: Record<string, string> = { lesson: "Notes", flashcards: "Flashcards", quiz: "Quiz", pastpaper: "Past papers" };
const subjName = (id: string) => {
  const s = getSubject(id);
  return s ? `${s.name} (${s.medium})` : id;
};

export default async function AdminStudentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getDb();
  const [{ data: priv }, { data: prof }, { data: detailRaw }, { data: lastVisit }, { data: pinRaw }] = await Promise.all([
    supabase.from("student_private").select("email, phone").eq("user_id", id).maybeSingle(),
    supabase.from("profiles").select("student_code").eq("id", id).maybeSingle(),
    supabase.rpc("admin_student_detail", { p_user: id }),
    supabase.from("site_sessions").select("last_seen_at, is_open, current_path").eq("user_id", id).order("last_seen_at", { ascending: false }).limit(1).maybeSingle(),
    // null until the phone + PIN login migration runs.
    supabase.rpc("admin_pin_status", { p_user: id }),
  ]);
  const pin = pinRaw as { has_pin: boolean; locked_until: string | null; failed_attempts: number } | null;
  const pinLocked = pin?.locked_until && new Date(pin.locked_until).getTime() > Date.now() ? pin.locked_until : null;
  // Same rule as the Realtime panel: tab open and seen in the last 75 seconds.
  const nowMs = Date.now();
  const online = !!lastVisit && lastVisit.is_open && nowMs - new Date(lastVisit.last_seen_at).getTime() < 75_000;
  // Students who signed up with a mobile number have no email: find them by phone or student code.
  const search = priv?.email || priv?.phone || prof?.student_code || id;
  const { data: list } = await supabase.rpc("admin_list_students", { p_search: search, p_filter: "all", p_limit: 5, p_offset: 0 });
  const s = ((list ?? []) as AdminStudent[]).find((r) => r.id === id);
  if (!s) notFound();
  const d = (detailRaw ?? { completions: [], events: [], requests: [] }) as Detail;
  const done = new Set(d.completions.map((c) => `${c.item_id}:${c.kind}`));
  const wa = s.phone ? `https://wa.me/${s.phone.replace(/[^\d]/g, "").replace(/^0/, "94")}` : null;
  const history = [
    ...d.events.map((e) => ({ at: e.created_at, title: `${e.action === "unlock" ? "Unlocked" : "Locked"} ${subjName(e.subject_id)}`, note: e.note, tone: e.action === "unlock" ? "success" : "neutral" })),
    ...d.requests.map((r) => ({ at: r.created_at, title: `Requested ${subjName(r.subject_id)}`, note: r.message, tone: r.status === "pending" ? "warning" : "neutral" })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageHeader title="Student" back={{ href: "/admin/students", label: "Students" }} />

      <div className="space-y-4 sm:space-y-5">
        <section className="a-card p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar name={s.display_name} url={s.avatar_url} size={56} />
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-lg font-semibold">{s.display_name}</h2>
              <p className="mt-0.5 text-[0.8125rem] text-a-muted">
                {s.grade >= 12 ? "A/L" : "O/L"} student
                {s.username && ` · @${s.username}`}
                {s.province && ` · ${s.province}`}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.is_admin && <Badge tone="accent">Admin</Badge>}
                {online ? (
                  <Badge tone="success">
                    <LiveDot on /> Online now · {describePath(lastVisit!.current_path).label}
                  </Badge>
                ) : (
                  lastVisit && <Badge>Last seen {relativeTime(lastVisit.last_seen_at)}</Badge>
                )}
                {s.pending_requests > 0 && <Badge tone="warning">Unlock requested</Badge>}
                <Badge>Joined {shortDate(s.created_at)}</Badge>
                {s.last_activity_day && <Badge>Last active {shortDate(`${s.last_activity_day}T12:00:00Z`)}</Badge>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
              {s.email && (
                <a href={`mailto:${s.email}`} className="a-btn a-btn-secondary a-btn-sm max-w-full" title={s.email}>
                  <Mail size={14} className="shrink-0" /> <span className="truncate">Email</span>
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="a-btn a-btn-secondary a-btn-sm">
                  <MessageCircle size={14} /> WhatsApp
                </a>
              )}
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-a-border pt-4 sm:grid-cols-4">
            {[
              { l: "Email", v: s.email ?? "—" },
              { l: "Phone", v: s.phone ?? "—" },
              ...(REWARDS_ENABLED ? [{ l: "Coins", v: fmt(s.coins) }] : []),
              { l: "Activities completed", v: REWARDS_ENABLED ? `${fmt(s.completions)} · ${s.streak_days} day streak` : fmt(s.completions) },
            ].map((x) => (
              <div key={x.l} className="min-w-0">
                <dt className="text-xs text-a-muted">{x.l}</dt>
                <dd className="mt-0.5 truncate text-[0.8125rem] font-medium" title={x.v}>
                  {x.v}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {!s.is_admin && (
          <section className="a-card flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <Crown size={18} className="text-a-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">StudyBuddy Premium</p>
              <p className="text-xs text-a-muted">Verify the payment, activate, extend or revoke Premium.</p>
            </div>
            <PremiumBadge status={s.premium_status} />
            <Link href={`/admin/premium/${s.id}`} className="a-btn a-btn-primary a-btn-sm">
              Manage Premium
            </Link>
          </section>
        )}

        {!s.is_admin && pin && (
          <section className="a-card flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <KeyRound size={18} className="text-a-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Login PIN</p>
              <p className="text-xs text-a-muted">
                {pinLocked
                  ? `Locked after ${pin.failed_attempts} wrong PINs, until ${new Date(pinLocked).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}. Reset it to let them in now.`
                  : pin.has_pin
                    ? "The student logs in with their name, mobile number and a 4-digit PIN. Forgot it? Reset it, and they choose a new one."
                    : "No PIN yet: the student chooses one the next time they log in with their name and mobile number."}
              </p>
            </div>
            {pinLocked ? <Badge tone="warning">Locked</Badge> : pin.has_pin ? <Badge tone="success">PIN set</Badge> : <Badge>No PIN</Badge>}
            {(pin.has_pin || pinLocked) && <ResetPin userId={s.id} name={s.display_name} />}
          </section>
        )}

        <Card
          title="Subject access"
          description="Unlock one subject by hand (outside Premium). While Premium is on, a hand unlock lasts until the package's access date."
          bodyClassName="mt-3"
        >
          <ul className="divide-y divide-a-border border-t border-a-border">
            {catalog.subjects.map((sub) => {
              const prog = subjectProgress(sub, done);
              const name = `${sub.name} (${sub.medium})`;
              return (
                <li key={sub.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-5">
                  <div className="min-w-[180px] flex-1">
                    <p className="text-sm font-medium">{sub.name}</p>
                    <p className="text-xs text-a-muted">
                      {sub.level} · {sub.medium} medium
                    </p>
                  </div>
                  <div className="w-full max-w-[220px] sm:w-[220px]">
                    <div className="flex justify-between text-xs text-a-muted">
                      <span>
                        {prog.completedChapters} of {prog.chapterCount} chapters
                      </span>
                      <span className="tabular-nums">{prog.percent}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-a-subtle">
                      <div className="h-full rounded-full bg-a-chart" style={{ width: `${prog.percent}%` }} />
                    </div>
                  </div>
                  <div className="ml-auto">
                    <UnlockToggle userId={s.id} subjectId={sub.id} unlocked={s.unlocked_subjects.includes(sub.id)} subjectName={name} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card title="Study activity" description={`${fmt(d.completions.length)} completed activities, newest first`} bodyClassName="mt-3">
            {d.completions.length === 0 ? (
              <EmptyState title="No activity yet" />
            ) : (
              <>
              <ul className="divide-y divide-a-border border-t border-a-border sm:hidden">
                {d.completions.map((c) => {
                  const pid = parseChapterId(c.item_id);
                  const ch = pid && getChapterSummary(pid.subjectId, pid.grade, pid.number);
                  const subj = pid && getSubject(pid.subjectId);
                  return (
                    <li key={c.item_id + c.kind} className="flex items-start gap-3 px-4 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.8125rem] font-medium">
                          {KIND[c.kind] ?? c.kind}
                          {c.score_percent != null && <span className="font-normal text-a-muted"> · {c.score_percent}%</span>}
                        </span>
                        <span className="block truncate text-xs text-a-muted">
                          {ch ? `${subj?.name ?? ""} (${subj?.medium ?? ""}) · G${ch.grade} Ch ${ch.number} · ${ch.title}` : c.item_id}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-a-faint">{shortDate(c.completed_at)}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden max-h-[420px] overflow-auto border-t border-a-border sm:block">
                <table className="a-table">
                  <thead className="sticky top-0">
                    <tr>
                      <th>Activity</th>
                      <th>Chapter</th>
                      <th className="num">Score</th>
                      <th className="num">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.completions.map((c) => {
                      const pid = parseChapterId(c.item_id);
                      const ch = pid && getChapterSummary(pid.subjectId, pid.grade, pid.number);
                      const subj = pid && getSubject(pid.subjectId);
                      return (
                        <tr key={c.item_id + c.kind}>
                          <td className="whitespace-nowrap">{KIND[c.kind] ?? c.kind}</td>
                          <td className="max-w-0 w-full">
                            <span className="block truncate">{ch ? `${subj?.name ?? ""} (${subj?.medium ?? ""}) · G${ch.grade} Ch ${ch.number}` : c.item_id}</span>
                            {ch && (
                              <span lang="ta" className="block truncate text-xs text-a-muted">
                                {ch.title}
                              </span>
                            )}
                          </td>
                          <td className="num">{c.score_percent != null ? `${c.score_percent}%` : "—"}</td>
                          <td className="num whitespace-nowrap text-a-muted">{shortDate(c.completed_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </Card>

          <Card title="Access history" description="Unlocks, locks and requests">
            {history.length === 0 ? (
              <EmptyState title="No unlock activity" />
            ) : (
              <ol className="relative space-y-4 border-l border-a-border pl-4">
                {history.map((e, i) => (
                  <li key={i} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-a-surface ${
                        e.tone === "success" ? "bg-a-success" : e.tone === "warning" ? "bg-a-warning" : "bg-a-faint"
                      }`}
                    />
                    <p className="text-[0.8125rem] font-medium">{e.title}</p>
                    {e.note && <p className="mt-0.5 break-words text-xs text-a-muted">{e.note}</p>}
                    <p className="mt-0.5 text-xs text-a-faint">{shortDate(e.at, true)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
