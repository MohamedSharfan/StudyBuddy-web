/**
 * Launch settings. Safe to import from client and server code.
 *
 * Free launch: no student sign-in, every chapter open, only O/L Islam, History and Mathematics (English medium) live.
 * To bring back accounts, coins, ranks and paid unlocks later, set LOGIN_ENABLED = true and
 * FREE_ACCESS = false. Admins can still sign in at /login and use /admin while these are off.
 */
export const LOGIN_ENABLED = false;
export const FREE_ACCESS = true;
export const AL_ENABLED = false;

/** Marketing line shown on the start screen and subject pages while FREE_ACCESS is on. */
export const FREE_OFFER = "Enjoy 100% FREE access throughout your 2026 O/L preparation.";

/** Teacher on WhatsApp Business, for students' subject doubts. */
export const TEACHER_PHONE = "+94 76 739 3761";
const TEACHER_WHATSAPP = "94767393761";

export function teacherWhatsAppLink(context?: string) {
  const text = context ? `Hi StudyBuddy tutor, I have a doubt in ${context}:\n` : "Hi StudyBuddy tutor, I have a doubt:\n";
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
