"use client";

import { useEffect, useSyncExternalStore } from "react";

// Remembers (per browser) that someone has signed up or logged in here before.
// New visitors are shown "Sign up"; returning ones are shown "Log in".
const KEY = "nb_has_account";

export function rememberAccount() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // storage unavailable (private mode etc.) – fall back to showing "Sign up"
  }
}

const subscribe = () => () => {};

export function useHasAccount(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false
  );
}

/** Where to send someone who needs an account: sign up for new visitors, log in for returning ones. */
export function authHref(hasAccount: boolean, next: string, asSeller = false): string {
  const params = new URLSearchParams({ next });
  if (asSeller) params.set("as", "seller");
  return `${hasAccount ? "/login" : "/signup"}?${params}`;
}

// The email someone just typed, carried from sign-up to log in or forgot password in this tab.
// Kept in sessionStorage, not the address bar, so it never lands in server logs.
const EMAIL_KEY = "nb_auth_email";

export function passEmail(email: string) {
  try {
    sessionStorage.setItem(EMAIL_KEY, email.trim());
  } catch {
    // storage unavailable: the person types it again
  }
}

/** Fills an email field with the address passed from sign-up, once, after the page loads. */
export function useFillPassedEmail(setEmail: (email: string) => void) {
  useEffect(() => {
    try {
      const email = sessionStorage.getItem(EMAIL_KEY);
      if (email) setEmail(email);
    } catch {
      // storage unavailable
    }
  }, [setEmail]);
}
