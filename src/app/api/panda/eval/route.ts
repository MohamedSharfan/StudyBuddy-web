import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { runEval } from "@/lib/panda/eval";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Admin → AI Panda → Search check: runs the golden questions through Panda's search and reports how well it did. */
export async function POST() {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer?.isAdmin) return new Response("Not found", { status: 404 });
  const result = await runEval(Number(process.env.PANDA_TRUST_SIMILARITY) || 0.8, settings.panda.minSimilarity);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
