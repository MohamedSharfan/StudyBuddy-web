export type AdminStudent = {
  id: string;
  display_name: string;
  username: string | null;
  student_code: string;
  email: string | null;
  phone: string | null;
  grade: number;
  province: string | null;
  avatar_url: string | null;
  coins: number;
  streak_days: number;
  current_rank: string;
  created_at: string;
  last_activity_day: string | null;
  unlocked_subjects: string[];
  pending_requests: number;
  completions: number;
  is_admin: boolean;
  /** Premium of the current package: requested | active | expired | revoked | free, or null when never asked. */
  premium_status: string | null;
  total_count: number;
};

export type AdminPremiumRow = {
  user_id: string;
  display_name: string;
  student_code: string;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  registered_at: string;
  purchase_id: number | null;
  reference: string | null;
  package_name: string;
  price: number;
  payment_status: "unpaid" | "pending" | "verified" | "rejected";
  access_status: "free" | "active" | "expired" | "revoked";
  payment_reference: string | null;
  admin_notes: string;
  activated_at: string | null;
  expires_at: string | null;
  whatsapp_opened_at: string | null;
  updated_at: string;
  total_count: number;
};

export type AdminPurchase = {
  id: number;
  user_id: string;
  package_code: string;
  reference: string;
  package_name: string;
  price: number;
  subjects: string[];
  grades: number[] | null;
  phone: string | null;
  payment_status: "unpaid" | "pending" | "verified" | "rejected";
  access_status: "free" | "active" | "revoked";
  payment_reference: string | null;
  admin_notes: string | null;
  activated_at: string | null;
  expires_at: string | null;
  verified_at: string | null;
  whatsapp_opened_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AdminPremiumEvent = { id: number; action: string; details: Record<string, unknown> | null; created_at: string; admin: string | null };

export type AdminPremiumStats = { requested: number; pending: number; active: number; expired: number; revoked: number; revenue: number };
