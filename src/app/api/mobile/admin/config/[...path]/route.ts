import type { NextRequest } from "next/server";
import { adminGate, fail, readBody, run, str, toFormData } from "@/lib/mobile/admin-http";
import { disconnectGoogleCalendarAction } from "@/lib/portal/google-calendar-actions";
import {
  disconnectGoogleInsightsAction,
  removeMetaTokenAction,
  saveMetaTokenAction,
} from "@/lib/portal/insights-actions";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ path: string[] }> };

/**
 * Admin → Config actions, same server actions as the /admin/config cards:
 *   POST calendar/disconnect   disconnectGoogleCalendarAction
 *   POST insights/disconnect   disconnectGoogleInsightsAction
 *   POST meta                  saveMetaTokenAction        { token }
 *   POST meta/remove           removeMetaTokenAction
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const who = await adminGate();
  if (who instanceof Response) return who;
  const key = (await params).path.join("/");

  switch (key) {
    case "calendar/disconnect":
      return run(() => disconnectGoogleCalendarAction());
    case "insights/disconnect":
      return run(() => disconnectGoogleInsightsAction());
    case "meta": {
      const body = await readBody(request);
      return run(() => saveMetaTokenAction(null, toFormData({ meta_access_token: str(body.token) })));
    }
    case "meta/remove":
      return run(() => removeMetaTokenAction());
    default:
      return fail("Not found.", 404);
  }
}
