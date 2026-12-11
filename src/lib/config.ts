/**
 * Launch settings. Safe to import from client and server code.
 *
 * Whether the website is free for everyone or runs StudyBuddy Premium (accounts, locked chapters) is not set
 * here: admins switch it in Admin → Settings → Premium package (stored in the database, see lib/premium.ts).
 * Admins can always sign in at /login and use /admin.
 */
export const AL_ENABLED = false;

/** Ranks (Bronze … Champion) and the leaderboard. Switched off for now. */
export const RANKS_ENABLED = false;

/**
 * Coins, day streaks, badges, the reward shop, study friends and public profiles. Switched off for now: students
 * just study and unlock Premium through the tutor. Chapter progress is still saved (the database keeps counting
 * coins in the background, so turning this back on shows them straight away).
 */
export const REWARDS_ENABLED = false;

/** Marketing line shown on the start screen and subject pages while the website is free for everyone. */
export const FREE_OFFER = "Enjoy 100% FREE access throughout your 2026 O/L preparation.";

/** Teacher on WhatsApp Business, for students' subject doubts. */
export const TEACHER_PHONE = "+94 76 739 3761";
const TEACHER_WHATSAPP = "94767393761";

export function teacherWhatsAppLink(context?: string) {
  const text = context ? `Hi StudyBuddy tutor, I have a doubt in ${context}:\n` : "Hi StudyBuddy tutor, I have a doubt:\n";
  return `https://wa.me/${TEACHER_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/** WhatsApp message to the tutor from a student who forgot their login PIN. */
export function forgotPinWhatsAppLink() {
  const text = "Hi StudyBuddy tutor, I forgot my login PIN. Please reset it.\nMy name: \nMy mobile number: ";
  return `https://wa.me/${TEACHER_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/** Cookie that remembers the student's medium choice ("en" or "ta"). */
export const MEDIUM_COOKIE = "sb_medium";
export const MEDIUMS = [
  { code: "ta", name: "Tamil", label: "தமிழ் மொழி மூலம்" },
  { code: "en", name: "English", label: "English medium" },
] as const;

export function mediumFromCode(code: string | undefined | null) {
  return MEDIUMS.find((m) => m.code === code) ?? null;
}

/** Cookie that remembers the student's Mathematics pathway ("foundation" or "standard"). */
export const PATHWAY_COOKIE = "sb_pathway";
export const DEFAULT_PATHWAY = "foundation";
