import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda } from "@/lib/panda/access";
import { pandaDb } from "@/lib/panda/db";
import { checkLimits } from "@/lib/panda/limits";
import { readPhoto } from "@/lib/panda/providers";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Largest photo accepted. The app shrinks photos to about 1600 px before sending, which is far smaller. */
const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Reads the question in a photo for Panda's camera button. Takes form-data: image (file). Returns { text } for the
 * student to check in the message box before sending. Counts as one question towards the daily limits, and is
 * logged in panda_logs (marked as a photo) so admins can see it.
 */
export async function POST(req: Request) {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return Response.json({ error: "Please sign in." }, { status: 401 });
  if (!(await canUsePanda(viewer, settings))) return Response.json({ error: "Not found" }, { status: 404 });

  const db = pandaDb();
  const limits = await checkLimits(db, viewer, settings.panda);
  if (limits.blocked) return Response.json({ error: limits.blocked }, { status: 429 });

  const form = await req.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof Blob) || image.size === 0) return Response.json({ error: "No photo." }, { status: 400 });
  if (!TYPES.includes(image.type)) return Response.json({ error: "Please send a JPG or PNG photo." }, { status: 415 });
  if (image.size > MAX_BYTES) return Response.json({ error: "That photo is too big. Please try a smaller one." }, { status: 413 });

  const started = Date.now();
  const dataUrl = `data:${image.type};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}`;
  let text: string | null = null;
  let model: string | null = null;
  let failure: string | null = null;
  try {
    const out = await readPhoto(dataUrl);
    text = out.text;
    model = `${out.ref.provider}:${out.ref.model}`;
  } catch (e) {
    failure = (e as Error).message;
    console.error("panda photo:", failure);
  }
  await db
    ?.from("panda_logs")
    .insert({
      id: crypto.randomUUID(),
      user_id: viewer.userId,
      question: "📷 Photo of a question",
      rewrites: { kind: "photo" },
      provider: model ? "gemini" : null,
      model: model ? `photo:${model}` : null,
      answer: text ?? "",
      latency_ms: Date.now() - started,
      error: failure,
    })
    .then(({ error }) => error && console.warn("panda_logs:", error.message));

  if (failure) return Response.json({ error: "Panda couldn't read that photo right now (the free AI limit may be reached). Please try again or type the question." }, { status: 502 });
  if (!text) return Response.json({ error: "I couldn't find a question in that photo. Try again closer, with good light, and keep the page flat." }, { status: 422 });
  return Response.json({ text });
}
