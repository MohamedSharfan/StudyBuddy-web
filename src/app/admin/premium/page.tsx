import Link from "@/components/ui/Link";
import { ChevronLeft, ChevronRight, Crown, Search, Settings } from "lucide-react";
import { BulkExpiryForm, CopyBlock } from "@/components/admin/PremiumForms";
import { Avatar, Card, EmptyState, fmt, PageHeader, PremiumBadge, premiumStatusOf, StatCard, shortDate } from "@/components/admin/ui";
import type { AdminPremiumRow, AdminPremiumStats } from "@/lib/admin-types";
import { activationReply, hasBankDetails, lastDay, longDate, paymentReply, prettyPhone, rupees } from "@/lib/premium";
import { getBankDetails } from "@/lib/bank";
import { packageLines } from "@/lib/premium-offer";
import { canonicalUrl } from "@/lib/seo";
import { getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Premium" };

const PAGE = 40;
const PAYMENTS = ["all", "unpaid", "pending", "verified", "rejected"] as const;
const ACCESS = ["all", "free", "active", "expired", "revoked"] as const;
const ACCESS_FILTER: Record<string, string> = { free: "Not unlocked yet", active: "Unlocked", expired: "Ended", revoked: "Locked again" };

const Row = ({ r }: { r: AdminPremiumRow }) => <PremiumBadge status={premiumStatusOf(r.access_status, r.purchase_id !== null)} />;

function Action({ r }: { r: AdminPremiumRow }) {
  return r.access_status === "active" ? (
    <Link href={`/admin/premium/${r.user_id}`} className="a-btn a-btn-secondary a-btn-sm">
      Manage
    </Link>
  ) : (
    <Link href={`/admin/premium/${r.user_id}`} className="a-btn a-btn-primary a-btn-sm">
      Unlock
    </Link>
  );
}

export default async function AdminPremium({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const payment = PAYMENTS.includes(sp.payment as never) ? sp.payment! : "all";
  const access = ACCESS.includes(sp.access as never) ? sp.access! : "all";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.from ?? "") ? sp.from! : "";
  const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.to ?? "") ? sp.to! : "";
  const pageNum = Math.max(1, Number(sp.page) || 1);

  const supabase = await getDb();
  const settings = await getSettings();
  const pkg = settings.premium;
  const [{ data, error }, { data: statsRaw }, bank] = await Promise.all([
    supabase.rpc("admin_premium_list", {
      p_search: q,
      p_payment: payment,
      p_access: access,
      p_from: from || null,
      p_to: to || null,
      p_limit: PAGE,
      p_offset: (pageNum - 1) * PAGE,
    }),
    supabase.rpc("admin_premium_stats"),
    getBankDetails(supabase),
  ]);
  const rows = (data ?? []) as AdminPremiumRow[];
  const stats = (statsRaw ?? { requested: 0, pending: 0, active: 0, expired: 0, revoked: 0, revenue: 0 }) as AdminPremiumStats;
  const total = rows[0]?.total_count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const href = (over: Record<string, string>) => {
    const s = new URLSearchParams({ q, payment, access, from, to, page: String(pageNum), ...over });
    for (const [k, v] of [...s.entries()]) if (!v || v === "all" || (k === "page" && v === "1")) s.delete(k);
    const str = s.toString();
    return `/admin/premium${str ? `?${str}` : ""}`;
  };
  const first = (pageNum - 1) * PAGE + 1;
  const lines = packageLines(pkg);
  const until = longDate(pkg.expires_on);
  const filtered = q || payment !== "all" || access !== "all" || from || to;

  return (
    <>
      <PageHeader
        title="Premium"
        description={`${pkg.name} · ${rupees(pkg.price)} · ${lines.subjects} · access until ${until ?? "(set the date in Settings)"}`}
        actions={
          <Link href="/admin/settings" className="a-btn a-btn-secondary a-btn-sm">
            <Settings size={14} /> Package settings
          </Link>
        }
      />

      <p className="mb-4 rounded-lg border border-a-border bg-a-subtle px-4 py-3 text-[0.8125rem]">
        <b>How it works:</b> a student taps &ldquo;Unlock Premium&rdquo; and messages you on WhatsApp with their name, mobile number and email. Send them
        the payment details. When they have paid, search for them below and press <b>Unlock</b>: every premium chapter opens on their account.
      </p>

      {!pkg.enabled && (
        <p className="mb-4 rounded-lg border border-a-border bg-a-subtle px-4 py-3 text-[0.8125rem]">
          <b>Premium is off.</b> The whole website is free and students don&apos;t need accounts. Switch it on in{" "}
          <Link href="/admin/settings" className="underline">
            Settings → Premium package
          </Link>{" "}
          after setting the access date.
        </p>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Asked to unlock" value={fmt(stats.requested)} info="Tapped Unlock Premium and not unlocked yet. They're at the top of the list." href={href({ access: "free", payment: "all", page: "1" })} />
        <StatCard label="Unlocked" value={fmt(stats.active)} href={href({ access: "active", payment: "all", page: "1" })} />
        <StatCard label="Ended" value={fmt(stats.expired)} href={href({ access: "expired", payment: "all", page: "1" })} />
        <StatCard label="Locked again" value={fmt(stats.revoked)} href={href({ access: "revoked", payment: "all", page: "1" })} />
        <StatCard label="Paid in total" value={rupees(stats.revenue)} info="The package price for every student you unlocked." />
      </div>

      <form action="/admin/premium" role="search" className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="relative min-w-0">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-a-faint" />
          <input name="q" defaultValue={q} placeholder="Name, mobile number or email" aria-label="Search" className="a-input !pl-9" />
        </div>
        <select name="access" defaultValue={access} aria-label="Status" className="a-input">
          <option value="all">Every student</option>
          {ACCESS.slice(1).map((a) => (
            <option key={a} value={a}>
              {ACCESS_FILTER[a]}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="a-btn a-btn-secondary flex-1">Search</button>
          {filtered && (
            <Link href="/admin/premium" className="a-btn a-btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      <Card bodyClassName="">
        {error ? (
          <p className="px-5 py-8 text-center text-a-danger">
            {error.message.includes("admin_premium_list") ? "Run the Premium database update (migration 20261206000009_premium.sql) first." : error.message}
          </p>
        ) : rows.length === 0 ? (
          <EmptyState icon={Crown} title={filtered ? "No students match" : "No students yet"}>
            {filtered ? "Try their name, mobile number or email." : "Students appear here after they create an account."}
          </EmptyState>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Mobile</th>
                    <th>Status</th>
                    <th>Access until</th>
                    <th>Registered</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.user_id}>
                      <td>
                        <Link href={`/admin/premium/${r.user_id}`} className="group flex items-center gap-3">
                          <Avatar name={r.display_name} url={r.avatar_url} size={32} />
                          <span className="min-w-0">
                            <span className="block max-w-[200px] truncate font-medium text-a-fg group-hover:underline">{r.display_name}</span>
                            <span className="block max-w-[240px] truncate text-xs text-a-muted">{r.email ?? "No email"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-[0.8125rem]">{r.phone ? prettyPhone(r.phone) : <span className="text-a-faint">—</span>}</td>
                      <td>
                        <Row r={r} />
                      </td>
                      <td className="whitespace-nowrap text-[0.8125rem]">{r.expires_at ? lastDay(r.expires_at) : <span className="text-a-faint">—</span>}</td>
                      <td className="whitespace-nowrap text-a-muted">{shortDate(r.registered_at)}</td>
                      <td>
                        <Action r={r} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-a-border xl:hidden">
              {rows.map((r) => (
                <li key={r.user_id}>
                  <Link href={`/admin/premium/${r.user_id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-a-subtle">
                    <Avatar name={r.display_name} url={r.avatar_url} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.display_name}</span>
                      <span className="block truncate text-xs text-a-muted">
                        {r.phone ? prettyPhone(r.phone) : "No mobile"}
                        {r.email && ` · ${r.email}`}
                      </span>
                      <span className="mt-1.5 block">
                        <Row r={r} />
                      </span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-a-faint" />
                  </Link>
                </li>
              ))}
            </ul>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-a-border px-4 py-3 sm:px-5">
              <span className="text-xs text-a-muted">
                Showing {fmt(first)}–{fmt(first + rows.length - 1)} of {fmt(total)}
              </span>
              <div className="flex gap-2">
                {pageNum > 1 && (
                  <Link href={href({ page: String(pageNum - 1) })} className="a-btn a-btn-secondary a-btn-sm">
                    <ChevronLeft size={14} /> Previous
                  </Link>
                )}
                {pageNum < pages && (
                  <Link href={href({ page: String(pageNum + 1) })} className="a-btn a-btn-secondary a-btn-sm">
                    Next <ChevronRight size={14} />
                  </Link>
                )}
              </div>
            </footer>
          </>
        )}
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="WhatsApp quick replies" description="Copy these into WhatsApp, or save them as quick replies in WhatsApp Business.">
          <div className="space-y-3">
            <CopyBlock
              title="1. Payment details"
              text={paymentReply(pkg, lines.subjects, bank)}
              hint={hasBankDetails(bank) ? "Your bank details from Settings are filled in." : "Add your bank details in Settings → Bank details to fill them in here."}
            />
            <CopyBlock title="2. Unlocked" text={activationReply(pkg, lines.subjects, until, canonicalUrl("/").replace(/\/$/, ""))} hint="Each student's page has this message ready to send with one tap." />
          </div>
        </Card>
        <Card title="Change everyone's access date" description="If the exam dates change, move the last day for every unlocked student at once.">
          <BulkExpiryForm current={pkg.expires_on} />
        </Card>
      </div>
    </>
  );
}
