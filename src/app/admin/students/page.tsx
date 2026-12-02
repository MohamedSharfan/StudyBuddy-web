import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, ShieldCheck } from "lucide-react";
import { UnlockToggle } from "@/components/admin/UnlockToggle";
import { Avatar } from "@/components/ui/Avatar";
import { catalog } from "@/lib/catalog";
import type { AdminStudent } from "@/lib/admin-types";
import { getDb } from "@/lib/session";

export const metadata = { title: "Students" };


const FILTERS = [
  { id: "all", label: "All" },
  { id: "requested", label: "Requested unlock" },
  { id: "locked", label: "Locked" },
  { id: "unlocked", label: "Unlocked" },
];
const PAGE = 40;

export default async function AdminStudents({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  const { q = "", filter = "all", page = "1" } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const supabase = await getDb();
  const { data, error } = await supabase.rpc("admin_list_students", {
    p_search: q.trim(),
    p_filter: FILTERS.some((f) => f.id === filter) ? filter : "all",
    p_limit: PAGE,
    p_offset: (pageNum - 1) * PAGE,
  });
  const rows = (data ?? []) as AdminStudent[];
  const total = rows[0]?.total_count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (over: Record<string, string>) => {
    const s = new URLSearchParams({ q, filter, page: String(pageNum), ...over });
    if (!s.get("q")) s.delete("q");
    if (s.get("filter") === "all") s.delete("filter");
    if (s.get("page") === "1") s.delete("page");
    const str = s.toString();
    return `/admin/students${str ? `?${str}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Admin</p>
          <h1 className="display text-3xl sm:text-4xl font-bold mt-1">Students</h1>
        </div>
        <p className="text-sm text-muted">{total} found</p>
      </div>

      <form className="flex gap-2" action="/admin/students">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <div className="relative flex-1 min-w-0">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
          <input name="q" defaultValue={q} placeholder="Search name, email, phone, @username or SB-code" className="input !pl-10" />
        </div>
        <button className="btn flex-none" aria-label="Search">
          <Search size={16} className="sm:hidden" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link key={f.id} href={href({ filter: f.id, page: "1" })} className={`chip ${filter === f.id ? "chip-active" : ""}`}>
            {f.label}
          </Link>
        ))}
      </div>

      {error ? (
        <p className="glass p-6 text-lilac">{error.message}</p>
      ) : rows.length === 0 ? (
        <p className="glass p-10 text-center text-muted">No students match.</p>
      ) : (
        <>
        {/* Phones and tablets: one card per student */}
        <ul className="xl:hidden grid md:grid-cols-2 gap-3">
          {rows.map((r) => (
            <li key={r.id} className={`glass p-4 space-y-3 ${r.pending_requests > 0 ? "border-l-2 !border-l-gold bg-card-2" : ""}`}>
              <Link href={`/admin/students/${r.id}`} className="flex items-center gap-3 group">
                <Avatar name={r.display_name} url={r.avatar_url} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold group-hover:text-gold truncate">
                    {r.display_name} {r.is_admin && <ShieldCheck size={13} className="inline text-gold" />}
                  </span>
                  <span className="block text-xs text-muted truncate">
                    <span className="font-mono text-gold/90">{r.student_code}</span> {r.username && `· @${r.username}`} · G{r.grade}
                    {r.province && ` · ${r.province}`}
                  </span>
                </span>
                <ChevronRight size={16} className="flex-none text-faint" />
              </Link>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="min-w-0">
                  <span className="block truncate">{r.email ?? "—"}</span>
                  <span className="block text-muted">{r.phone ?? "No phone"}</span>
                </div>
                <div className="text-right">
                  <span className="flex items-center justify-end gap-1 font-bold">
                    <span className="coin" /> {r.coins}
                  </span>
                  <span className="text-muted">
                    {r.completions} activities · {r.streak_days}d streak
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-muted">
                Joined {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })}
                {r.pending_requests > 0 && <span className="text-lilac font-bold"> · Requested unlock</span>}
              </p>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2 border-t border-line pt-3">
                {catalog.subjects.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/[.03] px-2.5 py-1.5">
                    <span className="min-w-0 text-xs leading-tight">
                      <span className="block font-bold truncate">{sub.name}</span>
                      <span className="block text-muted">{sub.medium}</span>
                    </span>
                    <UnlockToggle userId={r.id} subjectId={sub.id} unlocked={r.unlocked_subjects.includes(sub.id)} compact />
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden xl:block glass overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr className="text-left text-xs text-muted border-b border-line">
                <th className="px-4 py-3 font-bold">Student</th>
                <th className="px-4 py-3 font-bold">Contact</th>
                <th className="px-4 py-3 font-bold">Grade</th>
                <th className="px-4 py-3 font-bold">Progress</th>
                <th className="px-4 py-3 font-bold">Joined</th>
                <th className="px-4 py-3 font-bold text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className={r.pending_requests > 0 ? "border-l-2 border-gold bg-card-2" : "hover:bg-white/[.02]"}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/students/${r.id}`} className="flex items-center gap-3 group">
                      <Avatar name={r.display_name} url={r.avatar_url} size={38} />
                      <span className="min-w-0">
                        <span className="block font-bold group-hover:text-gold truncate max-w-[220px]">
                          {r.display_name} {r.is_admin && <ShieldCheck size={13} className="inline text-gold" />}
                        </span>
                        <span className="block text-xs text-muted">
                          <span className="font-mono text-gold/90">{r.student_code}</span> {r.username && `· @${r.username}`}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="block truncate max-w-[220px]">{r.email}</span>
                    <span className="block text-muted">{r.phone ?? "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    G{r.grade}
                    <span className="block text-xs text-muted">{r.province ?? ""}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="flex items-center gap-1 font-bold">
                      <span className="coin" /> {r.coins}
                    </span>
                    <span className="text-muted">{r.completions} activities · {r.streak_days} day streak</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })}
                    {r.pending_requests > 0 && <span className="block text-lilac font-bold">Requested unlock</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-end gap-1.5">
                      {catalog.subjects.map((s) => (
                        <div key={s.id} className="flex items-center gap-2">
                          <span className="text-xs text-muted">{s.medium}</span>
                          <UnlockToggle userId={r.id} subjectId={s.id} unlocked={r.unlocked_subjects.includes(s.id)} compact />
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {pageNum > 1 && (
            <Link href={href({ page: String(pageNum - 1) })} className="btn btn-ghost btn-sm">
              <ChevronLeft size={14} /> Prev
            </Link>
          )}
          <span className="text-sm text-muted">
            Page {pageNum} of {pages}
          </span>
          {pageNum < pages && (
            <Link href={href({ page: String(pageNum + 1) })} className="btn btn-ghost btn-sm">
              Next <ChevronRight size={14} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
