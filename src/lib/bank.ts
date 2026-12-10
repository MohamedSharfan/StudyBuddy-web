import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { EMPTY_BANK, type BankDetails } from "./premium";

/**
 * The bank details for the payment message. Stored in site_settings under 'payment', which only admins can read
 * (migration 20261206000012_private_bank_details.sql). Pass a signed-in admin's client.
 */
export async function getBankDetails(supabase: SupabaseClient): Promise<BankDetails> {
  const { data } = await supabase.from("site_settings").select("value").eq("key", "payment").maybeSingle();
  return { ...EMPTY_BANK, ...((data?.value as Partial<BankDetails> | null) ?? {}) };
}
