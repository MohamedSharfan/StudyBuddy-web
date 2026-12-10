import "server-only";
import type { Viewer } from "@/lib/session";
import type { SiteSettings } from "@/lib/settings";

/** Whether this visitor may use AI Panda, from Admin → Settings → AI Panda ('off' | 'admins' | 'students'). */
export function canUsePanda(viewer: Viewer | null, settings: SiteSettings) {
  if (!viewer) return false;
  const audience = settings.panda.audience;
  if (audience === "students") return true;
  if (audience === "admins") return viewer.isAdmin;
  return false;
}
