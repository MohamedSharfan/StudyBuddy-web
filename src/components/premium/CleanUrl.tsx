"use client";

import { useEffect } from "react";

/** Swaps the address bar to `to` without a reload, so refreshing doesn't repeat a one-time step. */
export function CleanUrl({ to }: { to: string }) {
  useEffect(() => {
    window.history.replaceState(window.history.state, "", to);
  }, [to]);
  return null;
}
