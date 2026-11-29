"use client";

import { useEffect } from "react";

/**
 * Supabase sends email links to the Site URL (the home page) when no redirect is given,
 * e.g. emails sent from the Supabase dashboard or older emails. Forward those to /auth/confirm,
 * keeping the tokens, so the visitor actually gets signed in (or sees why the link failed).
 */
export default function RecoveryRedirect() {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (pathname === "/reset-password" || pathname === "/auth/confirm") return;
    const h = new URLSearchParams(hash.slice(1));
    const q = new URLSearchParams(search);
    const isAuthLink = h.has("access_token") || h.has("error_code") || (q.has("token_hash") && q.has("type"));
    if (isAuthLink) window.location.replace(`/auth/confirm${search}${hash}`);
  }, []);

  return null;
}
