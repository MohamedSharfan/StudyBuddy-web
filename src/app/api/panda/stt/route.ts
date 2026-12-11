import { getChapterSummary, parseChapterId } from "@/lib/catalog";
import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda } from "@/lib/panda/access";
import { transcribe } from "@/lib/panda/providers";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Syllabus words Whisper should spell the StudyBuddy way (it uses them as a hint, not a rule). */
const GLOSSARY =
  "StudyBuddy O/L question. Tawheed, Aqeedah, Iman, Salah, Zakat, Hadith, Sunnah, Seerah, Anuradhapura, Polonnaruwa, Kandyan kingdom, " +
  "photosynthesis, biomolecules, enzyme, Benedict's solution, acceleration, velocity, Pythagoras, factorise, simultaneous equations, " +
  "ஈமான், தவ்ஹீத், அகீதா, ஒளித்தொகுப்பு, நொதியம், வேகம், ஆர்முடுகல், சமன்பாடு, பரப்பளவு, கனவளவு, வரலாறு, கணிதம், விஞ்ஞானம்";

/** Speech to text for Panda's mic button (Groq Whisper). Takes form-data: audio (file), lang (ta | en | auto), chapterId. */
export async function POST(req: Request) {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (!(await canUsePanda(viewer, settings))) return Response.json({ error: "Not found" }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "No audio." }, { status: 400 });
  if (audio.size > 15 * 1024 * 1024) return Response.json({ error: "That recording is too long. Keep it under 2 minutes." }, { status: 413 });

  const lang = String(form?.get("lang") ?? "auto");
  const chapterId = String(form?.get("chapterId") ?? "");
  const p = parseChapterId(chapterId);
  const chapter = p ? getChapterSummary(p.subjectId, p.grade, p.number) : null;
  const prompt = chapter ? `${chapter.title}. ${GLOSSARY}` : GLOSSARY;
  const type = audio.type || "audio/webm";
  const ext = type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : type.includes("mpeg") ? "mp3" : "webm";

  try {
    const text = await transcribe(audio, `question.${ext}`, prompt, lang === "ta" || lang === "en" ? lang : undefined);
    return Response.json({ text });
  } catch (e) {
    console.error("panda stt:", (e as Error).message);
    return Response.json({ error: "Couldn't hear that clearly (or the free voice limit is reached). Please try again or type your question." }, { status: 502 });
  }
}
