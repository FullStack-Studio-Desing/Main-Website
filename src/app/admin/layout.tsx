import type { Metadata } from "next";
import { headers } from "next/headers";
import { StudioShell, type StudioNavItem } from "@/components/studio/shell";
import { Toaster } from "@/components/ui/sonner";
import { ticketCounts } from "@/lib/portal/ticket-queries";
import { requireAdmin } from "@/lib/portal/session";
import { countPendingMeetingRequests } from "@/lib/portal/meeting-queries";

export const metadata: Metadata = {
  title: "CRM · FullStack Studio",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const nav: StudioNavItem[] = [
  { href: "/admin", label: "Dashboard", tabLabel: "Home", icon: "home", tab: true },
  { href: "/admin/clients", label: "Clients", icon: "clients", tab: true },
  { href: "/admin/projects", label: "Projects", icon: "projects" },
  { href: "/admin/tickets", label: "Support", icon: "support", tab: true },
  {
    href: "/admin/payments",
    label: "Payments",
    icon: "payments",
    tab: true,
    // Invoice detail pages and the old invoices route belong to this section.
    match: ["/admin/invoices"],
  },
  { href: "/admin/config", label: "Config", icon: "config" },
];

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAdmin();
  const pathname = (await headers()).get("x-pathname") ?? "";

  let supportBadge: number | undefined;
  let meetingBadge = 0;
  if (session.kind === "ready") {
    const [counts, meetings] = await Promise.all([ticketCounts({}), countPendingMeetingRequests()]);
    if (counts.ok) supportBadge = counts.data.adminInbox;
    meetingBadge = meetings;
  }

  const navItems = nav.map((item) => {
    if (item.href === "/admin/tickets" && supportBadge && supportBadge > 0) return { ...item, badge: supportBadge };
    // Pending meeting requests wait on the dashboard.
    if (item.href === "/admin" && meetingBadge > 0) return { ...item, badge: meetingBadge };
    return item;
  });

  return (
    <StudioShell
      homeHref="/admin"
      pathname={pathname}
      email={session.kind === "ready" ? session.email : undefined}
      preview={session.kind === "unconfigured"}
      nav={navItems}
      wide
    >
      {children}
      <Toaster position="top-right" />
    </StudioShell>
  );
}
