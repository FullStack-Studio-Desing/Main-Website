"use client";

import { useEffect } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";

/**
 * Supabase falls back to the Site URL (the home page) when an email link's redirect
 * isn't allow-listed, leaving the sign-in tokens or the error in the address bar.
 * This picks them up and finishes the flow: errors go to /forgot-password, a recovery
 * or invite session goes to /reset-password, a PKCE code goes through /auth/confirm.
 */
export function AuthLinkCatcher() {
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const has = (key: string) => hash.has(key) || query.has(key);
    if (!has("error_code") && !has("error") && !hash.has("access_token") && !query.has("code")) return;

    // Tokens never stay in the address bar, history, or analytics.
    window.history.replaceState(null, "", window.location.pathname);

    if (has("error_code") || has("error")) {
      window.location.replace("/forgot-password?expired=1");
      return;
    }
    const code = query.get("code");
    if (code) {
      window.location.replace(`/auth/confirm?code=${encodeURIComponent(code)}&next=/reset-password`);
      return;
    }
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const type = hash.get("type");
    if (!accessToken || !refreshToken) return;
    void createBrowserSupabase()
      .auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) window.location.replace("/forgot-password?expired=1");
        else window.location.replace(type === "recovery" || type === "invite" ? "/reset-password" : "/portal");
      });
  }, []);

  return null;
}
