import { after, NextResponse, type NextRequest } from "next/server";
import { classifySource, isBot, isUntrackedPath, parseUserAgent } from "@/lib/analytics";
import { MEDIUM_COOKIE, mediumFromCode } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

/**
 * Receives visit events from the browser tracker (components/VisitTracker.tsx) and stores them
 * with track_visit(). Device, browser and location are worked out here from the request headers;
 * the IP address is never stored.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Body = {
  kind?: string;
  sid?: string;
  vid?: string;
  pvid?: string;
  path?: string;
  title?: string;
  referrer?: string;
  utmSource?: string;
  utmCampaign?: string;
  screen?: number;
};

const noContent = () => new NextResponse(null, { status: 204 });

/** About one page view in this many also clears out old visitor statistics (see prune_visitor_analytics()). */
const PRUNE_EVERY = 200;

export async function POST(request: NextRequest) {
  let body: Body;
  try {
    body = JSON.parse(await request.text()) as Body;
  } catch {
    return noContent();
  }
  const { kind, sid, vid, pvid } = body;
  if (!kind || !["view", "ping", "leave"].includes(kind)) return noContent();
  if (!sid || !vid || !pvid || !UUID.test(sid) || !UUID.test(vid) || !UUID.test(pvid)) return noContent();

  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return noContent();

  const supabase = await createClient();
  if (!supabase) return noContent();

  if (kind !== "view") {
    await supabase.rpc("track_visit", { p_kind: kind, p_session: sid, p_visitor: vid, p_view: pvid });
    return noContent();
  }

  const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path.slice(0, 300) : "/";
  if (isUntrackedPath(path)) return noContent();

  const ownHost = request.headers.get("host") ?? request.nextUrl.host;
  let referrer: string | null = null;
  let referrerHost: string | null = null;
  if (typeof body.referrer === "string" && body.referrer) {
    try {
      const r = new URL(body.referrer);
      referrerHost = r.hostname.replace(/^www\./, "");
      // Visits that start from our own pages (e.g. after a reload) have no outside referrer.
      if (referrerHost === ownHost.replace(/^www\./, "").split(":")[0]) referrerHost = null;
      else referrer = `${r.origin}${r.pathname}`.slice(0, 500);
    } catch {
      referrerHost = null;
    }
  }
  const utmSource = typeof body.utmSource === "string" ? body.utmSource.slice(0, 80) : null;
  const utmCampaign = typeof body.utmCampaign === "string" ? body.utmCampaign.slice(0, 80) : null;
  const { device, browser, os } = parseUserAgent(ua);
  const header = (name: string) => {
    const v = request.headers.get(name);
    if (!v) return null;
    try {
      return decodeURIComponent(v);
    } catch {
      return v;
    }
  };

  await supabase.rpc("track_visit", {
    p_kind: "view",
    p_session: sid,
    p_visitor: vid,
    p_view: pvid,
    p_path: path,
    p_title: typeof body.title === "string" ? body.title.slice(0, 200) : null,
    p_referrer: referrer,
    p_referrer_host: referrerHost,
    p_source: classifySource({ referrerHost, utmSource, ua, ownHost }),
    p_utm_source: utmSource,
    p_utm_campaign: utmCampaign,
    p_device: device,
    p_browser: browser,
    p_os: os,
    p_screen_width: typeof body.screen === "number" && Number.isFinite(body.screen) ? Math.round(body.screen) : null,
    p_country: header("x-vercel-ip-country"),
    p_region: header("x-vercel-ip-country-region"),
    p_city: header("x-vercel-ip-city"),
    p_medium: mediumFromCode(request.cookies.get(MEDIUM_COOKIE)?.value)?.name ?? null,
  });
  // After the response is sent, so the visitor never waits. Does nothing until the clean-up migration is applied.
  if (Math.random() < 1 / PRUNE_EVERY) {
    after(async () => {
      await supabase.rpc("prune_visitor_analytics");
    });
  }
  return noContent();
}
