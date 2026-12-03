import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/studio/AuthShell";
import { ResetPasswordForm } from "@/components/studio/PasswordForms";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Choose a new password · FullStack Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  // The emailed link signs the user in through /auth/confirm first; without that session the link expired.
  if (!isSupabaseConfigured()) redirect("/forgot-password");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/forgot-password?expired=1");

  return (
    <AuthShell
      title="Choose a new password"
      lede={`Set a new password for ${data.user.email ?? "your account"}.`}
      footer={
        <p>
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
