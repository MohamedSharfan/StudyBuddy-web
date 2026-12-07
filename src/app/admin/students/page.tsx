import Link from "@/components/ui/Link";
import { REWARDS_ENABLED } from "@/lib/config";
import { ChevronLeft, ChevronRight, Search, ShieldCheck, Users } from "lucide-react";
import { Avatar, Badge, Card, EmptyState, fmt, PageHeader, SegmentedLinks, shortDate } from "@/components/admin/ui";
import { catalog } from "@/lib/catalog";
import type { AdminStudent } from "@/lib/admin-types";
import { getDb } from "@/lib/session";

export const metadata = { title: "Students" };

const FILTERS = [
  { id: "all", label: "All" },
  { id: "requested", label: "Requested unlock" },
  { id: "locked", label: "Locked" },
  { id: "unlocked", label: "Unlocked" },
  { id: "premium", label: "Premium" },
];
const PAGE = 40;
const SUBJECTS = catalog.subjects.length;

function Access({ r }: { r: AdminStudent }) {
  const n = r.unlocked_subjects.length;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {r.premium_status === "active" ? (
        <Badge tone="success">Premium</Badge>
      ) : n === 0 ? (
        <Badge>Locked</Badge>
      ) : (
        <Badge tone="success">{n === SUBJECTS ? "All subjects" : `${n} of ${SUBJECTS} subjects`}</Badge>
      )}
      {r.premium_status === "expired" && <Badge>Premium ended</Badge>}
      {r.premium_status === "revoked" && <Badge tone="danger">Revoked</Badge>}
      {(r.pending_requests > 0 || r.premium_status === "requested") && <Badge tone="warning">Requested</Badge>}
    </span>
  );
}

export default async function AdminStudents({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  const { q = "", filter = "all", page = "1" } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const f = FILTERS.some((x) => x.id === filter) ? filter : "all";
  const supabase = await getDb();
  const { data, error } = await supabase.rpc("admin_list_students", {
    p_search: q.trim(),
    p_filter: f,
    p_limit: PAGE,
    p_offset: (pageNum - 1) * PAGE,
  });
  const rows = (data ?? []) as AdminStudent[];
  const total = rows[0]?.total_count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (over: Record<string, string>) => {
    const s = new URLSearchParams({ q, filter: f, page: String(pageNum), ...over });
    if (!s.get("q")) s.delete("q");
    if (s.get("filter") === "all") s.delete("filter");
    if (s.get("page") === "1") s.delete("page");
    const str = s.toString();
    return `/admin/students${str ? `?${str}` : ""}`;
  };
  const from = (pageNum - 1) * PAGE + 1;

  return (
    <>
      <PageHeader title="Students" description="Everyone with an account. Open a student to see their progress and manage subject access." />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <form className="flex w-full gap-2 xl:max-w-md" action="/admin/students" role="search">
          {f !== "all" && <input type="hidden" name="filter" value={f} />}
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-a-faint" />
            <input name="q" defaultValue={q} placeholder="Name, email or mobile number" aria-label="Search students" className="a-input !pl-9" />
          </div>
          <button className="a-btn a-btn-secondary">Search</button>
        </form>
        <SegmentedLinks label="Filter students" current={f} items={FILTERS.map((x) => ({ ...x, href: href({ filter: x.id, page: "1" }) }))} />
      </div>

      <Card bodyClassName="">
        {error ? (
          <p className="px-5 py-8 text-center text-a-danger">{error.message}</p>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title={q ? `No students match “${q}”` : "No students yet"}>
            {q ? "Try a different name, email, phone number or code." : "Students appear here after they create an account."}
          </EmptyState>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Contact</th>
                    <th>Exam</th>
                    <th className="num">Activities</th>
                    {REWARDS_ENABLED && <th className="num">Coins</th>}
                    <th>Joined</th>
                    <th>Access</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/admin/students/${r.id}`} className="group flex items-center gap-3">
                          <Avatar name={r.display_name} url={r.avatar_url} size={32} />
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 font-medium text-a-fg group-hover:underline">
                              <span className="max-w-[200px] truncate">{r.display_name}</span>
                              {r.is_admin && <ShieldCheck size={13} className="shrink-0 text-a-accent" aria-label="Admin" />}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-[0.8125rem]">
                        <span className="block max-w-[220px] truncate">{r.email ?? "—"}</span>
                        <span className="block text-xs text-a-muted">{r.phone ?? "No phone"}</span>
                      </td>
                      <td className="whitespace-nowrap">
                        {r.grade >= 12 ? "A/L" : "O/L"}
                        {r.province && <span className="block text-xs text-a-muted">{r.province}</span>}
                      </td>
                      <td className="num">
                        {fmt(r.completions)}
                        {REWARDS_ENABLED && <span className="block text-xs text-a-muted">{r.streak_days} day streak</span>}
                      </td>
                      {REWARDS_ENABLED && <td className="num">{fmt(r.coins)}</td>}
                      <td className="whitespace-nowrap text-a-muted">{shortDate(r.created_at)}</td>
                      <td>
                        <Access r={r} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones and tablets */}
            <ul className="divide-y divide-a-border xl:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/students/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-a-subtle">
                    <Avatar name={r.display_name} url={r.avatar_url} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{r.display_name}</span>
                        {r.is_admin && <ShieldCheck size={13} className="shrink-0 text-a-accent" aria-label="Admin" />}
                      </span>
                      <span className="block truncate text-xs text-a-muted">
                        {r.phone || r.email || "No contact"} · {r.grade >= 12 ? "A/L" : "O/L"}
                      </span>
                      <span className="mt-1.5 block">
                        <Access r={r} />
                      </span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-a-faint" />
                  </Link>
                </li>
              ))}
            </ul>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-a-border px-4 py-3 sm:px-5">
              <span className="text-xs text-a-muted">
                Showing {fmt(from)}–{fmt(from + rows.length - 1)} of {fmt(total)}
              </span>
              <div className="flex gap-2">
                {pageNum > 1 ? (
                  <Link href={href({ page: String(pageNum - 1) })} className="a-btn a-btn-secondary a-btn-sm">
                    <ChevronLeft size={14} /> Previous
                  </Link>
                ) : (
                  <span className="a-btn a-btn-secondary a-btn-sm opacity-50" aria-disabled>
                    <ChevronLeft size={14} /> Previous
                  </span>
                )}
                {pageNum < pages ? (
                  <Link href={href({ page: String(pageNum + 1) })} className="a-btn a-btn-secondary a-btn-sm">
                    Next <ChevronRight size={14} />
                  </Link>
                ) : (
                  <span className="a-btn a-btn-secondary a-btn-sm opacity-50" aria-disabled>
                    Next <ChevronRight size={14} />
                  </span>
                )}
              </div>
            </footer>
          </>
        )}
      </Card>
    </>
  );
}
