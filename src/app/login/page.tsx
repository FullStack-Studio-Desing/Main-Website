import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Blocked } from "@/components/studio/Blocked";
import { AuthShell } from "@/components/studio/AuthShell";
import { LoginForm } from "@/components/studio/LoginForm";
import { buttonVariants } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSession } from "@/lib/portal/session";

export const metadata: Metadata = {
  title: "Sign in · FullStack Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (isSupabaseConfigured()) {
    const session = await getSession();
    if (session.kind === "ready" && session.profile.role === "admin") redirect("/admin");
    if (session.kind === "ready") redirect("/portal");
  }

  return (
    <AuthShell
      title="Welcome back"
      lede="Sign in to your client portal to see projects, tickets, payments, and meetings."
      notice={!isSupabaseConfigured() ? <Blocked session={{ kind: "unconfigured" }} /> : null}
      footer={
        <>
          <Link href="/forgot-password" className={buttonVariants({ variant: "outline", className: "h-10 w-full" })}>
            Forgot password
          </Link>
          <p>
            Not a client yet?{" "}
            <Link href="/#contact" className="font-medium text-foreground underline-offset-4 hover:underline">
              Start a project
            </Link>
          </p>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
