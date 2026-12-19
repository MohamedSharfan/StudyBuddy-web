import Link from "@/components/ui/Link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, ChevronLeft, LogIn, MapPinned, MessageCircle } from "lucide-react";
import { FreeBanner } from "@/components/FreeOffer";
import { PremiumBanner } from "@/components/premium/PremiumBanner";
import { PremiumProvider } from "@/components/premium/PremiumProvider";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { catalog, schoolGrades, subjectSections } from "@/lib/catalog";
import { FREE_OFFER, MEDIUMS, teacherWhatsAppLink } from "@/lib/config";
import { OL_UPCOMING } from "@/lib/levels";
import { getMedium, studyHref } from "@/lib/prefs";
import { offerOpen, rupees } from "@/lib/premium";
import { buildOffer, packageLines } from "@/lib/premium-offer";
import { getPublicReviews } from "@/lib/reviews";
import { getSettings } from "@/lib/settings";
import { canonicalUrl } from "@/lib/seo";

const SHARE_TEXT = `Free Sri Lankan O/L Islam, History, Mathematics, Science and Tamil past papers, notes, flashcards, quizzes, a maths formula bank, a science revision bank and map-marking practice for Grade 10 and 11. ${FREE_OFFER}`;

// One entry per live subject (Islam, History, …), with its Tamil and English versions.
const LIVE = [...new Set(catalog.subjects.filter((s) => s.level === "O/L").map((s) => s.name))].map((name) => {
  const versions = catalog.subjects.filter((s) => s.level === "O/L" && s.name === name);
  return { name, icon: versions[0].icon ?? "book-open", maps: versions.some((v) => v.maps), versions };
});

// Also used for link previews when the site is shared on WhatsApp / Facebook.
export const metadata = {
  title: { absolute: "O/L Islam, History, Maths, Science & Tamil Past Papers, Notes & Quizzes in Sri Lanka | StudyBuddy" },
  description: SHARE_TEXT,
  alternates: { canonical: canonicalUrl("/") },
  openGraph: { type: "website", siteName: "StudyBuddy", title: "O/L Islam, History, Maths, Science & Tamil Past Papers, Notes & Quizzes | StudyBuddy", description: SHARE_TEXT, url: canonicalUrl("/"), locale: "en_LK", images: ["/studybuddy-logo.jpg"] },
  twitter: { card: "summary_large_image", title: "O/L Islam, History, Maths, Science & Tamil Past Papers, Notes & Quizzes | StudyBuddy", description: SHARE_TEXT, images: ["/studybuddy-logo.jpg"] },
};

/**
 * Start screen. Step 1: O/L. Step 2: Tamil or English medium.
 * Returning students who already picked a medium go straight to their subject.
 */
