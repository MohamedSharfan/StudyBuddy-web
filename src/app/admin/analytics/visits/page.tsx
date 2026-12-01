import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { VisitList } from "@/components/admin/analytics/VisitList";
import type { RecentVisit } from "@/lib/analytics";
import { getDb } from "@/lib/session";

export const metadata = { title: "All visits" };

const PAGE = 50;

export default async function AllVisits({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page = "1" } = await searchParams;
  const pageNum = Math.max(1, Number(page) || 1);
  const supabase = await getDb();
  // One extra row tells us whether there is a next page.
  const { data, error } = await supabase.rpc("admin_recent_visits", { p_limit: PAGE + 1, p_offset: (pageNum - 1) * PAGE });
  const all = (data ?? []) as RecentVisit[];
  const visits = all.slice(0, PAGE);
  const hasNext = all.length > PAGE;

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/analytics" className="text-sm font-bold text-gold flex items-center gap-1">
          <ChevronLeft size={14} /> Analytics
        </Link>
        <h1 className="display text-4xl font-bold mt-2">All visits</h1>
        <p className="text-sm text-muted mt-1">Newest first. Open a visit to see the pages the visitor opened.</p>
      </div>
      <div className="glass px-5 sm:px-6 py-2">{error ? <p className="py-4 text-lilac">{error.message}</p> : <VisitList visits={visits} />}</div>
      <div className="flex items-center justify-between">
        {pageNum > 1 ? (
          <Link href={`/admin/analytics/visits?page=${pageNum - 1}`} className="btn btn-ghost btn-sm">
            <ChevronLeft size={14} /> Newer
          </Link>
        ) : (
          <span />
        )}
        <span className="text-xs text-muted">Page {pageNum}</span>
        {hasNext ? (
          <Link href={`/admin/analytics/visits?page=${pageNum + 1}`} className="btn btn-ghost btn-sm">
            Older <ChevronRight size={14} />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}
