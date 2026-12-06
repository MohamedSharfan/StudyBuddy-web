"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

/**
 * Shows fresh data after an admin change. Admin server actions don't revalidate paths themselves (doing so could
 * leave the button spinning), so the page refreshes here; `settings` also clears the cached site settings.
 */
export function useAdminRefresh() {
  const router = useRouter();
  return useCallback(
    async (opts?: { settings?: boolean }) => {
      if (opts?.settings) await fetch("/api/admin/settings-cache", { method: "POST" }).catch(() => undefined);
      router.refresh();
    },
    [router],
  );
}
