import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { REVIEWS_TAG } from "@/lib/reviews";
import { SETTINGS_TAG } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

/**
 * Clears the cached site settings (or, with ?what=reviews, the website's approved reviews) after an admin
 * change. Done here rather than inside the server action: revalidating from a server action could leave the
 * admin's button spinning.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: isAdmin } = supabase ? await supabase.rpc("is_admin") : { data: false };
  if (!isAdmin) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  revalidateTag(req.nextUrl.searchParams.get("what") === "reviews" ? REVIEWS_TAG : SETTINGS_TAG);
  return NextResponse.json({ ok: true });
}
