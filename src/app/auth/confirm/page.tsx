"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { consumeAuthLink, LinkConfirmedError } from "@/lib/authLink";
import { rememberAccount } from "@/lib/accountMemory";
import { safeNext } from "@/lib/utils";
import AuthCard, { authButtonClass } from "@/components/AuthCard";

/** Where to go after the link works: the page the visitor was heading to before signing up, or /cars. */
function destination(): string {
  const params = new URLSearchParams(window.location.search);
  const direct = params.get("next");
  if (direct) return safeNext(direct, "/cars");
  const raw = params.get("redirect_to");
  if (raw) {
    try {
      const url = new URL(raw, window.location.origin);
      if (url.origin === window.location.origin) {
        // Sign-up sends people to /login?next=...; skip the login page, they're already signed in.
        if (url.pathname === "/login") return safeNext(url.searchParams.get("next"), "/cars");
        if (url.pathname !== "/") return safeNext(url.pathname + url.search, "/cars");
      }
    } catch {
      // Ignore a malformed redirect and use the default.
    }
  }
  return "/cars";
}

/**
 * Landing page for the Confirm signup, Magic link, Invite and Change email address emails.
 * Reset password links go straight to /reset-password.
 */
export default function AuthConfirmPage() {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmedOnly, setConfirmedOnly] = useState(false);

  useEffect(() => {
    const { search, hash } = window.location;
    const linkType = new URLSearchParams(search).get("type") || new URLSearchParams(hash.slice(1)).get("type");
    if (linkType === "recovery" || linkType === "invite") {
      // These need a password form.
      window.location.replace(`/reset-password${search}${hash}`);
      return;
    }

    const supabase = createClient();
    consumeAuthLink(supabase)
      .then(async (type) => {
        if (type === "email_change") {
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            window.history.replaceState(null, "", "/auth/confirm");
            setNotice("Thanks! Now open the confirmation link we sent to your other email address to finish the change.");
            return;
          }
          window.location.replace("/account");
          return;
        }
        rememberAccount();
        window.location.replace(destination());
      })
      .catch((e: Error) => {
        if (e instanceof LinkConfirmedError) {
          rememberAccount();
          setConfirmedOnly(true);
        } else setError(e.message);
      });
  }, []);

  if (confirmedOnly) {
    return (
      <AuthCard title="Email confirmed" subtitle="Your account is ready. Log in with your email and password to continue.">
        <Link href={`/login?next=${encodeURIComponent(destination())}`} className={`${authButtonClass} block text-center`}>
          Log in
        </Link>
      </AuthCard>
    );
  }

  if (notice) {
    return (
      <AuthCard title="One more step" subtitle={notice}>
        <Link href="/" className={`${authButtonClass} block text-center`}>Go to NamBuyer</Link>
      </AuthCard>
    );
  }

  if (error) {
    return (
      <AuthCard title="Link not valid" subtitle={error}>
        <Link href="/login" className={`${authButtonClass} block text-center`}>Log in</Link>
        <p className="text-center text-sm text-stone-500 mt-6">
          Already confirmed your email? Just log in with your password.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Just a moment" subtitle="Confirming your link...">
      <div className="flex justify-center py-4">
        <div className="h-8 w-8 rounded-full border-2 border-stone-200 border-t-brand-600 animate-spin" />
      </div>
    </AuthCard>
  );
}
