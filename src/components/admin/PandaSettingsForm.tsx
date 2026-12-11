"use client";

import { startTransition, useActionState, useEffect } from "react";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { adminSavePandaSettings, type FormState } from "@/app/actions";
import type { PandaSettings } from "@/lib/settings";
import { useAdminRefresh } from "./useAdminRefresh";

export function PandaSettingsForm({ panda, betaCodes }: { panda: PandaSettings; betaCodes: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminSavePandaSettings, {});
  const refresh = useAdminRefresh();
  useEffect(() => {
    if (state.at) void refresh({ settings: true });
  }, [state.at, refresh]);
  return (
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
            <label className="a-label" htmlFor="panda-audience">
              Who can use AI Panda
            </label>
            <select id="panda-audience" name="audience" defaultValue={panda.audience} className="a-input">
              <option value="admins">Admins only (testing)</option>
              <option value="beta">Admins and beta students (listed below)</option>
              <option value="students">Every signed-in student</option>
              <option value="off">Nobody (switched off)</option>
            </select>
            <p className="a-help">The Panda button shows on every page for these people. Students only get answers from chapters they can open.</p>
          </div>
          <div>
            <label className="a-label" htmlFor="panda-min">
              Note match needed (0.30–0.95)
            </label>
            <input id="panda-min" name="minSimilarity" type="number" step="0.01" min="0.3" max="0.95" defaultValue={panda.minSimilarity} className="a-input" />
            <p className="a-help">
              Panda trusts the notes when the best one matches 0.80 or better. Below that, a quick AI check picks the notes that really answer the question and decides whether the web is needed; this number is only used when that check isn&apos;t available.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="a-label" htmlFor="panda-beta">
              Beta students
            </label>
            <textarea
              id="panda-beta"
              name="betaCodes"
              rows={2}
              defaultValue={betaCodes.join(", ")}
              placeholder="SB-7K3QXM, SB-P2LH9D"
              className="a-input font-mono"
            />
            <p className="a-help">
              Student codes (from their profile), separated by commas or spaces. Used when &ldquo;Admins and beta students&rdquo; is picked: try Panda with a small group and read their 👍 / 👎 below before opening it to everyone. Only admins can see this list.
            </p>
          </div>
          <div>
            <label className="a-label" htmlFor="panda-student-day">
              Questions per student a day
            </label>
            <input id="panda-student-day" name="studentDailyLimit" type="number" step="1" min="0" max="1000" defaultValue={panda.studentDailyLimit} className="a-input" />
            <p className="a-help">
              Resets at midnight Sri Lanka time. Students see how many they have left once 5 or fewer remain. 0 means no daily limit (the limit of 40 an hour still applies). Admins have no limit.
            </p>
          </div>
          <div>
            <label className="a-label" htmlFor="panda-site-day">
              AI answers a day, whole site
            </label>
            <input id="panda-site-day" name="siteDailyLimit" type="number" step="1" min="0" max="1000000" defaultValue={panda.siteDailyLimit} className="a-input" />
            <p className="a-help">
              Keeps the free AI quota from running out mid-day. When it is reached, students get a friendly &ldquo;Panda is resting, back after midnight&rdquo; message; admins can still ask. Reused answers don&apos;t count. 0 means no limit.
            </p>
          </div>
        </div>
        {state.error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-a-danger-soft px-3 py-2 text-[0.8125rem] text-a-danger">
            <CircleAlert size={15} /> {state.error}
          </p>
        )}
        {state.ok && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-a-success-soft px-3 py-2 text-[0.8125rem] text-a-success">
            <CircleCheck size={15} /> {state.message}
          </p>
        )}
      </div>
      <div className="flex justify-end border-t border-a-border bg-a-subtle px-4 py-3 sm:px-5 rounded-b-xl">
        <button className="a-btn a-btn-primary" disabled={pending}>
          {pending && <Loader2 size={15} className="animate-spin" />} Save changes
        </button>
      </div>
    </form>
  );
}