export default async function Start({ searchParams }: { searchParams: Promise<{ step?: string; change?: string }> }) {
  const { step, change } = await searchParams;
  const [medium, settings, reviews] = await Promise.all([getMedium(), getSettings(), getPublicReviews()]);
  if (medium && !change && !step) redirect(await studyHref());
  const premium = settings.premium.enabled;

  const pickMedium = step === "medium";

  const page = (
    <div className="min-h-dvh flex flex-col">
      <header className="flex items-center justify-between gap-3 px-4 h-16 max-w-[640px] w-full mx-auto">
        <Logo href="/?change=1" size={36} />
        <div className="flex items-center gap-2">
          <a href={teacherWhatsAppLink()} target="_blank" rel="noreferrer" className="btn btn-tutor btn-sm">
            <MessageCircle size={16} /> <span className="max-[23rem]:sr-only">Ask a tutor</span>
          </a>
          {premium && (
            <Link href="/login" className="btn btn-sm" aria-label="Sign in">
              <LogIn size={16} /> <span className="hidden sm:inline">Sign in</span>
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 px-4 pb-10 max-w-[640px] w-full mx-auto">
        <div className="mt-4 sm:mt-10">
          {!premium ? (
            <FreeBanner />
          ) : (
            offerOpen(settings.premium) && <PremiumBanner priceLabel={rupees(settings.premium.price)} subjects={packageLines(settings.premium).subjects} />
          )}
          <h1 className="display text-[1.9rem] sm:text-4xl font-bold leading-tight mt-5">
            {pickMedium ? "Choose your medium" : `${premium ? "" : "Free "}O/L Islam, History & Maths past papers, notes and quizzes`}
          </h1>
          <p className="text-muted mt-2">
            {pickMedium
              ? "Choose Tamil or English medium for Grade 10 and 11 notes, flashcards, quizzes, past papers and map practice."
              : "Study Sri Lankan Grade 10 and 11 Islam, History, Mathematics and Science with chapter-wise notes, flashcards, quizzes, past-paper questions from 2016–2025, a maths formula bank, a science revision bank and map-marking practice."}
          </p>
        </div>

        {pickMedium ? (
          <div className="mt-7 space-y-3">
            {MEDIUMS.map((m) => (
              // A plain link (not <Link>): /choose sets a cookie and redirects, which needs a full page request.
              <a key={m.code} href={`/choose?medium=${m.code}`} className="glass glass-hover flex items-center gap-4 p-5 min-h-[76px]">
                <span className="flex-1">
                  <span className="block text-lg font-bold">{m.name} medium</span>
                  <span className="block text-sm text-muted" lang={m.code}>
                    {m.label}
                  </span>
                </span>
                {medium?.code === m.code && <Check size={20} className="text-gold" />}
                <ArrowRight size={20} className="text-muted" />
              </a>
            ))}
            <Link href="/?change=1" className="inline-flex items-center gap-1 text-sm text-muted hover:text-white pt-2">
              <ChevronLeft size={16} /> Back
            </Link>
          </div>
        ) : (
          <div className="mt-7 space-y-3">
            <Link href="/?step=medium" className="glass glass-hover flex items-center gap-4 p-5 min-h-[76px]">
              <span className="flex-1">
                <span className="block text-lg font-bold">O/L</span>
                <span className="block text-sm text-muted">Grade 10 &amp; 11</span>
              </span>
              <ArrowRight size={20} className="text-muted" />
            </Link>
          </div>
        )}

        <section className="mt-10">
          <h2 className="text-sm font-semibold text-muted">O/L subjects</h2>
          <div className="grid grid-cols-2 min-[26rem]:grid-cols-3 gap-2.5 mt-3">
            {LIVE.map((s) => (
              <div key={s.name} className="rounded-xl border border-gold p-3">
                <Icon name={s.icon} size={18} className="text-gold" />
                <p className="font-semibold text-sm mt-1.5">{s.name}</p>
                <p className="text-xs text-gold">Available</p>
              </div>
            ))}
            {OL_UPCOMING.map((s) => (
              <div key={s.name} className="rounded-xl border border-line p-3">
                <Icon name={s.icon} size={18} className="text-muted" />
                <p className="font-semibold text-sm mt-1.5">{s.name}</p>
                <p className="text-xs text-muted">Coming soon</p>
              </div>
            ))}
          </div>
        </section>

        <ReviewsSection data={reviews} className="mt-10" />

        {LIVE.map((subject) => (
          <section key={subject.name} className="mt-6 glass p-5 sm:p-6 [&_.chip]:!whitespace-normal [&_.chip]:text-center">
            <h2 className="display text-xl font-bold">Browse O/L {subject.name} by {subject.versions.some((v) => schoolGrades(v).length) ? "grade and medium" : "section"}</h2>
            <div className="grid min-[26rem]:grid-cols-2 gap-2 mt-4">
              {[10, 11].flatMap((grade) =>
                subject.versions.filter((v) => schoolGrades(v).includes(grade)).map((v) => (
                  <Link key={`${grade}-${v.id}`} href={`/subjects/${v.id}?grade=${grade}`} className="chip justify-center hover:!text-white">
                    Grade {grade} · {v.medium} medium
                  </Link>
                )),
              )}
            </div>
            {subject.versions.some((v) => subjectSections(v).length) && (
              <div className="grid min-[26rem]:grid-cols-2 gap-2 mt-2">
                {subject.versions.flatMap((v) =>
                  subjectSections(v).map((sec) => (
                    <Link key={`${v.id}-${sec.id}`} href={`/subjects/${v.id}?grade=${sec.grade}`} className="chip justify-center !text-gold !border-gold/40 hover:!text-white">
                      {sec.name} · {sec.count} {sec.unit.toLowerCase()}s
                    </Link>
                  )),
                )}
              </div>
            )}
            {subject.maps && (
              <div className="grid min-[26rem]:grid-cols-2 gap-2 mt-2">
                {subject.versions.map((v) => (
                  <Link key={v.id} href={`/subjects/${v.id}/maps`} className="chip justify-center !text-gold !border-gold/40 hover:!text-white">
                    <MapPinned size={14} /> Map practice · {v.medium}
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </main>
    </div>
  );
  return premium ? (
    <PremiumProvider launch={{ accounts: true, signedIn: false }} offer={buildOffer(settings, null)}>
      {page}
    </PremiumProvider>
  ) : page;
}
