import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { SETTINGS_TAG } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

/**
 * Clears the cached site settings after an admin saves them. Done here rather than inside the server action:
 * revalidating from a server action could leave the admin's Save button spinning.
 */
export async function POST() {
  const supabase = await createClient();
  const { data: isAdmin } = supabase ? await supabase.rpc("is_admin") : { data: false };
  if (!isAdmin) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  revalidateTag(SETTINGS_TAG);
  return NextResponse.json({ ok: true });
}
