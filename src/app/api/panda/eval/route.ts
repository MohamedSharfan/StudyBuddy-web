import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { runEval } from "@/lib/panda/eval";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Admin → AI Panda → Search check: runs the golden questions (body: { lang }, one language per request) through
 *  Panda's search and reports how well it did. */
export async function POST(req: Request) {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer?.isAdmin) return new Response("Not found", { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { lang?: string };
  const lang = body.lang === "en" || body.lang === "ta" || body.lang === "thanglish" ? body.lang : undefined;
  const result = await runEval(Number(process.env.PANDA_TRUST_SIMILARITY) || 0.8, settings.panda.minSimilarity, lang);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
