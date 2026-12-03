import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/portal/session";

/**
 * Shared plumbing for the native app's admin API (/api/mobile/admin/*). Each section of the
 * studio CRM has its own route file under src/app/api/mobile/admin/<section>/; all of them
 * gate on adminGate() and reuse the same queries and server actions as the /admin pages.
 * Server actions call requireAdmin(), which reads the same bearer token through getSession().
 */

export type AdminWho = { email: string; userId: string; fullName: string | null };

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export const fail = (error: string, status = 400) => json({ error }, status);

/** Server actions end some flows with redirect(); for the app that just means success. */
export function isRedirect(error: unknown) {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/** Runs a server action and maps { error } / throws / redirects to the app's JSON shape. */
export async function run<T>(action: () => Promise<T>, redirectNotice = "Saved."): Promise<NextResponse> {
  try {
    const result = (await action()) as { error?: string } | null | undefined | void;
    if (result && typeof result === "object" && result.error) return fail(result.error);
    return json({ ok: true, ...(result && typeof result === "object" ? result : {}) });
  } catch (error) {
    if (isRedirect(error)) return json({ ok: true, notice: redirectNotice });
    console.error("[mobile/admin] action failed", error);
    return fail("Something went wrong. Try again.", 500);
  }
}

/** Studio admins only. Client logins get 403 so the app never mixes the two. */
export async function adminGate(): Promise<AdminWho | NextResponse> {
  const session = await getSession();
  if (session.kind === "unconfigured" || session.kind === "schema") {
    return fail("The studio CRM is not available right now.", 503);
  }
  if (session.kind !== "ready") return fail("Sign in required.", 401);
  if (session.profile.role !== "admin") return fail("Studio admins only.", 403);
  return { email: session.email, userId: session.userId, fullName: session.profile.full_name };
}

export function toFormData(fields: Record<string, unknown>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) value.forEach((item) => form.append(key, String(item)));
    else if (typeof value === "boolean") {
      if (value) form.append(key, "on");
    } else form.append(key, String(value));
  }
  return form;
}

export async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export const str = (value: unknown) => (typeof value === "string" ? value : "");

export function idList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function fileList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({ name: str(item.name), type: str(item.type), size: Number(item.size) || 0 }));
}
