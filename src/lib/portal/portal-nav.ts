import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSchemaError } from "@/lib/portal/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ticketCounts } from "@/lib/portal/ticket-queries";
import type { StudioNavItem } from "@/components/studio/shell";
import { REPORTS_ENABLED } from "@/lib/portal/features";

export type PortalNavCounts = {
  unpaidInvoices: number;
  unreadTickets: number;
};

export async function getPortalNavCounts(clientId: string): Promise<PortalNavCounts> {
  if (!isSupabaseConfigured()) {
    return { unpaidInvoices: 0, unreadTickets: 0 };
  }
  try {
    const supabase = await createClient();
    const invoicesRes = await supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientId)
      .in("status", ["sent", "failed"]);
    if (invoicesRes.error && !isSchemaError(invoicesRes.error)) {
      console.error("[portal-nav]", invoicesRes.error.message);
    }
    let unreadTickets = 0;
    const ticketRes = await ticketCounts({ clientId });
    if (ticketRes.ok) unreadTickets = ticketRes.data.clientUnread;

    return {
      unpaidInvoices: invoicesRes.error ? 0 : (invoicesRes.count ?? 0),
      unreadTickets,
    };
  } catch {
    return { unpaidInvoices: 0, unreadTickets: 0 };
  }
}

export function buildPortalNav(counts: PortalNavCounts): StudioNavItem[] {
  const badge = (value: number) => (value > 0 ? value : undefined);
  return [
    { href: "/portal", label: "Overview", tabLabel: "Home", icon: "home", tab: true },
    { href: "/portal/projects", label: "Projects", icon: "projects", tab: true },
    { href: "/portal/meetings", label: "Meetings", icon: "meetings" },
    {
      href: "/portal/tickets",
      label: "Support",
      icon: "support",
      tab: true,
      badge: badge(counts.unreadTickets),
    },
    {
      href: "/portal/payments",
      label: "Payments",
      icon: "payments",
      tab: true,
      badge: badge(counts.unpaidInvoices),
      // Invoice detail pages and the old routes belong to this section.
      match: ["/portal/invoices", "/portal/payment-methods"],
    },
    ...(REPORTS_ENABLED ? [{ href: "/portal/reports", label: "Reports", icon: "reports" as const }] : []),
    { href: "/portal/company", label: "Company", icon: "company" },
  ];
}