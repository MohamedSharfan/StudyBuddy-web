import { AppShell } from "@/components/shell/AppShell";
import { PandaLauncher } from "@/components/panda/PandaLauncher";
import { canUsePanda } from "@/lib/panda/access";
import { PremiumProvider } from "@/components/premium/PremiumProvider";
import { getMedium, studyHref } from "@/lib/prefs";
import { buildOffer } from "@/lib/premium-offer";
import { getViewer } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [viewer, settings, medium, href] = await Promise.all([getViewer(), getSettings(), getMedium(), studyHref()]);
  const launch = { accounts: settings.premium.enabled, signedIn: Boolean(viewer) };
  return (
    <PremiumProvider launch={launch} offer={buildOffer(settings, viewer)}>
      <AppShell viewer={viewer} settings={settings} studyHref={href} mediumName={medium?.name ?? null}>
        {children}
      </AppShell>
      {(await canUsePanda(viewer, settings)) && <PandaLauncher firstName={viewer?.profile?.display_name?.split(" ")[0] || "there"} />}
    </PremiumProvider>
  );
}
