"use server";

import { revalidatePath } from "next/cache";
import { isSchemaError } from "@/lib/portal/errors";
import { requireAdmin } from "@/lib/portal/session";
import type { ActionState } from "@/lib/portal/types";
import type { GoogleEventResponse } from "@/lib/portal/google-calendar-types";
import {
  disconnectGoogleCalendar,
  respondToGoogleCalendarEvent,
} from "@/server/google/calendar";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

async function adminReady(): Promise<{ userId: string } | { error: string }> {
  if (!isSupabaseConfigured()) return { error: "Supabase is not connected yet." };
  const session = await requireAdmin();
  if (session.kind !== "ready") {
    if (session.kind === "schema") return { error: "Run the portal SQL migration, then try again." };
    if (session.kind === "needs-promotion") return { error: "This account is not an admin yet." };
    return { error: "The portal is not ready yet." };
  }
  if (!hasServiceRole()) {
    return { error: "Google Calendar needs SUPABASE_SERVICE_ROLE_KEY on the server." };
  }
  return { userId: session.userId };
}

export async function disconnectGoogleCalendarAction(): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  try {
    const result = await disconnectGoogleCalendar(gate.userId);
    revalidatePath("/admin");
    if (result.error) return { error: result.error };
    return { notice: result.notice ?? "Google Calendar disconnected." };
  } catch (error) {
    console.error("[google-calendar] disconnect action failed", error);
    if (error && typeof error === "object" && "code" in error && isSchemaError(error as { code?: string })) {
      return { error: "Run the Google Calendar SQL migration, then try again." };
    }
    return { error: "Could not disconnect Google Calendar." };
  }
}

export async function respondToGoogleCalendarEventAction(
  eventId: string,
  response: GoogleEventResponse,
): Promise<ActionState> {
  const gate = await adminReady();
  if ("error" in gate) return { error: gate.error };

  try {
    const result = await respondToGoogleCalendarEvent(gate.userId, eventId, response);
    revalidatePath("/admin");
    if ("error" in result) return { error: result.error };
    return { notice: result.notice };
  } catch (error) {
    console.error("[google-calendar] RSVP action failed", error);
    return { error: "Could not update your response on Google Calendar." };
  }
}
