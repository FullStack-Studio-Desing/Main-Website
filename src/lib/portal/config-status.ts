import "server-only";
import type { GoogleCalendarConnectState } from "@/components/studio/GoogleCalendarConnectCard";
import {
  getGoogleCalendarConnection,
  isGoogleCalendarConfigured,
  listUpcomingGoogleEvents,
} from "@/server/google/calendar";
import { isR2TicketsConfigured } from "@/server/storage/r2";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Admin → Config status rows, shared by /admin/config and the app's /api/mobile/admin/config. */
export type IntegrationStatus = {
  id: string;
  label: string;
  description: string;
  hint?: string;
  ready: boolean;
};

export function liveIntegrations(): IntegrationStatus[] {
  const mpReady = Boolean(
    process.env.MP_ACCESS_TOKEN?.trim() && process.env.MP_PUBLIC_KEY?.trim(),
  );
  const resendReady = Boolean(process.env.RESEND_API_KEY?.trim());
  const googleReady = isGoogleCalendarConfigured();
  const r2Ready = isR2TicketsConfigured();
  const supabaseReady = isSupabaseConfigured() && hasServiceRole();

  return [
    {
      id: "supabase",
      label: "Supabase",
      description: "Auth, CRM data, and service-role token storage.",
      hint: "NEXT_PUBLIC_SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY",
      ready: supabaseReady,
    },
    {
      id: "google",
      label: "Google Calendar OAuth",
      description: "Client credentials used when an admin connects their calendar.",
      hint: "GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET",
      ready: googleReady,
    },
    {
      id: "mercadopago",
      label: "Mercado Pago",
      description: "Invoice charges, saved cards, and webhooks.",
      hint: "MP_ACCESS_TOKEN · MP_PUBLIC_KEY",
      ready: mpReady,
    },
    {
      id: "resend",
      label: "Resend",
      description: "Invoice and ticket email delivery.",
      hint: "RESEND_API_KEY",
      ready: resendReady,
    },
    {
      id: "r2",
      label: "Cloudflare R2",
      description: "Ticket attachments and project contract PDFs.",
      hint: "R2_ACCOUNT_ID · R2_ACCESS_KEY_ID · R2_TICKETS_BUCKET",
      ready: r2Ready,
    },
  ];
}

export function previewIntegrations(): IntegrationStatus[] {
  return liveIntegrations().map((item) => ({ ...item, ready: false }));
}

export async function loadCalendarConnectState(userId: string): Promise<GoogleCalendarConnectState> {
  if (!isGoogleCalendarConfigured()) return { status: "not_configured" };
  if (!hasServiceRole()) {
    return {
      status: "error",
      message: "SUPABASE_SERVICE_ROLE_KEY is required to store the connection.",
    };
  }
  try {
    const probe = await listUpcomingGoogleEvents(userId, { days: 1, max: 1 });
    if (!probe.ok) {
      if (probe.reason === "not_connected") return { status: "not_connected" };
      if (probe.reason === "not_configured") return { status: "not_configured" };
      if (probe.reason === "schema") return { status: "schema" };
      return { status: "error", message: probe.message };
    }
    const connection = await getGoogleCalendarConnection(userId);
    return {
      status: "connected",
      googleEmail: probe.connection.googleEmail,
      connectedAt: connection?.connectedAt ?? null,
    };
  } catch (error) {
    console.error("[admin/config] calendar status failed", error);
    return { status: "error", message: "Could not load Google Calendar status." };
  }
}
