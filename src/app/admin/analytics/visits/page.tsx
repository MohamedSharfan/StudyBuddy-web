import Link from "@/components/ui/Link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { VisitList } from "@/components/admin/analytics/VisitList";
import { Card, PageHeader } from "@/components/admin/ui";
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
  const from = (pageNum - 1) * PAGE + 1;

  return (
    <>
      <PageHeader title="All visits" description="Every visit, newest first. Open one to see the pages the visitor opened." back={{ href: "/admin/analytics", label: "Analytics" }} />
      <Card bodyClassName="">
        {error ? <p className="px-5 py-8 text-center text-a-danger">{error.message}</p> : <VisitList visits={visits} />}
        <footer className="flex items-center justify-between gap-3 border-t border-a-border px-4 py-3 sm:px-5">
          <span className="text-xs text-a-muted">{visits.length ? `Showing ${from}–${from + visits.length - 1}` : "No visits"}</span>
          <div className="flex gap-2">
            {pageNum > 1 ? (
              <Link href={`/admin/analytics/visits?page=${pageNum - 1}`} className="a-btn a-btn-secondary a-btn-sm">
                <ChevronLeft size={14} /> Newer
              </Link>
            ) : (
              <span className="a-btn a-btn-secondary a-btn-sm opacity-50" aria-disabled>
                <ChevronLeft size={14} /> Newer
              </span>
            )}
            {hasNext ? (
              <Link href={`/admin/analytics/visits?page=${pageNum + 1}`} className="a-btn a-btn-secondary a-btn-sm">
                Older <ChevronRight size={14} />
              </Link>
            ) : (
              <span className="a-btn a-btn-secondary a-btn-sm opacity-50" aria-disabled>
                Older <ChevronRight size={14} />
              </span>
            )}
          </div>
        </footer>
      </Card>
    </>
  );
}
