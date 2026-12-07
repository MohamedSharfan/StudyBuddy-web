import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { BookOpen, CalendarCheck, CheckCircle2, Clock, Crown, Heart, MessageCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { CleanUrl } from "@/components/premium/CleanUrl";
import { PremiumOffer } from "@/components/premium/PremiumOffer";
import { lastDay, longDate, premiumMessage, premiumState, prettyPhone, rupees, waLink, whatsappNumber, type PurchaseStatus } from "@/lib/premium";
import { buildOffer, packageLines } from "@/lib/premium-offer";
import { getDb, getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "StudyBuddy Premium" };

function Card({ children }: { children: React.ReactNode }) {
  return <div className="glass p-6 sm:p-8">{children}</div>;
}

export default async function PremiumPage({ searchParams }: { searchParams: Promise<{ start?: string }> }) {
  const { start } = await searchParams;
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  const pkg = settings.premium;
  const lines = packageLines(pkg);

  if (!pkg.enabled)
    return (
      <div className="max-w-[560px] mx-auto">
        <Card>
          <h1 className="display text-2xl font-bold">Everything is free right now</h1>
          <p className="text-muted mt-2">Every chapter of every subject is open. Enjoy learning!</p>
          <Link href="/subjects" className="btn btn-gold mt-5">
            <BookOpen size={17} /> Start learning
          </Link>
        </Card>
      </div>
    );

  if (viewer?.isAdmin)
    return (
      <div className="max-w-[560px] mx-auto">
        <Card>
          <h1 className="display text-2xl font-bold">You&apos;re an admin</h1>
          <p className="text-muted mt-2">Admins can open every chapter. Students&apos; Premium is managed in the admin panel.</p>
          <Link href="/admin/premium" className="btn btn-gold mt-5">
            Premium management
          </Link>
        </Card>
      </div>
    );

  let purchase: PurchaseStatus | null = viewer?.purchases.find((p) => p.package_code === pkg.code) ?? null;
  let phone = "";
  let startError = "";

  // After signing in from "Unlock Premium": record the request and show the WhatsApp step.
  if (viewer && start) {
    const supabase = await getDb();
    const { data: priv } = await supabase.from("student_private").select("phone").eq("user_id", viewer.userId).maybeSingle();
    if (!viewer.profile?.onboarded || !priv?.phone) redirect(`/onboarding?next=${encodeURIComponent("/premium?start=1")}`);
    const state = premiumState(purchase);
    if (state === "none" || state === "waiting") {
      const { data, error } = await supabase.rpc("premium_start");
      if (error) startError = error.message;
      else {
        const r = data as { reference: string; package_name: string; price: number; payment_status: PurchaseStatus["payment_status"]; access_status: PurchaseStatus["access_status"]; expires_at: string | null; phone: string };
        purchase = { reference: r.reference, package_code: pkg.code, package_name: r.package_name, price: r.price, payment_status: r.payment_status, access_status: r.access_status, activated_at: null, expires_at: r.expires_at };
        phone = r.phone;
      }
    }
  }

  const state = premiumState(purchase);
  const offer = buildOffer(settings, viewer);

  // Guests and students who haven't asked yet: the offer.
  if (!viewer || state === "none")
    return (
      <div className="max-w-[520px] mx-auto">
        {start && <CleanUrl to="/premium" />}
        {startError && <p className="mb-4 rounded-xl bg-card-2 border border-lilac px-4 py-3 text-sm">{startError}</p>}
        {offer && (
          <div className="glass !p-0 overflow-hidden">
            <PremiumOffer offer={offer} freeHref="/subjects" />
          </div>
        )}
      </div>
    );

  if (state === "waiting") {
    if (!phone) {
      const supabase = await getDb();
      const { data: priv } = await supabase.from("student_private").select("phone").eq("user_id", viewer.userId).maybeSingle();
      phone = priv?.phone ?? "";
    }
    const message = premiumMessage(pkg, { name: viewer.profile?.display_name ?? "", phone: prettyPhone(phone), email: viewer.email });
    const wa = waLink(whatsappNumber(settings.contact.whatsapp), message);
    const paid = purchase!.payment_status === "pending" || purchase!.payment_status === "verified";
    const until = longDate(pkg.expires_on);
    const steps = [
      ["Message our tutor on WhatsApp", "Your name, mobile number and email are already in the message."],
      [`Pay ${rupees(pkg.price)}`, "The tutor sends you the payment details on WhatsApp."],
      ["Start studying", "The tutor unlocks every chapter on your account, usually the same day."],
    ];
    return (
      <div className="max-w-[560px] mx-auto space-y-4">
        {start && <CleanUrl to="/premium" />}
        <Card>
          <p className="flex items-center gap-2 text-gold font-bold text-sm">
            <Crown size={16} /> {pkg.name} · {rupees(pkg.price)}
          </p>
          <h1 className="display text-2xl sm:text-[1.7rem] font-bold mt-2">Unlock every chapter</h1>
          <p className="text-muted mt-2">
            {lines.subjects}
            {until && <> · until {until}</>}
          </p>

          {paid ? (
            <p className="mt-5 flex items-start gap-2 rounded-xl border border-gold/50 bg-card-2 p-3 text-sm">
              <Clock size={16} className="text-gold mt-0.5 flex-none" /> We&apos;ve got your payment. The tutor will unlock your chapters soon.
            </p>
          ) : purchase!.payment_status === "rejected" ? (
            <p className="mt-5 rounded-xl border border-lilac bg-card-2 p-3 text-sm">
              We couldn&apos;t confirm your last payment. Please message the tutor on WhatsApp so we can help.
            </p>
          ) : null}

          <ol className="mt-6 space-y-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid place-items-center w-8 h-8 rounded-full flex-none bg-gold/10 border border-gold/50 text-gold font-bold text-sm">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-bold">{title}</span>
                  <span className="block text-sm text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ol>

          <a href={wa} target="_blank" rel="noreferrer" className="btn btn-gold w-full mt-7 !min-h-[52px] !text-base">
            <MessageCircle size={19} /> Message the tutor on WhatsApp
          </a>
          <a href="/premium" className="btn w-full mt-3">
            <RefreshCw size={17} /> I&apos;ve paid: check if I&apos;m unlocked
          </a>
          <Link href="/subjects" className="btn btn-ghost w-full mt-3">
            Keep studying the free chapters
          </Link>

          <details className="mt-5 text-sm">
            <summary className="cursor-pointer text-muted hover:text-white">See the message</summary>
            <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-line bg-bg-2 p-4 text-sm text-muted font-sans">{message}</pre>
          </details>
        </Card>
        <p className="text-center text-xs text-muted px-4">
          Payment details are only sent to you on WhatsApp by our tutor. StudyBuddy never asks for bank or card details on this website.
        </p>
      </div>
    );
  }

  if (state === "active")
    return (
      <div className="max-w-[560px] mx-auto">
        <Card>
          <span className="grid place-items-center w-14 h-14 rounded-full bg-gold text-bg">
            <CheckCircle2 size={28} />
          </span>
          <h1 className="display text-2xl sm:text-[1.7rem] font-bold mt-4">{pkg.name} is active</h1>
          <p className="text-muted mt-2">You have complete access to {lines.subjects}.</p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-card-2 border border-line px-3 py-1 text-sm font-semibold">
            <CalendarCheck size={15} className="text-gold" /> Access until {lastDay(purchase!.expires_at)}
          </p>
          <Link href="/subjects" className="btn btn-gold w-full mt-6">
            Start Learning
          </Link>
        </Card>
      </div>
    );

  if (state === "expired")
    return (
      <div className="max-w-[560px] mx-auto">
        <Card>
          <span className="grid place-items-center w-14 h-14 rounded-full bg-card-2 text-gold border border-gold">
            <Heart size={26} />
          </span>
          <h1 className="display text-2xl sm:text-[1.7rem] font-bold mt-4">Your Premium Access Has Ended</h1>
          <p className="mt-3">Thank you for learning with StudyBuddy!</p>
          <p className="text-muted mt-2">You can continue accessing our free learning materials.</p>
          <p className="text-muted mt-2">Stay connected for future learning packages.</p>
          <p className="text-sm text-muted mt-3">Your progress is saved.</p>
          <Link href="/subjects" className="btn w-full mt-6">
            Continue Learning
          </Link>
        </Card>
      </div>
    );

  // Revoked
  return (
    <div className="max-w-[560px] mx-auto">
      <Card>
        <span className="grid place-items-center w-14 h-14 rounded-full bg-card-2 text-lilac border border-line">
          <ShieldAlert size={26} />
        </span>
        <h1 className="display text-2xl font-bold mt-4">Your Premium access is not active</h1>
        <p className="text-muted mt-2">Please message our tutor on WhatsApp if you have any questions. You can keep using the free chapters.</p>
        <a href={`https://wa.me/${whatsappNumber(settings.contact.whatsapp)}`} target="_blank" rel="noreferrer" className="btn w-full mt-6">
          <MessageCircle size={18} /> Message us on WhatsApp
        </a>
        <Link href="/subjects" className="btn btn-ghost w-full mt-3">
          Continue Learning for Free
        </Link>
      </Card>
    </div>
  );
}
