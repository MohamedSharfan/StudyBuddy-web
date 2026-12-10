/**
 * Exam Day Special for the O/L Islam exam: a calm pop-up with a dua and exam tips, and a banner on the Islam
 * subject page. It shows the day before the exam ("Tomorrow's exam") and on the exam day ("Today's exam"),
 * in Sri Lanka time, and disappears by itself when the exam day ends. To use it for another exam, change
 * ISLAM_EXAM.date.
 */

export const ISLAM_EXAM = {
  /** The exam day, in Sri Lanka time (YYYY-MM-DD). */
  date: "2026-12-08",
  /** The Islam subjects, Tamil and English medium. */
  subjects: ["islam-ol", "islam-ol-en"],
  /** Remembers that this browser has seen the pop-up (it opens by itself only once). */
  storageKey: "sb_exam_wishes_islam_2026",
};

export type ExamPhase = "tomorrow" | "today";

/** Today's date in Sri Lanka (YYYY-MM-DD). */
export function sriLankaDay(now = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function dayBefore(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** "tomorrow" on the day before the exam, "today" on the exam day, otherwise null (nothing shows). */
export function examPhase(now = Date.now()): ExamPhase | null {
  const today = sriLankaDay(now);
  if (today === ISLAM_EXAM.date) return "today";
  if (today === dayBefore(ISLAM_EXAM.date)) return "tomorrow";
  return null;
}

export function isExamSubject(subjectId: string) {
  return ISLAM_EXAM.subjects.includes(subjectId);
}

/** An Islam page while the exam wishes are showing (other pop-ups, like the review request, stay away). */
export function examWishesPage(path: string, now = Date.now()) {
  return /^\/(subjects|learn)\/islam-ol(-en)?(\/|$)/.test(path) && examPhase(now) !== null;
}

export const DUA = {
  arabic: "اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا",
  transliteration: "Allahumma la sahla illa ma ja’altahu sahlan, wa anta taj’alul-hazna idha shi’ta sahlan.",
};

type Copy = {
  title: Record<ExamPhase, string>;
  intro: string;
  duaTitle: string;
  transliteration: string;
  meaningLabel: string;
  meaning: string;
  tipsTitle: string;
  /** Tips; `tomorrowOnly` ones (like sleeping well tonight) are left out on the exam day. */
  tips: { text: string; tomorrowOnly?: boolean }[];
  prayer: string;
  worth: string;
  signOff: string;
  team: string;
  continue: string;
  close: string;
  bannerTitle: Record<ExamPhase, string>;
  bannerText: string;
  bannerButton: string;
};

/** The wording, in English for both mediums (the dua itself stays in Arabic). */
export const EXAM_COPY: Copy = {
  title: { tomorrow: "Wishing You All the Best for Tomorrow’s Exam!", today: "Wishing You All the Best for Today’s Exam!" },
  intro:
    "You’ve worked hard, and now it’s time to trust Allah and give your best. Stay calm, believe in yourself and enter the examination hall with confidence.",
  duaTitle: "A Dua for Ease",
  transliteration: "Transliteration",
  meaningLabel: "Meaning",
  meaning: "O Allah, nothing is easy except what You make easy, and You can make difficulty easy if You wish.",
  tipsTitle: "A Few Reminders Before Your Exam",
  tips: [
    { text: "Revise important concepts without overwhelming yourself." },
    { text: "Get enough sleep tonight.", tomorrowOnly: true },
    { text: "Begin with Bismillah and place your trust in Allah." },
    { text: "Read every question carefully before answering." },
    { text: "If a question seems difficult, stay calm and move to the next one." },
    { text: "Manage your time wisely and review your answers." },
    { text: "Do your best and leave the outcome to Allah." },
  ],
  prayer: "May Allah grant you ease, clarity of mind, beneficial knowledge and success in your examination. Aameen.",
  worth: "Remember, your examination results do not define your worth. Your sincere efforts matter.",
  signOff: "With prayers and best wishes,",
  team: "Team StudyBuddy 💜",
  continue: "Continue Studying",
  close: "Close",
  bannerTitle: { tomorrow: "All the Best for Tomorrow’s Islam Exam!", today: "All the Best for Today’s Islam Exam!" },
  bannerText: "May Allah grant you ease and success. Aameen.",
  bannerButton: "View Dua & Exam Tips",
};
