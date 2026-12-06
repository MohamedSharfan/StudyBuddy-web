"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { useAdminRefresh } from "./useAdminRefresh";
import { Check, CircleAlert, CircleCheck, Copy, Loader2 } from "lucide-react";
import { premiumAction, premiumBulkExpiry, saveBankDetails, savePremiumPackage, type PremiumFormState } from "@/app/admin/premium/actions";
import { paymentReply, type BankDetails, type PremiumPackage } from "@/lib/premium";

/** After a successful save, re-render the page with the new data (the actions don't revalidate paths). */
function useRefreshOnSuccess(state: PremiumFormState, settings = false) {
  const refresh = useAdminRefresh();
  useEffect(() => {
    if (state.at) void refresh({ settings });
  }, [state.at, refresh, settings]);
}

function Status({ state }: { state: PremiumFormState }) {
  if (state.error)
    return (
      <p role="alert" className="flex items-start gap-2 rounded-lg bg-a-danger-soft px-3 py-2 text-[0.8125rem] text-a-danger">
        <CircleAlert size={15} className="mt-0.5 shrink-0" /> {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="flex items-start gap-2 rounded-lg bg-a-success-soft px-3 py-2 text-[0.8125rem] text-a-success">
        <CircleCheck size={15} className="mt-0.5 shrink-0" /> {state.message}
      </p>
    );
  return null;
}

const Check2 = ({ name, children, defaultChecked }: { name: string; children: React.ReactNode; defaultChecked?: boolean }) => (
  <label className="flex items-center gap-2 text-[0.8125rem] text-a-fg">
    <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-[var(--a-accent)]" /> {children}
  </label>
);

function Submit({ pending, children, tone = "primary" }: { pending: boolean; children: React.ReactNode; tone?: "primary" | "secondary" | "danger" }) {
  return (
    <button className={`a-btn a-btn-${tone}`} disabled={pending}>
      {pending && <Loader2 size={15} className="animate-spin" />} {children}
    </button>
  );
}

/** One Premium action on a student (activate, payment, expiry, revoke, note). */
function ActionForm({ op, user, tone, label, children }: { op: string; user: string; tone?: "primary" | "secondary" | "danger"; label: string; children: React.ReactNode }) {
  const [state, action, pending] = useActionState<PremiumFormState, FormData>(premiumAction, {});
  useRefreshOnSuccess(state);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="user" value={user} />
      {children}
      <Status state={state} />
      <Submit pending={pending} tone={tone}>
        {label}
      </Submit>
    </form>
  );
}

const NoteInput = ({ id, placeholder = "Optional note" }: { id: string; placeholder?: string }) => (
  <div>
    <label className="a-label" htmlFor={id}>
      Note
    </label>
    <input id={id} name="note" placeholder={placeholder} className="a-input" maxLength={500} />
  </div>
);

export function ActivateForm({ user, defaultExpiry, again }: { user: string; defaultExpiry: string | null; again?: boolean }) {
  return (
    <ActionForm op="activate" user={user} label={again ? "Unlock again" : "Unlock Premium"}>
      <div>
        <label className="a-label" htmlFor="act-exp">
          Access until (last day)
        </label>
        <input id="act-exp" name="expires" type="date" defaultValue={defaultExpiry ?? ""} className="a-input sm:max-w-[220px]" />
        <p className="a-help">Leave as is to use the package date.</p>
      </div>
      <NoteInput id="act-note" placeholder="Optional note, e.g. paid by parent" />
    </ActionForm>
  );
}

export function ExpiryForm({ user, current }: { user: string; current: string | null }) {
  return (
    <ActionForm op="expiry" user={user} tone="secondary" label="Change date">
      <div>
        <label className="a-label" htmlFor="exp-date">
          Access until (last day)
        </label>
        <input id="exp-date" name="expires" type="date" required defaultValue={current ?? ""} className="a-input" />
        <p className="a-help">Extend or shorten this student&apos;s access. Access ends at midnight (Sri Lanka time) after this day.</p>
      </div>
      <NoteInput id="exp-note" />
    </ActionForm>
  );
}

export function RevokeForm({ user }: { user: string }) {
  return (
    <ActionForm op="revoke" user={user} tone="danger" label="Lock again">
      <NoteInput id="rev-note" placeholder="Reason (for the history)" />
      <Check2 name="confirm">Yes, lock the premium chapters for this student now</Check2>
    </ActionForm>
  );
}

