import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, CreditCard, FolderKanban, LifeBuoy, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";
import { Blocked } from "@/components/studio/Blocked";
import { LoginForm } from "@/components/studio/LoginForm";
import { brand } from "@/data/site-copy";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSession } from "@/lib/portal/session";

export const metadata: Metadata = {
  title: "Sign in · FullStack Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const features: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: FolderKanban, title: "Projects & progress", body: "Every task, update, and file, live." },
  { icon: LifeBuoy, title: "Support tickets", body: "Ask for changes and track them to done." },
  { icon: CreditCard, title: "Invoices & payments", body: "Pay securely and keep every receipt." },
  { icon: CalendarDays, title: "Meetings", body: "Request a time and join with one click." },
];

// Preview bar on the brand panel: done / in progress / blocked / to do.
const previewSegments = [
  { width: "48%", className: "bg-[var(--color-neon)]" },
  { width: "24%", className: "bg-sky-400" },
  { width: "8%", className: "bg-rose-400" },
  { width: "20%", className: "bg-white/20" },
];

export default async function LoginPage() {
  if (isSupabaseConfigured()) {
    const session = await getSession();
    if (session.kind === "ready" && session.profile.role === "admin") redirect("/admin");
    if (session.kind === "ready") redirect("/portal");
  }

  return (
    <main className="studio-app grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <BrandPanel />

      <section className="flex flex-col px-5 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-foreground lg:hidden">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--color-forest)]">
              <LogoMark className="size-5" tone="neon" />
            </span>
            <span className="text-base font-semibold tracking-tight">{brand.shortName}</span>
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to website
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-12">
          {!isSupabaseConfigured() ? <Blocked session={{ kind: "unconfigured" }} /> : null}
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to your client portal to see projects, tickets, payments, and meetings.
            </p>
          </div>

          <LoginForm />

          <div className="space-y-3 border-t pt-6 text-center text-sm text-muted-foreground">
            <p>
              Trouble signing in?{" "}
              <a
                href={`mailto:${brand.email}?subject=${encodeURIComponent("Portal sign-in help")}`}
                className="font-medium text-foreground underline-offset-4 hover:underline"
              >
                Email {brand.email}
              </a>
            </p>
            <p>
              Not a client yet?{" "}
              <Link href="/#contact" className="font-medium text-foreground underline-offset-4 hover:underline">
                Start a project
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {brand.name} · {brand.hours}
        </p>
      </section>
    </main>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden flex-col items-center justify-center overflow-hidden bg-[var(--color-forest)] p-10 pb-20 text-center text-[var(--color-paper)] lg:flex xl:p-14 xl:pb-24">
      <div className="flex w-full max-w-xl flex-col items-center space-y-10">
        <div className="flex flex-col items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="size-9" tone="neon" />
            <span className="text-xl font-semibold tracking-tight">{brand.shortName}</span>
          </Link>
          <h2 className="font-display text-6xl uppercase leading-[0.9] tracking-[-0.01em] xl:text-7xl">
          Your project,
          <br />
          <span className="text-[var(--color-neon)]">in one place.</span>
          </h2>
        </div>

        <ul className="grid gap-5 text-left sm:grid-cols-2">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#68ef3f]/15 text-[var(--color-neon)]">
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-sm text-[var(--color-sage)]">{body}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left" aria-hidden>
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium">Website redesign</span>
            <span className="text-2xl font-semibold tabular-nums text-[var(--color-neon)]">72%</span>
          </div>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-white/10">
            {previewSegments.map((segment) => (
              <span key={segment.width + segment.className} className={segment.className} style={{ width: segment.width }} />
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-[var(--color-sage)]">
            <span>6 done</span>
            <span>3 in progress</span>
            <span>1 blocked</span>
          </div>
        </div>
      </div>

      <p className="absolute inset-x-0 bottom-10 text-sm text-[var(--color-sage)]">{brand.location}</p>
    </aside>
  );
}
