import { CircleCheck, Inbox } from "lucide-react";
import { RequestRow, type RequestItem } from "@/components/admin/RequestRow";
import { Card, EmptyState, PageHeader, SegmentedLinks } from "@/components/admin/ui";
import { getDb } from "@/lib/session";

export const metadata = { title: "Unlock requests" };

const TABS = [
  { id: "pending", label: "Pending" },
  { id: "done", label: "Unlocked" },
  { id: "dismissed", label: "Dismissed" },
];

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "pending" } = await searchParams;
  const st = TABS.some((t) => t.id === status) ? status : "pending";
  const supabase = await getDb();
  const { data: reqs } = await supabase
    .from("unlock_requests")
    .select("id, user_id, subject_id, phone, message, status, created_at")
    .eq("status", st)
    .order("created_at", { ascending: st === "pending" })
    .limit(100);
  const ids = [...new Set((reqs ?? []).map((r) => r.user_id))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, display_name, student_code, avatar_url, grade").in("id", ids)
    : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));
  const items: RequestItem[] = (reqs ?? []).map((r) => ({ ...r, student: byId.get(r.user_id) ?? null }));

  return (
    <>
      <PageHeader
        title="Unlock requests"
        description="When a student pays, check the payment on WhatsApp or your bank, then press Unlock. The request closes automatically."
      />
      <div className="mb-4">
        <SegmentedLinks label="Request status" current={st} items={TABS.map((t) => ({ ...t, href: t.id === "pending" ? "/admin/requests" : `/admin/requests?status=${t.id}` }))} />
      </div>
      <Card bodyClassName="">
        {items.length === 0 ? (
          <EmptyState icon={st === "pending" ? CircleCheck : Inbox} title={st === "pending" ? "You're all caught up" : "Nothing here yet"}>
            {st === "pending" ? "New requests from students will appear here." : undefined}
          </EmptyState>
        ) : (
          <>
            <div className="hidden border-b border-a-border bg-a-subtle px-5 py-2 text-xs font-medium text-a-muted md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:gap-5">
              <span>Student</span>
              <span>Subject and contact</span>
              <span className="w-[170px] text-right">{st === "pending" ? "Action" : "Result"}</span>
            </div>
            <ul className="divide-y divide-a-border">
              {items.map((r) => (
                <RequestRow key={r.id} r={r} />
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