export function NoteForm({ user }: { user: string }) {
  return (
    <ActionForm op="note" user={user} tone="secondary" label="Add note">
      <textarea name="note" rows={2} required maxLength={500} placeholder="e.g. Paid by parent" className="a-input" aria-label="Note" />
    </ActionForm>
  );
}

export function BulkExpiryForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState<PremiumFormState, FormData>(premiumBulkExpiry, {});
  useRefreshOnSuccess(state);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="a-label" htmlFor="bulk-exp">
          New last day for every active student
        </label>
        <input id="bulk-exp" name="expires" type="date" required defaultValue={current ?? ""} className="a-input sm:max-w-[220px]" />
      </div>
      <Check2 name="confirm">Change the access date of all active students</Check2>
      <Status state={state} />
      <Submit pending={pending} tone="secondary">
        Update all
      </Submit>
    </form>
  );
}

export function CopyBlock({ title, text, hint }: { title: string; text: string; hint?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="rounded-lg border border-a-border">
      <div className="flex items-center justify-between gap-2 border-b border-a-border px-3 py-2">
        <p className="text-[0.8125rem] font-medium text-a-fg">{title}</p>
        <button
          type="button"
          className="a-btn a-btn-secondary a-btn-sm"
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => {
              setDone(true);
              setTimeout(() => setDone(false), 1500);
            });
          }}
        >
          {done ? <Check size={13} /> : <Copy size={13} />} {done ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-h-64 overflow-auto whitespace-pre-wrap px-3 py-2 font-sans text-[0.8125rem] text-a-muted">{text}</pre>
      {hint && <p className="border-t border-a-border px-3 py-2 text-xs text-a-faint">{hint}</p>}
    </div>
  );
}

type SubjectOption = { id: string; label: string; free: number; chapters: string };

