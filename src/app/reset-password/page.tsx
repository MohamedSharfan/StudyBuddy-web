import Link from "@/components/ui/Link";
import { Logo } from "@/components/ui/Logo";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata = { title: "Choose a new password", robots: { index: false } };

/** Opened from the "reset your password" email (through /auth/callback, which signs the student in). */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const user = supabase ? await getAuthUser(supabase) : null;

  return (
    <div className="min-h-dvh flex items-center justify-center p-5">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="glass p-6 sm:p-8">
          <h1 className="display text-2xl font-bold">Choose a new password</h1>
          {user ? (
            <>
              <p className="text-sm text-muted mt-1 mb-6">{user.email ? `For ${user.email}. ` : ""}Use at least 6 characters.</p>
              <ResetPasswordForm />
            </>
          ) : (
            <>
              <p className="text-sm text-muted mt-2">
                This page opens from the link in the &ldquo;reset your password&rdquo; email. That link has expired or was opened in another browser.
              </p>
              <Link href="/login/admin?mode=forgot" className="btn btn-gold w-full mt-6">
                Send me a new link
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
