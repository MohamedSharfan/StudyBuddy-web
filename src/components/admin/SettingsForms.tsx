"use client";

import { startTransition, useActionState, useEffect, useTransition } from "react";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { adminAddAdmin, adminRemoveAdmin, adminSaveSettings, type FormState } from "@/app/actions";
import type { SiteSettings } from "@/lib/settings";
import { useAdminRefresh } from "./useAdminRefresh";

function Status({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="flex items-center gap-2 rounded-lg bg-a-danger-soft px-3 py-2 text-[0.8125rem] text-a-danger">
        <CircleAlert size={15} /> {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="flex items-center gap-2 rounded-lg bg-a-success-soft px-3 py-2 text-[0.8125rem] text-a-success">
        <CircleCheck size={15} /> {state.message}
      </p>
    );
  return null;
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminSaveSettings, {});
  const refresh = useAdminRefresh();
  useEffect(() => {
    if (state.at) void refresh({ settings: true });
  }, [state.at, refresh]);
  return (
    // Submitted by hand so a refused save keeps what was typed (React resets forms that use action={…}).
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="a-label" htmlFor="whatsapp">
              WhatsApp number
            </label>
            <input id="whatsapp" name="whatsapp" defaultValue={settings.contact.whatsapp} placeholder="+94 77 123 4567" className="a-input" inputMode="tel" />
            <p className="a-help">The official StudyBuddy WhatsApp. Students’ Premium messages go to this number (empty: the tutor’s number).</p>
          </div>
          <div>
            <label className="a-label" htmlFor="message">
              Pre-filled message
            </label>
            <input id="message" name="message" defaultValue={settings.contact.message} className="a-input" />
            <p className="a-help">The student&apos;s code is added to the end automatically.</p>
          </div>
        </div>
        <div>
          <label className="a-label" htmlFor="announcement">
            Announcement banner
          </label>
          <input id="announcement" name="announcement" defaultValue={settings.announcement.text} placeholder="e.g. Grade 11 past papers updated" className="a-input" maxLength={200} />
          <label className="mt-2.5 flex items-center gap-2 text-[0.8125rem] text-a-fg">
            <input type="checkbox" name="announcement_active" defaultChecked={settings.announcement.active} className="h-4 w-4 accent-[var(--a-accent)]" /> Show the banner to
            students
          </label>
        </div>
        <Status state={state} />
      </div>
      <div className="flex justify-end border-t border-a-border bg-a-subtle px-4 py-3 sm:px-5 rounded-b-xl">
        <button className="a-btn a-btn-primary" disabled={pending}>
          {pending && <Loader2 size={15} className="animate-spin" />} Save changes
        </button>
      </div>
    </form>
  );
}

export function AddAdminForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(adminAddAdmin, {});
  const refresh = useAdminRefresh();
  useEffect(() => {
    if (state.at) void refresh();
  }, [state.at, refresh]);
  return (
    <form action={action} className="space-y-3">
      <label className="a-label" htmlFor="new-admin">
        Add an admin
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="new-admin" name="email" type="email" required placeholder="Email of someone who has signed in once" className="a-input min-w-0 flex-1" />
        <button className="a-btn a-btn-secondary" disabled={pending}>
          {pending && <Loader2 size={15} className="animate-spin" />} Add admin
        </button>
      </div>
      <Status state={state} />
    </form>
  );
}

export function RemoveAdminButton({ userId, name }: { userId: string; name?: string }) {
  const [pending, start] = useTransition();
  const refresh = useAdminRefresh();
  return (
    <button
      type="button"
      className="a-btn a-btn-danger a-btn-sm"
      disabled={pending}
      onClick={() => {
        if (confirm(`Remove admin access for ${name ?? "this person"}?`)) start(() => adminRemoveAdmin(userId).then(() => refresh()));
      }}
    >
      {pending && <Loader2 size={13} className="animate-spin" />} Remove
    </button>
  );
}