export function PremiumPackageForm({ pkg, subjects, phoneLogin }: { pkg: PremiumPackage; subjects: SubjectOption[]; phoneLogin: boolean }) {
  const [state, action, pending] = useActionState<PremiumFormState, FormData>(savePremiumPackage, {});
  useRefreshOnSuccess(state, true);
  return (
    // Submitted by hand so a refused save (e.g. no expiry date) keeps every change typed (React resets
    // forms that use action={…}).
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div className="space-y-5 p-4 sm:p-5">
        <div className="rounded-lg border border-a-border bg-a-subtle p-3">
          <Check2 name="enabled" defaultChecked={pkg.enabled}>
            <b>Premium on</b>: lock the premium chapters and turn on sign-in and progress
          </Check2>
          <p className="a-help !mt-1.5 pl-6">Off: the whole website is free and works without accounts (as it is now). Needs the access expiry date.</p>
        </div>

        <div className="rounded-lg border border-a-border p-3">
          <Check2 name="phone_login" defaultChecked={phoneLogin}>
            <b>Sign in with a mobile number</b>: students get a 6-digit code by SMS, no email needed
          </Check2>
          <p className="a-help !mt-1.5 pl-6">
            Turn this on only after setting up SMS in Supabase (Authentication → Sign In / Providers → Phone, with an SMS provider such as Twilio). Each code is one
            SMS, charged by the provider. Google and email sign-in always stay available.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="a-label" htmlFor="pkg-name">
              Package name
            </label>
            <input id="pkg-name" name="name" defaultValue={pkg.name} className="a-input" maxLength={60} />
          </div>
          <div>
            <label className="a-label" htmlFor="pkg-price">
              Price (Rs.)
            </label>
            <input id="pkg-price" name="price" type="number" min={0} step={1} defaultValue={pkg.price} className="a-input" />
          </div>
          <div>
            <label className="a-label" htmlFor="pkg-exp">
              Access until (last day of the exams)
            </label>
            <input id="pkg-exp" name="expires_on" type="date" defaultValue={pkg.expires_on ?? ""} className="a-input" />
            <p className="a-help">Shown to students. Access ends at midnight (Sri Lanka time) after this day. Changing it here affects new activations; use “Update all” on the Premium page for students already active.</p>
          </div>
          <div>
            <label className="a-label" htmlFor="pkg-desc">
              Short description
            </label>
            <input id="pkg-desc" name="description" defaultValue={pkg.description} className="a-input" maxLength={160} />
          </div>
          <div>
            <label className="a-label" htmlFor="pkg-ps">
              Offer starts <span className="font-normal text-a-faint">(optional)</span>
            </label>
            <input id="pkg-ps" name="promo_start" type="date" defaultValue={pkg.promo_start ?? ""} className="a-input" />
          </div>
          <div>
            <label className="a-label" htmlFor="pkg-pe">
              Offer ends <span className="font-normal text-a-faint">(optional)</span>
            </label>
            <input id="pkg-pe" name="promo_end" type="date" defaultValue={pkg.promo_end ?? ""} className="a-input" />
            <p className="a-help">After this day new students can&apos;t ask for Premium; students already active keep it.</p>
          </div>
        </div>

        <Check2 name="available" defaultChecked={pkg.available}>
          Students can ask for Premium now
        </Check2>

        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="a-label">Grades</legend>
            <div className="flex gap-4">
              {[10, 11].map((g) => (
                <label key={g} className="flex items-center gap-2 text-[0.8125rem]">
                  <input type="checkbox" name="grades" value={g} defaultChecked={pkg.grades.includes(g)} className="h-4 w-4 accent-[var(--a-accent)]" /> Grade {g}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div>
          <p className="a-label">Subjects and free chapters</p>
          <p className="a-help !mt-0 mb-2">Tick the subjects (each medium separately) that Premium unlocks. Free chapters: how many chapters of each grade anyone can open.</p>
          <div className="overflow-x-auto rounded-lg border border-a-border">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>In Premium</th>
                  <th>Free chapters per grade</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <span className="font-medium text-a-fg">{s.label}</span>
                      <span className="block text-xs text-a-muted">{s.chapters}</span>
                    </td>
                    <td>
                      <input type="checkbox" name="subjects" value={s.id} defaultChecked={pkg.subjects.includes(s.id)} aria-label={`${s.label} in Premium`} className="h-4 w-4 accent-[var(--a-accent)]" />
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          name={`free_${s.id}`}
                          type="number"
                          min={0}
                          max={99}
                          defaultValue={s.free >= 999 ? 3 : s.free}
                          aria-label={`${s.label} free chapters`}
                          className="a-input !w-20"
                        />
                        <label className="flex items-center gap-1.5 text-[0.8125rem]">
                          <input type="checkbox" name={`allfree_${s.id}`} defaultChecked={s.free >= 999} className="h-4 w-4 accent-[var(--a-accent)]" /> Whole subject free
                        </label>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <Status state={state} />
      </div>
      <div className="flex justify-end rounded-b-xl border-t border-a-border bg-a-subtle px-4 py-3 sm:px-5">
        <Submit pending={pending}>Save Premium package</Submit>
      </div>
    </form>
  );
}

/** Admin → Settings: where students pay. Fills in the payment message on the Premium pages. */
export function BankDetailsForm({ bank, pkg, subjectsLine }: { bank: BankDetails; pkg: PremiumPackage; subjectsLine: string }) {
  const [state, action, pending] = useActionState<PremiumFormState, FormData>(saveBankDetails, {});
  useRefreshOnSuccess(state);
  const [draft, setDraft] = useState(bank);
  const field = (name: keyof BankDetails, label: string, placeholder: string, optional = false) => (
    <div>
      <label className="a-label" htmlFor={`bank-${name}`}>
        {label} {optional && <span className="font-normal text-a-faint">(optional)</span>}
      </label>
      <input
        id={`bank-${name}`}
        name={name}
        value={draft[name]}
        placeholder={placeholder}
        className="a-input"
        maxLength={name === "account_number" ? 40 : 80}
        autoComplete="off"
        // Controlled, so a refused save (React resets forms after each submit) keeps what was typed.
        onChange={(e) => setDraft((d) => ({ ...d, [name]: e.target.value }))}
      />
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("bank", "Bank", "e.g. Bank of Ceylon")}
        {field("account_name", "Account name", "Name on the account")}
        {field("account_number", "Account number", "Account number")}
        {field("branch", "Branch", "e.g. Kandy", true)}
      </div>
      <CopyBlock
        title="Payment message (preview)"
        text={paymentReply(pkg, subjectsLine, {
          bank: draft.bank.trim(),
          account_name: draft.account_name.trim(),
          account_number: draft.account_number.trim(),
          branch: draft.branch.trim(),
        })} hint="The same message, ready to copy, is on the Premium page and on each student's page." />
      <Status state={state} />
      <Submit pending={pending}>Save bank details</Submit>
    </form>
  );
}
