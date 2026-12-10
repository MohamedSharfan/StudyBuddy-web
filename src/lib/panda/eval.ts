import "server-only";
import { catalog, chapterHref, parseChapterId } from "@/lib/catalog";
import { searchNotes, selectNotes, subjectFamily, understand, type Lang } from "./search";

/**
 * A small golden set for checking Panda's search: real kinds of student questions in English, Tamil and Thanglish,
 * each with the chapters that should come up. Chapters are written without the medium ("maths-11-17" is Pythagoras'
 * Theorem in both the Tamil-medium and the English-medium notes). Add every question Panda got wrong.
 */
export const GOLDEN: { q: string; lang: Lang; expect: string[] }[] = [
  // English
  { q: "Explain Pythagoras' theorem with an example", lang: "en", expect: ["maths-11-17"] },
  { q: "What is photosynthesis?", lang: "en", expect: ["science-11-02"] },
  { q: "What are the six pillars of Iman?", lang: "en", expect: ["islam-10-02"] },
  { q: "Who should pay zakat and how much?", lang: "en", expect: ["islam-11-07"] },
  { q: "Why did the Kandyan Kingdom fall to the British?", lang: "en", expect: ["history-10-08"] },
  { q: "How do I find the probability of getting a head when tossing a coin?", lang: "en", expect: ["maths-10-30", "maths-11-25"] },
  { q: "State Newton's second law of motion", lang: "en", expect: ["science-10-04"] },
  { q: "What happens when an acid reacts with a base?", lang: "en", expect: ["science-11-07"] },
  { q: "How do I factorise x² + 5x + 6?", lang: "en", expect: ["maths-10-07"] },
  { q: "What is Ohm's law?", lang: "en", expect: ["science-10-19"] },
  { q: "What are the rituals of Hajj?", lang: "en", expect: ["islam-11-09"] },
  { q: "Why is salah important for a Muslim?", lang: "en", expect: ["islam-10-07"] },
  { q: "Find the nth term of an arithmetic progression", lang: "en", expect: ["maths-10-24"] },
  { q: "What were the effects of the Industrial Revolution?", lang: "en", expect: ["history-11-01"] },
  // Tamil
  { q: "பைதகரசின் தேற்றத்தை உதாரணத்துடன் விளக்குக", lang: "ta", expect: ["maths-11-17"] },
  { q: "ஒளித்தொகுப்பு என்றால் என்ன?", lang: "ta", expect: ["science-11-02"] },
  { q: "ஈமானின் ஆறு அடிப்படைகள் எவை?", lang: "ta", expect: ["islam-10-02"] },
  { q: "ஸக்காத் யார் மீது கடமையாகும்?", lang: "ta", expect: ["islam-11-07"] },
  { q: "கண்டி இராச்சியத்தின் வீழ்ச்சிக்கான காரணங்கள் யாவை?", lang: "ta", expect: ["history-10-08"] },
  { q: "நியூற்றனின் இரண்டாம் இயக்க விதியைக் கூறுக", lang: "ta", expect: ["science-10-04"] },
  { q: "முதலெழுத்துகள் எத்தனை? அவை எவை?", lang: "ta", expect: ["tamil-20-01", "tamil-10-01"] },
  { q: "வினைச்சொல்லின் வகைகள் யாவை?", lang: "ta", expect: ["tamil-20-05"] },
  { q: "அறிக்கை எழுதும் முறையை விளக்குக", lang: "ta", expect: ["tamil-21-05"] },
  // Thanglish
  { q: "photosynthesis na enna? simple ah sollunga", lang: "thanglish", expect: ["science-11-02"] },
  { q: "pythagoras theorem eppadi use pannurathu", lang: "thanglish", expect: ["maths-11-17"] },
  { q: "zakat yaar kudukkanum?", lang: "thanglish", expect: ["islam-11-07"] },
  { q: "oli thokuppu endral enna", lang: "thanglish", expect: ["science-11-02"] },
  { q: "hajj la enna enna seyyanum", lang: "thanglish", expect: ["islam-11-09"] },
  { q: "nigalthagavu kanakku eppadi seyyirathu", lang: "thanglish", expect: ["maths-10-30", "maths-11-25"] },
  { q: "amilam moolam enna difference", lang: "thanglish", expect: ["science-11-07"] },
];

/** maths-ol-en-11-17 → maths-11-17 */
const topicKey = (chapterId: string) => {
  const p = parseChapterId(chapterId);
  return p ? `${subjectFamily(p.subjectId)}-${p.grade}-${String(p.number).padStart(2, "0")}` : chapterId;
};

export type EvalRow = {
  q: string;
  lang: Lang;
  expect: string[];
  /** Chapters in the order search returned them (medium left out). */
  got: string[];
  /** 1-based rank of the first expected chapter, or null if it wasn't in the results. */
  rank: number | null;
  topSimilarity: number | null;
  /** What the corrective check decided: trusted (clearly on topic), full / partial / none (a model checked), similarity (no model could check), empty. */
  decision: string;
  understoodAs: string;
  ms: number;
};

export type EvalSummary = { n: number; hit1: number; hit3: number; hit5: number; mrr: number; web: number };

function summarize(rows: EvalRow[]): EvalSummary {
  const n = rows.length || 1;
  const hit = (k: number) => rows.filter((r) => r.rank !== null && r.rank <= k).length / n;
  return {
    n: rows.length,
    hit1: hit(1),
    hit3: hit(3),
    hit5: hit(5),
    mrr: rows.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0) / n,
    web: rows.filter((r) => !["trusted", "full", "similarity"].includes(r.decision)).length / n,
  };
}

/** Runs the golden set through the same understanding, search and corrective check as real questions (as an admin). */
export async function runEval(trustSimilarity: number, minSimilarity: number) {
  const subjects = catalog.subjects.map((s) => s.id);
  const lessonHref = (id: string) => {
    const p = parseChapterId(id);
    return p ? chapterHref(p.subjectId, p.grade, p.number) : null;
  };
  const one = async (g: (typeof GOLDEN)[number]): Promise<EvalRow> => {
    const started = Date.now();
    const u = await understand([], g.q);
    const found = await searchNotes(u, { subjects, canRead: () => true, boostChapter: null, chapterHref: lessonHref });
    const got = [...new Set((found?.chunks ?? []).map((c) => topicKey(c.chapter_id)))];
    const i = got.findIndex((k) => g.expect.includes(k));
    const decision = found ? (await selectNotes(u, found, { trustSimilarity, minSimilarity, max: 6 })).decision : "no index";
    return {
      q: g.q,
      lang: g.lang,
      expect: g.expect,
      got: got.slice(0, 5),
      rank: i >= 0 ? i + 1 : null,
      topSimilarity: found?.topSimilarity ?? null,
      decision,
      understoodAs: [u.search_en, u.subject].filter(Boolean).join(" · "),
      ms: Date.now() - started,
    };
  };
  // a few at a time, to stay inside the free per-minute limits
  const rows: EvalRow[] = [];
  for (let i = 0; i < GOLDEN.length; i += 4) rows.push(...(await Promise.all(GOLDEN.slice(i, i + 4).map(one))));
  const byLang = Object.fromEntries((["en", "ta", "thanglish"] as const).map((l) => [l, summarize(rows.filter((r) => r.lang === l))]));
  return { overall: summarize(rows), byLang, rows };
}
