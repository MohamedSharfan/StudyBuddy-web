import Link from "next/link";
import { Lock } from "lucide-react";
import { FreeOffer } from "@/components/FreeOffer";
import { Icon } from "@/components/ui/Icon";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { formulaNames, subjectTotals, subjectsFor, subjectsForLevel } from "@/lib/catalog";
import { LOGIN_ENABLED, MEDIUMS } from "@/lib/config";
import { AL_STREAMS, OL_UPCOMING, getStream, levelLabel } from "@/lib/levels";
import { getMedium } from "@/lib/prefs";
import { subjectProgress } from "@/lib/progress";
import { canonicalUrl } from "@/lib/seo";
import { completionSet, getViewer, hasSubjectAccess } from "@/lib/session";

export const metadata = {
  title: "O/L Subjects · Islam, History, Mathematics & Science · Grade 10 & 11",
  description: "Browse free Sri Lankan O/L Islam, History, Mathematics and Science for Grade 10 and 11, with chapter-wise notes, flashcards, quizzes, past papers, a maths formula bank, a science revision bank and map-marking practice.",
  alternates: { canonical: canonicalUrl("/subjects") },
};

export default async function Subjects() {
  const [viewer, medium] = await Promise.all([getViewer(), getMedium()]);
  // Free launch: no accounts, so use the medium picked on the start screen.
  const p = LOGIN_ENABLED ? viewer?.profile : { education_level: "O/L", stream: null, medium: medium?.name, grade: 10 };
  const done = completionSet(viewer);
  const subjects = subjectsFor(p);
  const otherMediums = subjectsForLevel(p).filter((s) => !subjects.includes(s));
  const isAL = p?.education_level === "A/L";
  // Subjects that are live in another medium but not in this one yet (e.g. a new subject that only has its English medium so far) are coming soon too.
  const notInMedium = [...new Set(otherMediums.map((s) => s.name))]
    .filter((name) => medium && !subjects.some((s) => s.name === name))
    .map((name) => ({ name: `${name} · ${medium!.name} medium`, icon: otherMediums.find((s) => s.name === name)?.icon ?? "book-open" }));
  const comingSoon = isAL ? (getStream(p?.stream)?.subjects ?? []) : [...notInMedium, ...OL_UPCOMING];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display text-3xl font-bold">Subjects</h1>
        <p className="text-muted mt-1">
          {LOGIN_ENABLED && viewer?.profile ? levelLabel(viewer.profile) : `O/L · Grade 10 & 11${medium ? ` · ${medium.name} medium` : ""}`}
        </p>
      </div>

      <div className="space-y-2">
        <FreeOffer />
      </div>

      {subjects.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {subjects.map((s) => {
            const t = subjectTotals(s.id);
            const prog = subjectProgress(s, done);
            const access = hasSubjectAccess(viewer, s.id);
            return (
              <Link key={s.id} href={`/subjects/${s.id}`} className="glass glass-hover p-5">
                <div className="flex items-start gap-4">
                  <ProgressRing value={prog.percent} size={72}>
                    <Icon name={s.icon ?? "book-open"} size={26} ringSize={72 - 14} className="text-lilac" />
                  </ProgressRing>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-bold">
                      {s.name} {s.nameLocal && <span className="text-muted font-normal text-base">{s.nameLocal}</span>}
                    </h2>
                    <p className="text-sm text-muted">{s.tagline}</p>
                    <p className="text-sm text-muted mt-2">
                      {t.chapters} chapters · {t.quiz} quiz questions
                      {t.mcq + t.structured > 0 && ` · ${t.mcq + t.structured} past-paper questions`}
                      {s.maps && " · map practice"}
                      {s.formulas && ` · ${formulaNames(s).label.toLowerCase()}`}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  {LOGIN_ENABLED ? (
                    <span>
                      <b>{prog.percent}%</b> <span className="text-muted">complete</span>
                    </span>
                  ) : (
                    <span className="font-semibold text-gold">Start studying →</span>
                  )}
                  {!LOGIN_ENABLED ? (
                    <span className="chip !text-gold !border-gold">Free</span>
                  ) : access ? (
                    <span className="chip !text-gold !border-gold">Unlocked</span>
                  ) : (
                    <span className="chip !text-gold !border-gold/40">
                      <Lock size={12} /> Chapter 1 free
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

      {otherMediums.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted mb-3">Also available in another medium</h2>
          <div className="flex flex-wrap gap-2">
            {otherMediums.map((s) => (
              <a
                key={s.id}
                href={LOGIN_ENABLED ? `/subjects/${s.id}` : `/choose?medium=${MEDIUMS.find((m) => m.name === s.medium)?.code ?? ""}&subject=${encodeURIComponent(s.name)}`}
                className="chip hover:!text-white"
              >
                <Icon name={s.icon ?? "book-open"} size={13} /> {s.name} · {s.medium} medium
              </a>
            ))}
          </div>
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
    </div>
  );
}
