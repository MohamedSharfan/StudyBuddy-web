import Link from "@/components/ui/Link";
import { Lock } from "lucide-react";
import { FreeOffer } from "@/components/FreeOffer";
import { TamilNotesStatus } from "@/components/tamil/TamilNotesStatus";
import { Icon } from "@/components/ui/Icon";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { formulaNames, schoolGrades, subjectGroups, subjectTotals } from "@/lib/catalog";
import { AL_ENABLED, MEDIUMS } from "@/lib/config";
import { AL_STREAMS, OL_UPCOMING, getStream, levelLabel } from "@/lib/levels";
import { getMedium } from "@/lib/prefs";
import { subjectProgress } from "@/lib/progress";
import { getPublicReviews } from "@/lib/reviews";
import { canonicalUrl } from "@/lib/seo";
import { ALL_FREE } from "@/lib/premium";
import { completionSet, getViewer, subjectAccess } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = {
  title: "O/L Subjects · Islam, History, Mathematics & Science · Grade 10 & 11",
  description: "Browse free Sri Lankan O/L Islam, History, Mathematics and Science for Grade 10 and 11, with chapter-wise notes, flashcards, quizzes, past papers, a maths formula bank, a science revision bank and map-marking practice.",
  alternates: { canonical: canonicalUrl("/subjects") },
};

export default async function Subjects() {
  const [viewer, medium, settings, reviews] = await Promise.all([getViewer(), getMedium(), getSettings(), getPublicReviews()]);
  // Signed-in students (Premium on) see their own level; everyone else sees O/L.
  const tracked = settings.premium.enabled && Boolean(viewer?.profile);
  const p = tracked ? viewer?.profile : { education_level: "O/L", stream: null, medium: medium?.name, grade: 10 };
  const done = completionSet(viewer);
  // Every subject once, whatever the medium: the card opens it in the student's medium when there is one,
  // and the subject page has the Tamil / English switch.
  const groups = subjectGroups(p, p?.medium);
  const isAL = AL_ENABLED && p?.education_level === "A/L";
  // A/L students use the O/L lessons until A/L opens.
  const alWaiting = !AL_ENABLED && tracked && p?.education_level === "A/L";
  const comingSoon = isAL ? (getStream(p?.stream)?.subjects ?? []) : OL_UPCOMING;
  const cards = await Promise.all(groups.map(async (g) => ({ ...g, access: await subjectAccess(viewer, g.main.id) })));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-3xl font-bold">Subjects</h1>
        <p className="text-muted mt-1">{AL_ENABLED && tracked && viewer?.profile ? levelLabel(viewer.profile) : "O/L · Grade 10 & 11 · Tamil & English medium"}</p>
      </div>

      {alWaiting && (
        <p className="glass !border-gold/50 px-4 py-3 text-sm">
          <b>A/L lessons are on the way.</b> <span className="text-muted">Until then you can use every O/L lesson.</span>
        </p>
      )}

      <div className="space-y-2">
        <FreeOffer />
      </div>

      {cards.length > 0 ? (
        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
          {cards.map(({ name, main: s, versions, access }) => {
            const t = subjectTotals(s.id);
            const prog = subjectProgress(s, done);
            return (
              <Link key={name} href={`/subjects/${s.id}`} className="glass glass-hover p-4 sm:p-5 flex flex-col">
                <div className="flex items-start gap-3.5 sm:gap-4">
                  <ProgressRing value={prog.percent} size={64}>
                    <Icon name={s.icon ?? "book-open"} size={24} ringSize={64 - 14} className="text-lilac" />
                  </ProgressRing>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg sm:text-xl font-bold">{name}</h2>
                    <TamilNotesStatus subjectId={s.id} />
                    <p className="text-sm text-muted">
                      {s.level} · Grade {schoolGrades(s).join(" & ")}
                    </p>
                    <p className="text-sm text-muted mt-2">
                      {t.chapters} chapters · {t.quiz} quiz questions
                      {t.mcq + t.structured > 0 && ` · ${t.mcq + t.structured} past-paper questions`}
                      {s.maps && " · map practice"}
                      {s.formulas && ` · ${formulaNames(s).label.toLowerCase()}`}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1.5" aria-label="Mediums">
                  {/* Tamil (the language) is for every medium but taught only in Tamil: one chip, no "English · soon". */}
                  {s.oneMedium && <span className="chip !text-xs !text-white">In {s.medium} · all mediums</span>}
                  {!s.oneMedium && MEDIUMS.map((m) => {
                    const has = versions.some((v) => v.medium === m.name);
                    return (
                      <span key={m.code} className={`chip !text-xs ${has ? "!text-white" : "!text-faint !border-dashed"}`}>
                        {m.name}
                        {!has && " · soon"}
                      </span>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                  {tracked ? (
                    <span>
                      <b>{prog.percent}%</b> <span className="text-muted">complete</span>
                    </span>
                  ) : (
                    <span className="font-semibold text-gold">Start studying →</span>
                  )}
                  {!access.premium || access.free >= ALL_FREE ? (
                    <span className="chip !text-gold !border-gold">Free</span>
                  ) : access.all ? (
                    <span className="chip !text-gold !border-gold">Unlocked</span>
                  ) : (
                    <span className="chip !text-gold !border-gold/40">
                      <Lock size={12} /> {access.free === 0 ? "Premium" : access.free === 1 ? "Chapter 1 free" : `${access.free} chapters free`}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="glass p-6">
          <p className="font-bold">Your subjects are coming soon</p>
          <p className="text-sm text-muted mt-1">We&apos;re launching O/L first. These will open here as soon as they&apos;re ready.</p>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-muted mb-3">Coming soon</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {comingSoon.map((s) => (
            <div key={s.name} className="rounded-xl border border-line p-4">
              <Icon name={s.icon} size={20} className="text-muted" />
              <p className="font-semibold mt-2">{s.name}</p>
            </div>
          ))}
        </div>
      </div>

      {!isAL && (
        <div>
          <h2 className="text-sm font-semibold text-muted mb-3">A/L · Grade 12 &amp; 13 · coming soon</h2>
          <div className="glass divide-y divide-line">
            {AL_STREAMS.map((st) => (
              <div key={st.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-semibold">{st.name}</span>
                <Lock size={14} className="text-faint" />
              </div>
            ))}
          </div>
        </div>
      )}

      <ReviewsSection data={reviews} className="pt-2" />
    </div>
  );
}
