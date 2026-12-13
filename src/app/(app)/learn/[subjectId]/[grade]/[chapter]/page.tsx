import Link from "@/components/ui/Link";
import { BookOpen, Brain, Check, ChevronRight, Images, Layers, ListChecks, Lock, MapPinned, ScrollText, Sigma } from "lucide-react";
import { LockedPanel } from "@/components/LockedPanel";
import { ExamRadar } from "@/components/ExamRadar";
import { ExamWishes } from "@/components/ExamWishes";
import { chapterHref, countsFor, formulaNames, getChapterSummary, hasPastPapers, subjectVersions } from "@/lib/catalog";
import { mapSetsForChapter } from "@/lib/maps/sets";
import { resolveChapter, type ChapterParams } from "@/lib/chapter";
import { REWARDS_ENABLED } from "@/lib/config";
import { examPhase, isExamSubject } from "@/lib/exam-wishes";
import { REWARDS } from "@/lib/gamification";

export default async function ChapterHub({ params }: { params: ChapterParams }) {
  const { subject, summary: c, viewer, access, open, steps, pathway } = await resolveChapter(params);
  if (!open) return <LockedPanel chapter={c} viewer={viewer} />;
  const tracked = access.premium && Boolean(viewer);

  const n = countsFor(c, pathway?.id);
  const doors = [
    { slug: "notes", t: "Notes", sub: `${n.minutes} min read`, icon: BookOpen, coins: REWARDS.lesson },
    { slug: "flashcards", t: "Flashcards", sub: `${n.flashcards} cards`, icon: Layers, coins: REWARDS.flashcards },
    { slug: "quiz", t: "Quiz", sub: `${n.quiz} questions · pass with 80%`, icon: Brain, coins: REWARDS.quiz },
    {
      slug: "past-papers",
      t: "Past papers",
      sub: pathway ? `${c.counts.structured} questions with official answers` : `${c.counts.mcq} MCQ · ${c.counts.structured} structured`,
      icon: ScrollText,
      coins: REWARDS.pastpaper,
    },
  ].filter((d) => d.slug !== "past-papers" || hasPastPapers(c));
  const formulas = subject.formulas && !subject.revisionIncludesBank ? n.formulas ?? 0 : 0;
  const maps = subject.maps ? mapSetsForChapter(c.grade, c.number) : [];
  const en = subject.lang === "en";
  const pictureCount = subject.pictures ? c.counts.pictures ?? 0 : 0;
  const paperPictures = subject.pictures ? c.counts.paperPictures ?? 0 : 0;
  // Same exam in every medium: without past papers here, show how often the other medium's chapter was asked.
  const years = hasPastPapers(c)
    ? c.years
    : subjectVersions(subject)
        .map((v) => getChapterSummary(v.id, c.grade, c.number))
        .find((x) => x && hasPastPapers(x))?.years;
  const firstOpen = steps.findIndex((s) => !s);
  // Islam exam wishes: opens by itself once (the banner to see it again is on the subject page).
  const wishes = isExamSubject(subject.id) ? examPhase() : null;

  return (
    <div className="space-y-6">
      {wishes && <ExamWishes initialPhase={wishes} />}
      <ol className="grid sm:grid-cols-2 gap-3">
        {doors.map((d, i) => {
          const done = steps[i];
          const I = d.icon;
          return (
            <li key={d.slug}>
              <Link
                href={chapterHref(subject.id, c.grade, c.number, d.slug)}
                className={`glass glass-hover flex items-center gap-4 p-4 ${i === firstOpen ? "!border-gold/60" : ""}`}
              >
                <span className={`grid place-items-center w-11 h-11 rounded-xl flex-none ${done ? "bg-gold text-bg" : "bg-card-2"}`}>
                  {done ? <Check size={20} strokeWidth={3} /> : <I size={20} />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold">
                    {i + 1}. {d.t}
                  </span>
                  <span className="block text-sm text-muted">{d.sub}</span>
                </span>
                <span className="text-sm font-semibold flex-none">
                  {done ? (
                    <span className="text-gold">Done</span>
                  ) : i === firstOpen ? (
                    <span className="text-gold">Start here</span>
                  ) : tracked && REWARDS_ENABLED ? (
                    <span className="text-muted flex items-center gap-1.5">
                      <span className="coin" /> +{d.coins}
                    </span>
                  ) : (
                    <ChevronRight size={18} className="text-muted" />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
        {subject.quickRevision && (
          <li>
            <Link href={chapterHref(subject.id, c.grade, c.number, "revision")} className="glass glass-hover flex items-center gap-4 p-4">
              <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-card-2 text-gold">
                <ListChecks size={20} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{en ? "Quick revision" : "விரைவு மீட்டல்"}</span>
                <span className="block text-sm text-muted">
                  {en ? "Key points, rules, formulas, common mistakes and past-paper questions on one page" : "முக்கிய குறிப்புகள், விதிகள், சூத்திரங்கள், பொதுவான தவறுகள், கடந்தகால வினாக்கள் ஒரே பக்கத்தில்"}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted flex-none" />
            </Link>
          </li>
        )}
        {formulas > 0 && (
          <li>
            <Link href={chapterHref(subject.id, c.grade, c.number, "formulas")} className="glass glass-hover flex items-center gap-4 p-4">
              <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-card-2 text-gold">
                <Sigma size={20} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{formulaNames(subject).label}</span>
                <span className="block text-sm text-muted">
                  {subject.formulaLabel
                    ? `${formulas} formulae, definitions, units and diagrams to revise`
                    : `${formulas} ${formulas === 1 ? "formula" : "formulas"}, rules and examples`}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted flex-none" />
            </Link>
          </li>
        )}
        {pictureCount + paperPictures > 0 && (
          <li>
            <Link href={chapterHref(subject.id, c.grade, c.number, "pictures")} className="glass glass-hover flex items-center gap-4 p-4">
              <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-card-2 text-gold">
                <Images size={20} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{en ? "Picture questions" : "படம் சார்ந்த வினாக்கள்"}</span>
                <span className="block text-sm text-muted">
                  {en
                    ? `${pictureCount} textbook pictures${paperPictures ? ` · ${paperPictures} from past papers` : ""}`
                    : `${pictureCount} பாடநூல் படங்கள்${paperPictures ? ` · கடந்தகால வினாத்தாள்களில் ${paperPictures}` : ""}`}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted flex-none" />
            </Link>
          </li>
        )}
        {maps.length > 0 && (
          <li>
            <Link href={chapterHref(subject.id, c.grade, c.number, "map")} className="glass glass-hover flex items-center gap-4 p-4">
              <span className="grid place-items-center w-11 h-11 rounded-xl flex-none bg-card-2 text-gold">
                <MapPinned size={20} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold">{en ? "Map practice" : "தேசப்படப் பயிற்சி"}</span>
                <span className="block text-sm text-muted">
                  {en ? `${maps.length} ${maps.length === 1 ? "map" : "maps"} · tap the places` : `${maps.length} தேசப்படம் · இடங்களைத் தொட்டுக் குறியுங்கள்`}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted flex-none" />
            </Link>
          </li>
        )}
      </ol>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="glass p-6">
          <h3 className="font-bold">In this chapter you&apos;ll learn</h3>
          <ul className="mt-4 space-y-2.5">
            {c.objectives.map((o) => (
              <li key={o} className="flex gap-3 text-[0.95rem]">
                <span className="text-muted">•</span> {o}
              </li>
            ))}
          </ul>
          {access.premium && !viewer && (
            <p className="mt-5 text-sm rounded-xl border border-line p-3">
              <Lock size={13} className="inline -mt-0.5 mr-1 text-gold" />
              <Link href="/login" className="font-bold text-lilac underline">
                Sign in
              </Link>{" "}
              to save your progress.
            </p>
          )}
        </div>
        {years && <ExamRadar years={years} />}
      </div>
    </div>
  );
}
