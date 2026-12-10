import Link from "@/components/ui/Link";
import { CircleAlert, ExternalLink, MessageSquareQuote, Star } from "lucide-react";
import { CopyBlock } from "@/components/admin/PremiumForms";
import { ReviewActions } from "@/components/admin/ReviewActions";
import { Badge, Card, EmptyState, PageHeader, SegmentedLinks, StatCard, fmt, shortDate } from "@/components/admin/ui";
import { SITE_URL } from "@/lib/seo";
import { getDb } from "@/lib/session";

export const metadata = { title: "Reviews" };

/** Opens the review form on the website straight away. */
const SHARE_LINK = `${SITE_URL}/reviews?review=1`;
const SHARE_MESSAGE = `Hi! 💜 Enjoying StudyBuddy?\n\nShare what you love in a quick review. Your words help other O/L students find StudyBuddy and get ready for their exams. It only takes 10 seconds!\n\nTap here, choose the stars and write a few words:\n${SHARE_LINK}\n\nThank you for learning with us!\nTeam StudyBuddy`;

type Row = { id: string; rating: number; comment: string; name: string; user_id: string | null; status: string; created_at: string; reviewed_at: string | null };

const TABS = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "On the website" },
  { id: "hidden", label: "Not shown" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function StarRow({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={15} className={n <= rating ? "fill-amber-400 text-amber-400" : "text-a-border-strong"} aria-hidden />
      ))}
    </span>
  );
}

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === raw) ? (raw as Tab) : "pending";
  const supabase = await getDb();

  const count = (s: Tab) => supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", s);
  const [list, pending, approved, hidden, ratings] = await Promise.all([
    supabase.from("reviews").select("id, rating, comment, name, user_id, status, created_at, reviewed_at").eq("status", tab).order("created_at", { ascending: false }).limit(300),
    count("pending"),
    count("approved"),
    count("hidden"),
    supabase.from("reviews").select("rating").eq("status", "approved").limit(5000),
  ]);

  const header = (
    <PageHeader
      title="Reviews"
      description="Students rate StudyBuddy in a pop-up (once per device, on their second visit). Approve a review to show it on the website as a StudyBuddy learner's review."
      actions={
        <>
          <Link href="/reviews?review=1" target="_blank" className="a-btn a-btn-secondary a-btn-sm">
            <Star size={14} /> Try the pop-up
          </Link>
          <Link href="/reviews" target="_blank" className="a-btn a-btn-secondary a-btn-sm">
            <ExternalLink size={14} /> See on website
          </Link>
        </>
      }
    />
  );

  if (list.error)
    return (
      <>
        {header}
        <Card>
          <EmptyState icon={CircleAlert} title="Reviews aren't switched on yet: one step left">
            Open Supabase → SQL Editor, paste the file <code>supabase/migrations/20261206000013_reviews.sql</code> from GitHub and press Run. Then reload this page.
            Until then students aren&apos;t asked for reviews and the reviews section doesn&apos;t show on the website.
          </EmptyState>
        </Card>
      </>
    );

  const rows = (list.data ?? []) as Row[];
  const students = [...new Set(rows.map((r) => r.user_id).filter(Boolean))] as string[];
  const { data: profiles } = students.length
    ? await supabase.from("profiles").select("id, display_name").in("id", students)
    : { data: [] as { id: string; display_name: string | null }[] };
  const studentName = new Map((profiles ?? []).map((p) => [p.id, p.display_name || "Student"]));
  const stars = ((ratings.data ?? []) as { rating: number }[]).map((r) => r.rating);
  const average = stars.length ? (stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1) : "—";
  const counts: Record<Tab, number> = { pending: pending.count ?? 0, approved: approved.count ?? 0, hidden: hidden.count ?? 0 };

  return (
    <>
      {header}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard label="Waiting for you" value={fmt(counts.pending)} />
        <StatCard label="On the website" value={fmt(counts.approved)} />
        <StatCard label="Average on the website" value={average === "—" ? average : `${average} ★`} />
        <StatCard label="Not shown" value={fmt(counts.hidden)} />
      </div>

      <Card
        className="mb-5"
        title="Ask students for a review"
        description="Students are asked once, on their second visit. To ask more students now, send this on WhatsApp: the link opens the review form."
      >
        <CopyBlock title="WhatsApp message" text={SHARE_MESSAGE} hint={`The link alone: ${SHARE_LINK}`} />
      </Card>

      <div className="mb-4">
        <SegmentedLinks
          label="Reviews"
          current={tab}
          items={TABS.map((t) => ({ id: t.id, label: `${t.label} (${counts[t.id]})`, href: `/admin/reviews?status=${t.id}` }))}
        />
      </div>

      <Card bodyClassName="">
        {rows.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title={tab === "pending" ? "No reviews waiting" : tab === "approved" ? "No reviews on the website yet" : "Nothing here"}>
            {tab === "pending" ? "New reviews from students appear here for you to approve." : tab === "approved" ? "Approve a waiting review to show it on the website." : "Reviews you choose not to show stay here."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-a-border">
            {rows.map((r) => (
              <li key={r.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StarRow rating={r.rating} />
                  <span className="text-sm font-semibold text-a-fg">{r.name || <span className="font-normal text-a-muted">No name (shown as &ldquo;StudyBuddy learner&rdquo;)</span>}</span>
                  {r.user_id && (
                    <Link href={`/admin/students/${r.user_id}`} className="text-xs text-a-accent-text hover:underline">
                      Signed in as {studentName.get(r.user_id) ?? "a student"}
                    </Link>
                  )}
                  <span className="text-xs text-a-faint">{shortDate(r.created_at, true)}</span>
                  {!r.comment && <Badge>Stars only: counts in the average</Badge>}
                </div>
                {r.comment && <p className="mt-2 max-w-3xl whitespace-pre-line break-words text-[0.9375rem] text-a-fg">{r.comment}</p>}
                <div className="mt-3">
                  <ReviewActions id={r.id} status={r.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
