import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getAnonKey, getSupabaseUrl } from "@/lib/supabase/env";

/**
 * Access token sent by the native app as `Authorization: Bearer <jwt>`.
 * The web portal never sends one, so it keeps using cookies.
 */
export async function bearerToken(): Promise<string | null> {
  try {
    const value = (await headers()).get("authorization") ?? "";
    const match = value.match(/^Bearer\s+(\S+)$/i);
    return match ? match[1] : null;
  } catch {
    // Outside a request scope (build, scripts): no header to read.
    return null;
  }
}

export async function createClient() {
  const url = getSupabaseUrl();
  const key = getAnonKey();
  if (!url || !key) {
    throw new Error("Supabase is not configured.");
  }

  const token = await bearerToken();
  if (token) {
    // Native app: every query runs as the token's user, so RLS applies exactly as on the web.
    return createServerClient(url, key, {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {},
      },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
  }

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot set cookies. Middleware refreshes the session.
        }
      },
    },
  });
}
