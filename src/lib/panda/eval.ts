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
  { q: "What is the difference between najasah and taharah?", lang: "en", expect: ["islam-10-04", "islam-10-05"] },
  { q: "What are the spiritual benefits of fasting in Ramadan?", lang: "en", expect: ["islam-11-08"] },
  { q: "What did Abu Bakr (RA) achieve as the first Caliph?", lang: "en", expect: ["islam-11-18"] },
  { q: "What is Tawhid and what are its types?", lang: "en", expect: ["islam-11-03"] },
  { q: "What did Siddi Lebbe do for Sri Lankan Muslims?", lang: "en", expect: ["islam-11-23"] },
  { q: "What are the main sources for studying history?", lang: "en", expect: ["history-10-01"] },
  { q: "What were the causes of the First World War?", lang: "en", expect: ["history-11-08"] },
  { q: "How did Sri Lanka gain independence in 1948?", lang: "en", expect: ["history-11-06"] },
  { q: "What irrigation works were built in ancient Sri Lanka?", lang: "en", expect: ["history-10-05"] },
  { q: "How do I find the volume of a cylinder?", lang: "en", expect: ["maths-10-29", "maths-11-05"] },
  { q: "Solve the simultaneous equations 2x + y = 7 and x − y = 2", lang: "en", expect: ["maths-10-15", "maths-11-13"] },
  { q: "What is a geometric progression?", lang: "en", expect: ["maths-11-16"] },
  { q: "How do I find the sine, cosine and tangent of an angle?", lang: "en", expect: ["maths-11-18"] },
  { q: "How do I multiply two matrices?", lang: "en", expect: ["maths-11-19"] },
  { q: "What is the angle in a semicircle?", lang: "en", expect: ["maths-10-31"] },
  { q: "What is the difference between speed and velocity?", lang: "en", expect: ["science-10-02"] },
  { q: "What is an ionic bond?", lang: "en", expect: ["science-10-10"] },
  { q: "Why does a straw look bent in a glass of water?", lang: "en", expect: ["science-11-05"] },
  { q: "What is electromagnetic induction?", lang: "en", expect: ["science-11-13"] },
  { q: "What factors affect the rate of a chemical reaction?", lang: "en", expect: ["science-10-17"] },
  { q: "Find the work done when a 10 N force moves a box 5 m", lang: "en", expect: ["science-10-18"] },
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
  { q: "தொழிற்புரட்சியின் விளைவுகள் யாவை?", lang: "ta", expect: ["history-11-01"] },
  { q: "இலங்கை சுதந்திரம் பெற்றது எவ்வாறு?", lang: "ta", expect: ["history-11-06"] },
  { q: "தவ்ஹீதின் வகைகள் யாவை?", lang: "ta", expect: ["islam-11-03"] },
  { q: "ஹஜ்ஜின் கடமைகள் யாவை?", lang: "ta", expect: ["islam-11-09"] },
  { q: "உருளையின் கனவளவைக் காண்பது எப்படி?", lang: "ta", expect: ["maths-10-29", "maths-11-05"] },
  { q: "பெருக்கல் விருத்தி என்றால் என்ன?", lang: "ta", expect: ["maths-11-16"] },
  { q: "ஓமின் விதியைக் கூறுக", lang: "ta", expect: ["science-10-19"] },
  { q: "அமிலங்களின் இயல்புகள் யாவை?", lang: "ta", expect: ["science-11-07"] },
  { q: "வேற்றுமை உருபுகள் எத்தனை? அவை எவை?", lang: "ta", expect: ["tamil-20-09"] },
  { q: "கடிதம் எழுதும் முறையை விளக்குக", lang: "ta", expect: ["tamil-21-04"] },
  { q: "திருக்குறள் பேதைமை அதிகாரம் கூறும் கருத்து என்ன?", lang: "ta", expect: ["tamil-11-10"] },
  { q: "கட்டுரை எழுதுவது எப்படி?", lang: "ta", expect: ["tamil-21-01"] },
  // Thanglish
  { q: "photosynthesis na enna? simple ah sollunga", lang: "thanglish", expect: ["science-11-02"] },
  { q: "pythagoras theorem eppadi use pannurathu", lang: "thanglish", expect: ["maths-11-17"] },
  { q: "zakat yaar kudukkanum?", lang: "thanglish", expect: ["islam-11-07"] },
  { q: "oli thokuppu endral enna", lang: "thanglish", expect: ["science-11-02"] },
  { q: "hajj la enna enna seyyanum", lang: "thanglish", expect: ["islam-11-09"] },
  { q: "nigalthagavu kanakku eppadi seyyirathu", lang: "thanglish", expect: ["maths-10-30", "maths-11-25"] },
  { q: "amilam moolam enna difference", lang: "thanglish", expect: ["science-11-07"] },
  { q: "tawheed na enna?", lang: "thanglish", expect: ["islam-11-03"] },
  { q: "salah yen mukkiyam?", lang: "thanglish", expect: ["islam-10-07"] },
  { q: "first world war kaaranangal enna", lang: "thanglish", expect: ["history-11-08"] },
  { q: "kandi rajjiyam eppadi vilunthathu", lang: "thanglish", expect: ["history-10-08"] },
  { q: "cylinder volume eppadi kandupidikkirathu", lang: "thanglish", expect: ["maths-10-29", "maths-11-05"] },
  { q: "matrix multiply panrathu eppadi", lang: "thanglish", expect: ["maths-11-19"] },
  { q: "ohm vithi enna solluthu", lang: "thanglish", expect: ["science-10-19"] },
  { q: "newton second law example oda sollunga", lang: "thanglish", expect: ["science-10-04"] },
  { q: "katturai eppadi eluthurathu", lang: "thanglish", expect: ["tamil-21-01"] },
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
/** Runs the golden questions (only one language's when `lang` is given, so each run fits in one request). */
export async function runEval(trustSimilarity: number, minSimilarity: number, lang?: Lang) {
  const golden = lang ? GOLDEN.filter((g) => g.lang === lang) : GOLDEN;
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
  for (let i = 0; i < golden.length; i += 4) rows.push(...(await Promise.all(golden.slice(i, i + 4).map(one))));
  const byLang = Object.fromEntries((["en", "ta", "thanglish"] as const).map((l) => [l, summarize(rows.filter((r) => r.lang === l))]));
  return { overall: summarize(rows), byLang, rows };
}
