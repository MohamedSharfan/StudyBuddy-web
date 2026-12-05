import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ActivateForm, CopyBlock, ExpiryForm, NoteForm, PaymentForm, RevokeForm } from "@/components/admin/PremiumForms";
import { Avatar, Badge, Card, EmptyState, PageHeader, shortDate } from "@/components/admin/ui";
import type { AdminPremiumEvent, AdminPremiumRow, AdminPurchase } from "@/lib/admin-types";
import { getSubject } from "@/lib/catalog";
import { ACCESS_LABEL, PAYMENT_LABEL, activationReply, lastDay, longDate, paymentReply, prettyPhone, rupees, waLink } from "@/lib/premium";
import { ACCESS_TONE, PAYMENT_TONE, describeEvent, lastDayInput } from "@/lib/premium-admin";
import { packageLines } from "@/lib/premium-offer";
import { canonicalUrl } from "@/lib/seo";
import { getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Premium · Student" };

export default async function AdminPremiumStudent({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(userId)) notFound();
  const supabase = await getDb();
  const settings = await getSettings();
  const pkg = settings.premium;

  const { data: profile } = await supabase.from("profiles").select("id, student_code").eq("id", userId).maybeSingle();
  if (!profile) notFound();
  const [{ data: list, error }, { data: detailRaw }] = await Promise.all([
    supabase.rpc("admin_premium_list", { p_search: profile.student_code, p_limit: 10, p_offset: 0 }),
    supabase.rpc("admin_premium_detail", { p_user: userId }),
  ]);
  if (error) return <p className="text-a-danger">{error.message}</p>;
  const r = ((list ?? []) as AdminPremiumRow[]).find((x) => x.user_id === userId);
  if (!r)
    return (
      <>
        <PageHeader title="Premium" back={{ href: "/admin/premium", label: "Premium" }} />
        <Card>
          <p className="text-sm">This account is an admin: admins can open every chapter without Premium.</p>
        </Card>
      </>
    );
  const detail = (detailRaw ?? { purchases: [], events: [] }) as { purchases: AdminPurchase[]; events: AdminPremiumEvent[] };
  const purchase = detail.purchases.find((p) => p.package_code === pkg.code) ?? null;
  const older = detail.purchases.filter((p) => p !== purchase);

  const lines = packageLines(pkg);
  const site = canonicalUrl("/").replace(/\/$/, "");
  const untilLabel = r.expires_at ? lastDay(r.expires_at) : longDate(pkg.expires_on);
  const phoneDigits = (r.phone ?? "").replace(/[^\d]/g, "");
  const activeNow = r.access_status === "active";
  const waActivated = phoneDigits ? waLink(phoneDigits, activationReply(pkg, lines.subjects, untilLabel, site)) : null;
  const waPayment = phoneDigits ? waLink(phoneDigits, paymentReply(pkg, lines.subjects)) : null;
  const subjects = (purchase?.subjects ?? pkg.subjects).map((id) => {
    const s = getSubject(id);
    return s ? `${s.name} (${s.medium})` : id;
  });

  return (
    <>
      <PageHeader title="Premium" back={{ href: "/admin/premium", label: "Premium" }} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-5 min-w-0">
          <section className="a-card p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar name={r.display_name} url={r.avatar_url} size={52} />
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-semibold">{r.display_name}</h2>
                <p className="mt-0.5 text-[0.8125rem] text-a-muted">
                  <span className="font-mono">{r.student_code}</span> · Registered {shortDate(r.registered_at)}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={PAYMENT_TONE[r.payment_status]}>Payment: {PAYMENT_LABEL[r.payment_status]}</Badge>
                  <Badge tone={ACCESS_TONE[r.access_status]}>Access: {ACCESS_LABEL[r.access_status]}</Badge>
                </div>
              </div>
              <Link href={`/admin/students/${r.user_id}`} className="a-btn a-btn-secondary a-btn-sm">
                Student profile
              </Link>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-a-border pt-4 sm:grid-cols-3">
              {[
                { l: "Mobile", v: r.phone ? prettyPhone(r.phone) : "—" },
                { l: "Email", v: r.email ?? "—" },
                { l: "Reference ID", v: r.reference ?? "Not asked yet", mono: true },
                { l: "Bank / payment reference", v: r.payment_reference ?? "—", mono: true },
                { l: "Package", v: `${purchase?.package_name ?? pkg.name} · ${rupees(purchase?.price ?? pkg.price)}` },
                { l: "Access until", v: untilLabel ?? "—" },
                { l: "Asked on", v: purchase ? shortDate(purchase.created_at, true) : "—" },
                { l: "WhatsApp step opened", v: r.whatsapp_opened_at ? shortDate(r.whatsapp_opened_at, true) : "—" },
                { l: "Activated", v: r.activated_at ? shortDate(r.activated_at, true) : "—" },
              ].map((x) => (
                <div key={x.l} className="min-w-0">
                  <dt className="text-xs text-a-muted">{x.l}</dt>
                  <dd className={`mt-0.5 truncate text-[0.8125rem] font-medium ${x.mono ? "font-mono" : ""}`} title={x.v}>
                    {x.v}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 border-t border-a-border pt-3 text-xs text-a-muted">Unlocks: {subjects.join(", ")} · Grade {(purchase?.grades ?? pkg.grades).join(" & ")}</p>
            {r.admin_notes && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-a-subtle p-3 text-[0.8125rem]">{r.admin_notes}</p>}
          </section>

          {(r.access_status === "free" || r.access_status === "revoked" || r.access_status === "expired") && (
            <Card
              title={r.access_status === "free" ? "Activate Premium" : "Activate again"}
              description="Check the receipt against the bank statement first. Activation marks the payment verified and unlocks every subject in the package."
            >
              <ActivateForm
                user={r.user_id}
                paymentRef={r.payment_reference}
                defaultExpiry={pkg.expires_on}
                again={r.access_status !== "free"}
              />
            </Card>
          )}

          {(activeNow || r.access_status === "expired") && (
            <Card title="Access date" description={activeNow ? `Access ends after ${lastDay(r.expires_at)}.` : `Access ended after ${lastDay(r.expires_at)}.`}>
              <ExpiryForm user={r.user_id} current={lastDayInput(r.expires_at)} />
            </Card>
          )}

          <Card title="Payment status" description="Track the payment while you check it. Changing it doesn't unlock anything: use Activate.">
            <PaymentForm user={r.user_id} status={r.payment_status} paymentRef={r.payment_reference} />
          </Card>

          {activeNow && (
            <Card title="Revoke" description="Locks the premium chapters again straight away. Progress, coins and badges stay.">
              <RevokeForm user={r.user_id} />
            </Card>
          )}
        </div>

        <div className="space-y-5 min-w-0">
          <Card title="WhatsApp">
            <div className="space-y-3">
              {phoneDigits ? (
                <div className="flex flex-wrap gap-2">
                  {waPayment && !activeNow && (
                    <a href={waPayment} target="_blank" rel="noreferrer" className="a-btn a-btn-secondary a-btn-sm">
                      <MessageCircle size={14} /> Send payment details
                    </a>
                  )}
                  {waActivated && activeNow && (
                    <a href={waActivated} target="_blank" rel="noreferrer" className="a-btn a-btn-primary a-btn-sm">
                      <MessageCircle size={14} /> Send activation message
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-[0.8125rem] text-a-muted">No mobile number yet.</p>
              )}
              {!activeNow && <CopyBlock title="Payment details" text={paymentReply(pkg, lines.subjects)} hint="Fill in the bank details in WhatsApp before sending." />}
              {activeNow && <CopyBlock title="Activated" text={activationReply(pkg, lines.subjects, untilLabel, site)} />}
            </div>
          </Card>

          <Card title="Notes">
            <NoteForm user={r.user_id} />
          </Card>

          <Card title="Audit log" bodyClassName="">
            {detail.events.length === 0 ? (
              <EmptyState title="Nothing yet" />
            ) : (
              <ol className="divide-y divide-a-border border-t border-a-border">
                {detail.events.map((e) => {
                  const d = describeEvent(e.action, e.details);
                  return (
                    <li key={e.id} className="px-4 py-3 sm:px-5">
                      <p className="text-[0.8125rem] font-medium">{d.title}</p>
                      {d.detail && <p className="text-xs text-a-muted">{d.detail}</p>}
                      {d.note && <p className="mt-1 whitespace-pre-wrap text-xs">“{d.note}”</p>}
                      <p className="mt-1 text-xs text-a-faint">
                        {shortDate(e.created_at, true)}
                        {e.admin ? ` · ${e.admin}` : " · student"}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          {older.length > 0 && (
            <Card title="Earlier packages">
              <ul className="space-y-1 text-[0.8125rem]">
                {older.map((p) => (
                  <li key={p.id}>
                    {p.package_name} · <span className="font-mono">{p.reference}</span> · {PAYMENT_LABEL[p.payment_status]} · {ACCESS_LABEL[p.access_status]}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
