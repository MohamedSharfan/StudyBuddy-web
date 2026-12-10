import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { canUsePanda, chapterReader } from "@/lib/panda/access";
import { pandaDb } from "@/lib/panda/db";
import { weakTopics } from "@/lib/panda/progress";

export const runtime = "nodejs";

/** "Topics to revise" for Panda's start screen: lessons where the student missed more quiz questions than they got right. */
export async function GET() {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  if (!viewer) return Response.json({ weak: [] }, { status: 401 });
  if (!(await canUsePanda(viewer, settings))) return Response.json({ weak: [] }, { status: 404 });
  const db = pandaDb();
  if (!db) return Response.json({ weak: [] });
  const { canRead } = await chapterReader(viewer);
  const weak = await weakTopics(db, viewer.userId, canRead);
  return Response.json({ weak }, { headers: { "Cache-Control": "private, no-store" } });
}
