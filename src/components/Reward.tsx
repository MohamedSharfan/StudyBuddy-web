"use client";

import { useCallback, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/ui/Link";
import confetti from "canvas-confetti";
import { Award, Flame } from "lucide-react";
import { awardActivity, type AwardResult } from "@/app/actions";
import { useLaunch } from "@/components/premium/PremiumProvider";
import { RANKS_ENABLED, REWARDS_ENABLED } from "@/lib/config";
import { BADGES, type CompletionKind } from "@/lib/gamification";
import { Panda } from "@/components/ui/Panda";

export function burst() {
  const colors = ["#fbbf24", "#a855f7", "#c4b5fd", "#7c3aed", "#ffffff"];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: 50, spread: 110, origin: { y: 0.55 }, colors, scalar: 0.8, disableForReducedMotion: true }), 220);
}

const TITLES: Record<CompletionKind, string> = {
  lesson: "Lesson complete!",
  flashcards: "Flashcards cleared!",
  quiz: "Quiz passed!",
  pastpaper: "Past papers done!",
};

export function useAward(kind: CompletionKind, itemId: string) {
  const [result, setResult] = useState<AwardResult | null>(null);
  const [pending, start] = useTransition();
  const { accounts, signedIn } = useLaunch();
  const tracked = accounts && signedIn;
  const claim = useCallback(
    (answers?: Record<number, string>) =>
      new Promise<AwardResult>((resolve) => {
        // Not signed in (or accounts off): nothing is saved to an account, so finish locally without a server call or popup.
        if (!tracked) return resolve({ ok: true, passed: true });
        start(async () => {
          const r = await awardActivity(kind, itemId, answers);
          setResult(r);
          if (r.ok && r.passed && r.coinsAwarded) burst();
          resolve(r);
        });
      }),
    [kind, itemId, tracked],
  );
  return { result, pending, claim, clear: () => setResult(null) };
}

export function RewardModal({ kind, result, onClose, nextHref, nextLabel }: { kind: CompletionKind; result: AwardResult | null; onClose: () => void; nextHref?: string; nextLabel?: string }) {
  if (!result) return null;
  const badges = REWARDS_ENABLED ? BADGES.filter((b) => result.newBadges?.includes(b.code) && (RANKS_ENABLED || b.code !== "gold_rank")) : [];
  let title = TITLES[kind];
  let body: React.ReactNode = null;

  if (!result.ok && result.needsLogin) {
    title = "Nice work!";
    body = <p className="text-muted">Sign in to save your progress.</p>;
  } else if (!result.ok) {
    title = "Couldn't save";
    body = <p className="text-muted">{result.error}</p>;
  } else if (!result.passed) {
    title = "Almost there!";
    body = (
      <p className="text-muted">
        You scored <b className="text-white">{result.score}%</b> ({result.correct}/{result.total}). Score 80% or higher to pass.
      </p>
    );
  } else if (result.already) {
    body = (
      <p className="text-muted">
        {result.score !== undefined && (
          <>
            You scored <b className="text-white">{result.score}%</b>.{" "}
          </>
        )}
        {REWARDS_ENABLED ? "Coins for this one were already collected — great revision!" : "You finished this one before — great revision!"}
      </p>
    );
  } else {
    body = (
      <>
        {result.score !== undefined && (
          <p className="text-muted">
            {result.correct}/{result.total} correct · <b className="text-white">{result.score}%</b>
          </p>
        )}
        {REWARDS_ENABLED ? (
          <>
            <p className="text-4xl font-bold text-gold flex items-center justify-center gap-3 mt-3">
              <span className="coin" /> +{result.coinsAwarded}
            </p>
            <p className="text-sm text-muted mt-2">
              {result.coins} coins · <Flame size={14} className="inline text-gold" /> {result.streak} day streak{RANKS_ENABLED && result.rank ? ` · ${result.rank}` : ""}
            </p>
          </>
        ) : (
          <p className="text-gold font-semibold mt-2">Saved to your progress ✓</p>
        )}
      </>
    );
  }

  // Portal: always in the middle of the screen, whatever the page around it does (transforms, blur, scrolling).
  return createPortal(
    <div className="fixed inset-0 z-[75] grid place-items-center p-4 bg-black/70" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="w-full max-w-[400px] max-h-[90vh] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[28px] border border-line bg-bg-2 p-6 sm:p-7 text-center pop shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <Panda size={96} className="mx-auto sm:hidden" />
        <Panda size={120} className="mx-auto max-sm:hidden" />
        <h2 className="display text-2xl font-bold mt-3">{title}</h2>
        <div className="mt-2">{body}</div>
        {badges.length > 0 && (
          <div className="mt-5 rounded-2xl bg-card-2 border border-gold p-3">
            <p className="text-xs font-bold text-gold">New badge{badges.length > 1 ? "s" : ""}</p>
            {badges.map((b) => (
              <p key={b.code} className="font-bold mt-1">
                <Award size={14} className="inline text-gold" /> {b.title}
              </p>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2 mt-6">
          {!result.ok && result.needsLogin ? (
            <Link href="/login" className="btn btn-gold">
              Sign in to save
            </Link>
          ) : (
            nextHref && (
              <Link href={nextHref} className="btn btn-gold">
                {nextLabel ?? "Next"}
              </Link>
            )
          )}
          <button className="btn btn-ghost" onClick={onClose}>
            {result.ok && !result.passed ? "Try again" : "Close"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
