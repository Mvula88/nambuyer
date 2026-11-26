"use client";

import { createClient } from "@/lib/supabase-client";

// While signing out, pages that require an account must not redirect to
// the login page – the user should always land on the home page.
let signingOut = false;

export function isSigningOut() {
  return signingOut;
}

export async function signOutToHome() {
  signingOut = true;
  await createClient().auth.signOut();
  window.location.assign("/");
}
