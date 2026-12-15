import Link from "@/components/ui/Link";
import { BookOpen, Clock, Lock } from "lucide-react";
import { PremiumOffer } from "@/components/premium/PremiumOffer";
import type { ChapterSummary } from "@/lib/catalog";
import { teacherWhatsAppLink } from "@/lib/config";
import { buildOffer } from "@/lib/premium-offer";
import type { Viewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";

/**
 * A locked page: what's waiting inside (left) and the StudyBuddy Premium offer to unlock it (right).
 * Used for locked chapters and for older past-paper map and picture questions.
 */
export async function LockedContent({
  viewer,
  title,
  children,
  backHref,
  backLabel,
}: {
  viewer: Viewer | null;
  title: string;
  children: React.ReactNode;
  backHref: string;
  backLabel: string;
}) {
  const settings = await getSettings();
  const offer = buildOffer(settings, viewer);
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_460px] gap-5 items-start max-w-[1040px] mx-auto">
      <div className="glass p-6 sm:p-8">
        <span className="grid place-items-center w-12 h-12 rounded-full bg-card-2 text-gold border border-gold">
          <Lock size={22} />
        </span>
        <h2 className="display text-2xl font-bold mt-4">{title}</h2>
        {children}
        <Link href={backHref} className="btn btn-ghost mt-6">
          <BookOpen size={16} /> {backLabel}
        </Link>
      </div>
      {offer ? (
        <div className="glass !p-0 overflow-hidden">
          {offer.waiting && (
            <p className="flex items-center gap-2 px-6 sm:px-8 pt-6 text-sm font-semibold text-gold">
              <Clock size={15} /> Waiting for your payment to be verified
            </p>
          )}
          <PremiumOffer offer={offer} freeHref={backHref} />
        </div>
      ) : (
        <div className="glass p-6 sm:p-8">
          <p className="font-bold">This isn&apos;t open for your account.</p>
          <p className="text-sm text-muted mt-2">
            <a href={teacherWhatsAppLink()} target="_blank" rel="noreferrer" className="text-lilac font-semibold underline underline-offset-2">
              Ask our tutor on WhatsApp
            </a>{" "}
            if you think it should be.
          </p>
          <Link href="/premium" className="btn btn-sm mt-4">
            Your Premium
          </Link>
        </div>
      )}
    </div>
  );
}

/** A locked chapter: what's inside, and the StudyBuddy Premium offer to unlock it. */
export async function LockedPanel({ chapter, viewer }: { chapter: ChapterSummary; viewer: Viewer | null }) {
  const subjectId = chapter.id.replace(/-\d{2}-\d{2}$/, "");
  const subjectHref = `/subjects/${subjectId}?grade=${chapter.grade}`;
  const hasFreeChapters = (await getSettings()).freeChapters[subjectId] !== 0;
  const pastPapers = chapter.counts.mcq + chapter.counts.structured;
  return (
    <LockedContent viewer={viewer} title="This chapter is part of StudyBuddy Premium" backHref={subjectHref} backLabel={hasFreeChapters ? "Back to the free chapters" : "Back to chapters"}>
      <p className="text-muted mt-3">
        Chapter {chapter.number} has {chapter.counts.flashcards} flashcards, {chapter.counts.quiz} quiz questions
        {pastPapers > 0 && <> and {pastPapers} past-paper questions</>} waiting for you.
      </p>
      {chapter.objectives.length > 0 && (
        <ul className="mt-5 space-y-1.5 text-sm text-muted">
          {chapter.objectives.slice(0, 4).map((o) => (
            <li key={o} className="flex gap-2">
              <span>•</span> {o}
            </li>
          ))}
        </ul>
      )}
    </LockedContent>
  );
}

/** The free years in words: "2023, 2024 and 2025". */
export function yearList(years: number[]) {
  const ys = [...years].sort((a, b) => a - b);
  return ys.length > 1 ? `${ys.slice(0, -1).join(", ")} and ${ys.at(-1)}` : String(ys[0] ?? "");
}
