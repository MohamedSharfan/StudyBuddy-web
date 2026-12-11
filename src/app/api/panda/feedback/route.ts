import { getViewer } from "@/lib/session";
import { pandaDb } from "@/lib/panda/db";

export const runtime = "nodejs";

/** Thumbs up (1) or down (-1) on one of your own Panda answers. */
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { id?: string; value?: number };
  if (typeof body.id !== "string" || ![1, -1, 0].includes(body.value ?? NaN)) return new Response(null, { status: 400 });
  const db = pandaDb();
  if (!db) return new Response(null, { status: 503 });
  const { error } = await db
    .from("panda_logs")
    .update({ feedback: body.value === 0 ? null : body.value })
    .eq("id", body.id)
    .eq("user_id", viewer.userId);
  // A thumbs-down on a reused answer also marks the answer it came from, so it isn't reused again.
  if (!error && body.value === -1) {
    const { data } = await db.from("panda_logs").select("rewrites").eq("id", body.id).eq("user_id", viewer.userId).maybeSingle();
    const from = (data?.rewrites as { cache_of?: string } | null)?.cache_of;
    if (from) await db.from("panda_logs").update({ feedback: -1 }).eq("id", from);
  }
  return new Response(null, { status: error ? 500 : 204 });
}
