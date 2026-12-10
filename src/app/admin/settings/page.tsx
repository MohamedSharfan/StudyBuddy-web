import { BankDetailsForm, PremiumPackageForm } from "@/components/admin/PremiumForms";
import { getBankDetails } from "@/lib/bank";
import { packageLines } from "@/lib/premium-offer";
import { AddAdminForm, RemoveAdminButton, SettingsForm } from "@/components/admin/SettingsForms";
import { catalog, gradeName } from "@/lib/catalog";
import { DEFAULT_FREE_CHAPTERS } from "@/lib/premium";
import { Avatar, Badge, PageHeader } from "@/components/admin/ui";
import { getViewer, getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-a-border py-6 first:border-t-0 first:pt-0 lg:grid-cols-[280px_1fr] lg:gap-8">
      <div>
        <h2 className="text-[0.9375rem] font-semibold">{title}</h2>
        <p className="mt-1 text-[0.8125rem] text-a-muted">{description}</p>
      </div>
      <div className="a-card min-w-0">{children}</div>
    </section>
  );
}

export default async function AdminSettings() {
  const supabase = await getDb();
  const [settings, viewer, { data: admins }, bank] = await Promise.all([
    getSettings(),
    getViewer(),
    supabase.from("admin_users").select("user_id, created_at"),
    getBankDetails(supabase),
  ]);
  const ids = (admins ?? []).map((a) => a.user_id);
  const [{ data: people }, { data: emails }] = ids.length
    ? await Promise.all([
        supabase.from("profiles").select("id, display_name, avatar_url").in("id", ids),
        supabase.from("student_private").select("user_id, email").in("user_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const emailOf = new Map((emails ?? []).map((e) => [e.user_id, e.email as string]));

  return (
    <>
      <PageHeader title="Settings" description="StudyBuddy Premium, contact details students see, the announcement banner, and who can use this admin panel." />
      <div className="max-w-5xl">
        <Section
          title="Premium package"
          description="What StudyBuddy Premium costs, what it unlocks and until when. While Premium is off the whole website stays free."
        >
          <PremiumPackageForm
            pkg={settings.premium}
            phoneLogin={settings.auth.phone}
            subjects={catalog.subjects
              .filter((s) => s.level === "O/L")
              .map((s) => ({
                id: s.id,
                label: `${s.name} · ${s.medium}`,
                free: settings.freeChapters[s.id] ?? DEFAULT_FREE_CHAPTERS,
                chapters: s.grades.map((g) => `${gradeName(s, g.grade)}: ${g.chapters.length} chapters`).join(" · "),
              }))}
          />
        </Section>

        <Section
          title="Bank details"
          description="Where students pay for Premium. They fill in the payment message you copy from the Premium pages and send on WhatsApp. Only admins can see them: they're never shown on the website."
        >
          <BankDetailsForm bank={bank} pkg={settings.premium} subjectsLine={packageLines(settings.premium).subjects} />
        </Section>

        <Section title="Contact and announcement" description="Students' Premium WhatsApp messages go to this number. The announcement shows as a banner across the student app.">
          <SettingsForm settings={settings} />
        </Section>

        <Section title="Admins" description="Admins can see analytics, manage students and unlock subjects. The person must have signed in to the website once before you can add them.">
          <ul className="divide-y divide-a-border">
            {(people ?? []).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <Avatar name={p.display_name} url={p.avatar_url} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{p.display_name}</span>
                    {p.id === viewer?.userId && <Badge>You</Badge>}
                  </span>
                  <span className="block truncate text-xs text-a-muted">{emailOf.get(p.id)}</span>
                </span>
                {p.id !== viewer?.userId && <RemoveAdminButton userId={p.id} name={p.display_name} />}
              </li>
            ))}
          </ul>
          <div className="border-t border-a-border p-4 sm:p-5">
            <AddAdminForm />
          </div>
        </Section>
      </div>
    </>
  );
}
