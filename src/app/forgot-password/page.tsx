import type { Metadata } from "next";
import Link from "next/link";
import { Blocked } from "@/components/studio/Blocked";
import { AuthShell } from "@/components/studio/AuthShell";
import { ForgotPasswordForm } from "@/components/studio/PasswordForms";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Forgot password · FullStack Studio",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <AuthShell
      title="Forgot password"
      lede="Enter the email you sign in with and we'll send you a link to choose a new password."
      notice={!isSupabaseConfigured() ? <Blocked session={{ kind: "unconfigured" }} /> : null}
      footer={
        <p>
          Remembered it?{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm expired={expired === "1"} />
    </AuthShell>
  );
}
