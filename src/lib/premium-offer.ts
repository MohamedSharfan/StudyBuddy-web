import "server-only";
import type { OfferData } from "@/components/premium/PremiumOffer";
import { getSubject } from "./catalog";
import { longDate, offerOpen, premiumState, rupees, type PremiumPackage } from "./premium";
import type { Viewer } from "./session";
import type { SiteSettings } from "./settings";

const joinAnd = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} & ${xs.at(-1)}`);

/** "History, Mathematics & Science", "English & Tamil", "10 & 11", and which extras the subjects have. */
export function packageLines(pkg: PremiumPackage) {
  const subjects = pkg.subjects.map((id) => getSubject(id)).filter((s) => s !== null && s !== undefined);
  const names = [...new Set(subjects.map((s) => s.name))];
  const subjectNames = ["Mathematics", "Science", "History", "Tamil"].filter((name) => names.includes(name));
  const mediums = [...new Set(subjects.map((s) => s.medium))].sort((a, b) => (a === "English" ? -1 : b === "English" ? 1 : a.localeCompare(b)));
  const grades = [...pkg.grades].sort((a, b) => a - b).map(String);
  return {
    subjects: joinAnd(names),
    subjectNames,
    mediums: joinAnd(mediums),
    grades: joinAnd(grades),
    formulas: subjects.some((s) => s.formulas),
    pathways: subjects.some((s) => (s.pathways?.length ?? 0) > 1),
  };
}

export function includedList(pkg: PremiumPackage) {
  const l = packageLines(pkg);
  return [
    l.subjects,
    `Complete Grade ${l.grades} syllabus`,
    "Chapter-wise Notes",
    "Interactive Flashcards",
    "Quizzes with Explanations",
    "Chapter-wise Past Papers",
    ...(l.formulas ? ["Formula Bank where applicable"] : []),
    ...(l.pathways ? ["Foundation & Standard pathways where available"] : []),
    `${l.mediums} Medium`,
  ].filter(Boolean);
}

export const PREMIUM_START = "/premium?start=1";

/** The offer shown on locked chapters, or null when nothing is locked for this visitor. */
export function buildOffer(settings: SiteSettings, viewer: Viewer | null): OfferData | null {
  const pkg = settings.premium;
  if (!pkg.enabled || viewer?.isAdmin) return null;
  const own = viewer?.purchases.find((p) => p.package_code === pkg.code);
  const state = premiumState(own);
  if (state === "active") return null;
  const lines = packageLines(pkg);
  return {
    name: pkg.name,
    priceLabel: rupees(pkg.price),
    description: pkg.description,
    subjects: lines.subjectNames.map((name) => name === "Tamil" ? "Tamil Language" : name),
    until: longDate(pkg.expires_on),
    included: includedList(pkg),
    ctaHref: !viewer ? `/login?next=${encodeURIComponent(PREMIUM_START)}` : state === "none" || state === "waiting" ? PREMIUM_START : "/premium",
    waiting: state === "waiting",
    available: offerOpen(pkg) || state === "waiting",
  };
}
