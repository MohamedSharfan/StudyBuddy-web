import Link from "@/components/ui/Link";
import { Crown, Flame, LogIn, Megaphone, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/ui/Logo";
import { rankFor } from "@/lib/gamification";
import type { Viewer } from "@/lib/session";
import type { SiteSettings } from "@/lib/settings";
import { RANKS_ENABLED, REWARDS_ENABLED, TEACHER_PHONE, teacherWhatsAppLink } from "@/lib/config";
import { lastDay, premiumButtonLabel, premiumState } from "@/lib/premium";
import { PremiumNotices } from "@/components/premium/PremiumNotices";
import { OfferButton } from "@/components/premium/PremiumProvider";
import { packageLines } from "@/lib/premium-offer";
import { FocusTimer } from "./FocusTimer";
import { StudyBottomNav, StudySideNav } from "./StudyNav";
import { BottomNav, SideNav } from "./NavLinks";

/** The student's Premium for the current package. */
function ownPremium(viewer: Viewer | null, settings: SiteSettings) {
  const p = viewer?.purchases.find((x) => x.package_code === settings.premium.code) ?? null;
  return { purchase: p, state: premiumState(p) };
}

function PremiumChip({ viewer, settings }: { viewer: Viewer; settings: SiteSettings }) {
  if (viewer.isAdmin) return null;
  const { purchase, state } = ownPremium(viewer, settings);
  if (state === "active")
    return (
      <Link href="/premium" className="chip !hidden sm:!inline-flex !text-gold !border-gold/50" title={`Premium until ${lastDay(purchase?.expires_at)}`}>
        <Crown size={15} /> Premium
      </Link>
    );
  return (
    <OfferButton href="/premium" className="chip !hidden sm:!inline-flex hover:!text-white">
      <Crown size={15} className="text-gold" /> {state === "waiting" ? "Activate" : "Premium"}
    </OfferButton>
  );
}

export function Hud({ viewer, settings }: { viewer: Viewer | null; settings: SiteSettings }) {
  if (!viewer?.profile)
    return (
      <Link href="/login" className="btn btn-sm">
        <LogIn size={16} /> Sign in
      </Link>
    );
  const p = viewer.profile;
  const rank = rankFor(p.coins);
  return (
    <div className="flex items-center gap-2">
      <PremiumChip viewer={viewer} settings={settings} />
      {REWARDS_ENABLED && (
        <>
        <span className="chip !text-white" title="Day streak">
          <Flame size={15} className="text-orange" /> {p.streak_days}
        </span>
        <Link href="/rewards" className="chip !text-white" title="Coins">
          <span className="coin" /> {p.coins.toLocaleString()}
        </Link>
        </>
      )}
      {RANKS_ENABLED && (
        <span className="chip !hidden sm:!inline-flex font-bold" style={{ color: rank.color }} title="Rank">
          {rank.name}
        </span>
      )}
      <Link href="/profile" aria-label="Your profile" className="ml-1">
        <Avatar name={p.display_name} url={p.avatar_url} size={36} />
      </Link>
    </div>
  );
}

function SidebarPremium({ viewer, settings }: { viewer: Viewer; settings: SiteSettings }) {
  if (viewer.isAdmin) return <p className="text-xs mt-1">Admins can open every chapter.</p>;
  const { purchase, state } = ownPremium(viewer, settings);
  if (state === "active")
    return (
      <p className="text-xs mt-2 flex items-center gap-1.5 text-gold font-semibold">
        <Crown size={14} /> Premium until {lastDay(purchase?.expires_at)}
      </p>
    );
  return (
    <OfferButton href="/premium" className="btn btn-sm w-full mt-3">
      <Crown size={15} /> {premiumButtonLabel(purchase)}
    </OfferButton>
  );
}

function Announcement({ settings }: { settings: SiteSettings }) {
  if (!settings.announcement.active || !settings.announcement.text) return null;
  return (
    <div className="flex items-center justify-center gap-2 text-center text-sm font-semibold px-4 py-2 bg-electric">
      <Megaphone size={15} /> {settings.announcement.text}
    </div>
  );
}

/**
 * Browsing without an account: header shows the chosen medium and a WhatsApp link to a tutor. Used for everyone
 * while the website is free, and for guests while Premium is on (with a Sign in button).
 */
function StudyShell({ settings, studyHref, mediumName, children }: { settings: SiteSettings; studyHref: string; mediumName: string | null; children: React.ReactNode }) {
  return (
    <div className="app-root min-h-dvh lg:pl-[240px]">
      <aside className="app-sidebar hidden lg:flex fixed inset-y-0 left-0 w-[240px] flex-col gap-7 p-5 border-r border-line bg-bg-2 z-30">
        <Logo href={studyHref} />
        <StudySideNav studyHref={studyHref} />
        <div className="mt-auto rounded-xl border border-line p-4">
          <p className="text-sm font-bold">Have a doubt?</p>
          <p className="text-xs text-muted mt-1 mb-3">Ask our tutor on WhatsApp: {TEACHER_PHONE}</p>
          <a href={teacherWhatsAppLink()} target="_blank" rel="noreferrer" className="btn btn-tutor btn-sm w-full">
            <MessageCircle size={15} /> Ask a tutor
          </a>
        </div>
      </aside>

      <header className="sticky top-0 z-30 bg-bg border-b border-line">
        <Announcement settings={settings} />
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-14 sm:h-16 max-w-[1200px] mx-auto">
          <div className="lg:hidden">
            <Logo href={studyHref} size={32} />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <Link href="/?change=1" className="chip hover:!text-white" title="Change level or medium">
              O/L{mediumName ? ` · ${mediumName}` : ""}
            </Link>
            {settings.premium.enabled && (
              <Link href="/login" className="btn btn-sm" aria-label="Sign in">
                <LogIn size={16} /> <span className="max-sm:sr-only">Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="page-enter px-4 sm:px-6 pb-28 lg:pb-16 pt-5 max-w-[1200px] mx-auto">{children}</main>
      <StudyBottomNav studyHref={studyHref} />
      <FocusTimer />
    </div>
  );
}

export function AppShell({
  viewer,
  settings,
  studyHref,
  mediumName,
  children,
}: {
  viewer: Viewer | null;
  settings: SiteSettings;
  studyHref: string;
  mediumName: string | null;
  children: React.ReactNode;
}) {
  // Accounts are on while Premium is on; guests keep browsing as before.
  if (!settings.premium.enabled || !viewer)
    return (
      <StudyShell settings={settings} studyHref={studyHref} mediumName={mediumName}>
        {children}
      </StudyShell>
    );
  return (
    <div className="app-root min-h-dvh lg:pl-[240px]">
      <aside className="app-sidebar hidden lg:flex fixed inset-y-0 left-0 w-[240px] flex-col gap-7 p-5 border-r border-line bg-bg-2 z-30">
        <Logo href="/home" />
        <SideNav isAdmin={Boolean(viewer?.isAdmin)} />
        <div className="mt-auto rounded-xl border border-line p-4">
          {viewer?.profile ? (
            <>
              <p className="text-xs text-muted">{settings.premium.name}</p>
              <SidebarPremium viewer={viewer} settings={settings} />
            </>
          ) : (
            <>
              <p className="text-sm font-bold">Save your progress</p>
              <p className="text-xs text-muted mt-1 mb-3">Sign in to save the chapters you finish.</p>
              <Link href="/login" className="btn btn-sm w-full">
                Sign in
              </Link>
            </>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-30 bg-bg border-b border-line">
        <Announcement settings={settings} />
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16 max-w-[1200px] mx-auto">
          <div className="lg:hidden">
            <Logo href="/home" size={34} />
          </div>
          <div className="hidden lg:block" />
          <Hud viewer={viewer} settings={settings} />
        </div>
      </header>

      <main className="page-enter px-4 sm:px-6 pb-32 lg:pb-16 pt-6 max-w-[1200px] mx-auto">{children}</main>
      <BottomNav />
      <FocusTimer />
      {viewer && !viewer.isAdmin && <PremiumNotices purchase={ownPremium(viewer, settings).purchase} subjects={packageLines(settings.premium).subjects} />}
    </div>
  );
}
