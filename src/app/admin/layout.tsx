import type { Metadata } from "next";
import { headers } from "next/headers";
import { StudioShell, type StudioNavItem } from "@/components/studio/shell";
import { Toaster } from "@/components/ui/sonner";
import { ticketCounts } from "@/lib/portal/ticket-queries";
import { requireAdmin } from "@/lib/portal/session";
import { countPendingMeetingRequests } from "@/lib/portal/meeting-queries";
import { loadAdminInbox } from "@/lib/portal/notification-queries";
import { AdminNotificationsProvider } from "@/components/studio/NotificationBell";
import { unreadEmailCount } from "@/server/email/store";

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
  { href: "/admin/email", label: "Email", icon: "mail" },
  {
    href: "/admin/payments",
    label: "Payments",
    icon: "payments",
    tab: true,
    // Invoice detail pages and the old invoices route belong to this section.
    match: ["/admin/invoices"],
  },
  { href: "/admin/notifications", label: "Notifications", icon: "bell" },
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
  let emailBadge = 0;
  let inbox: Awaited<ReturnType<typeof loadAdminInbox>> = { items: [], unread: 0 };
  if (session.kind === "ready") {
    const [counts, meetings, notifications, unreadEmail] = await Promise.all([
      ticketCounts({}),
      countPendingMeetingRequests(),
      loadAdminInbox(session.userId),
      unreadEmailCount().catch(() => 0),
    ]);
    emailBadge = unreadEmail;
    if (counts.ok) supportBadge = counts.data.adminInbox;
    meetingBadge = meetings;
    inbox = notifications;
  }

  const navItems = nav.map((item) => {
    if (item.href === "/admin/tickets" && supportBadge && supportBadge > 0) return { ...item, badge: supportBadge };
    // Pending meeting requests wait on the dashboard.
    if (item.href === "/admin" && meetingBadge > 0) return { ...item, badge: meetingBadge };
    if (item.href === "/admin/notifications" && inbox.unread > 0) return { ...item, badge: inbox.unread };
    if (item.href === "/admin/email" && emailBadge > 0) return { ...item, badge: emailBadge };
    return item;
  });

  return (
    <AdminNotificationsProvider initial={inbox}>
    <StudioShell
      homeHref="/admin"
      pathname={pathname}
      email={session.kind === "ready" ? session.email : undefined}
      preview={session.kind === "unconfigured"}
      nav={navItems}
      wide
      bell
    >
      {children}
      <Toaster position="top-right" />
    </StudioShell>
    </AdminNotificationsProvider>
  );
}
