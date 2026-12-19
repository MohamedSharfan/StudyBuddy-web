import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda } from "@/lib/panda/access";
import { pandaDb } from "@/lib/panda/db";
import { checkLimits } from "@/lib/panda/limits";
import { answerModels, chatJson } from "@/lib/panda/providers";
import { countWords } from "@/lib/english";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Writing checks per student per hour on one server instance (on top of the tutor's own limits). */
const PER_HOUR = 12;
const recent = new Map<string, number[]>();

type Feedback = {
  summary: string;
  issues: { type: string; text: string; fix: string; why: string }[];
  missing: string[];
  format: string[];
  improve: string[];
  estimate?: string;
};

const SYSTEM = `You are an English teacher in Sri Lanka marking a G.C.E. O/L English Language writing answer from a student whose English is weak.
Give feedback the student can act on. Do NOT rewrite the whole answer and do NOT write a new answer for them.
Return only JSON with these keys:
- "summary": one or two short, kind sentences: what is good and the most important thing to fix.
- "issues": up to 8 real mistakes, most important first. Each: {"type": one of "Grammar","Spelling","Punctuation","Sentence","Word choice","Format", "text": the exact words from the answer, "fix": the corrected words only, "why": a very simple reason (max 15 words)}.
- "missing": points the question asked for that the answer does not cover (short phrases). Empty if none.
- "format": problems with the layout for this kind of writing (letter parts, notice heading, speech greeting...). Empty if none.
- "improve": up to 3 short tips to make it better (linking words, more detail, paragraphing).
- "estimate": a rough mark using the O/L criteria given, like "about 6 out of 10". Omit if you can't judge.
Use simple English (CEFR A2). Never use emoji. Never praise mistakes. If the answer is off topic, say so in the summary.`;

export async function POST(req: Request) {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return new Response("Please sign in.", { status: 401 });
  if (!(await canUsePanda(viewer, settings))) return new Response("Not found", { status: 404 });

  let body: { question?: string; text?: string; format?: string; words?: string | number };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const text = String(body.text ?? "").slice(0, 4000).trim();
  const question = String(body.question ?? "").slice(0, 1500).trim();
  if (countWords(text) < 15) return new Response("Write at least 15 words first.", { status: 400 });

  const now = Date.now();
  const mine = (recent.get(viewer.userId) ?? []).filter((t) => now - t < 3_600_000);
  if (mine.length >= PER_HOUR && !viewer.isAdmin) return new Response("You have checked your writing many times this hour. Take a short break and try again later.", { status: 429 });
  const limits = await checkLimits(pandaDb(), viewer, settings.panda);
  if (limits.blocked) return new Response(limits.blocked, { status: 429 });
  recent.set(viewer.userId, [...mine, now]);

  const format = String(body.format ?? "").slice(0, 60);
  const criteria =
    format === "notice" || format === "paragraph" || format === "note" || format === "announcement"
      ? "Content 2, Language 3 (total 5). Under 20 words: at most 2 marks."
      : ["essay", "article", "speech", "story", "dialogue"].includes(format)
        ? "Content 5, Language 5, Organisation 2, Mechanics 3 (total 15). Under 50 words: at most 5 marks."
        : "Content 3, Language 3, Organisation 2, Mechanics 2 (total 10). Under 40 words: at most 4 marks.";
  const user = [
    `Kind of writing: ${format || "short answer"}`,
    `Question:\n${question}`,
    body.words ? `Required length: about ${body.words} words. The answer has ${countWords(text)} words.` : `The answer has ${countWords(text)} words.`,
    `O/L marking criteria: ${criteria}`,
    `Student's answer:\n"""\n${text}\n"""`,
  ].join("\n\n");

  const out = await chatJson<Feedback>(answerModels(), [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ], 20_000);
  if (!out) return new Response("The tutor is busy. Please try again in a minute.", { status: 503 });

  const d = out.data;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, 6) : []);
  const result: Feedback = {
    summary: typeof d.summary === "string" ? d.summary : "",
    issues: Array.isArray(d.issues)
      ? d.issues
          .filter((x) => x && typeof x.text === "string" && typeof x.fix === "string")
          .slice(0, 8)
          .map((x) => ({ type: String(x.type ?? "Grammar"), text: x.text, fix: x.fix, why: String(x.why ?? "") }))
      : [],
    missing: list(d.missing),
    format: list(d.format),
    improve: list(d.improve).slice(0, 3),
    ...(typeof d.estimate === "string" && d.estimate ? { estimate: d.estimate } : {}),
  };
  return Response.json(result);
}
