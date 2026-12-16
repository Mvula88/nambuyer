import type { EmailOtpType, SupabaseClient } from "@supabase/supabase-js";
import { friendlyAuthError } from "@/lib/authErrors";

/**
 * Signs the visitor in from a link in a Supabase auth email. Accepts every link shape Supabase can send:
 *  - ?token_hash=...&type=...        (our email templates; works on any device)
 *  - ?code=...                       (PKCE, same browser that started the flow)
 *  - #access_token=...&type=...      (implicit, e.g. emails sent from the Supabase dashboard)
 * Returns the link type (signup, recovery, invite, magiclink, email_change...). Throws a friendly error.
 */
/**
 * The link worked (the email is confirmed) but this browser didn't end up signed in.
 * The visitor just needs to log in; the link itself was fine.
 */
export class LinkConfirmedError extends Error {
  constructor() {
    super("Your email is confirmed.");
    this.name = "LinkConfirmedError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The current session, asking a few times: right after sign-in the browser can briefly be busy. */
export async function sessionAfterLink(supabase: SupabaseClient) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) return data.session;
    } catch (e) {
      console.error("Auth link: reading the session failed", e);
    }
    await sleep(500);
  }
  return null;
}

export async function consumeAuthLink(supabase: SupabaseClient): Promise<string> {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const type = query.get("type") || hash.get("type") || "";
  // Set once the auth service has accepted the link: from then on the link was not the problem
  let accepted = false;

  try {
    const urlError = hash.get("error_description") || query.get("error_description");
    if (urlError) throw new Error(urlError.replace(/\+/g, " "));

    const tokenHash = query.get("token_hash");
    const code = query.get("code");
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");

    if (tokenHash) {
      try {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: (type || "email") as EmailOtpType });
        if (error) throw error;
        accepted = true;
      } catch (e) {
        const err = e as { status?: number; name?: string; message?: string };
        const rejected = typeof err.status === "number" && err.status >= 400;
        const offline = err.name === "AuthRetryableFetchError" || /failed to fetch|network/i.test(err.message ?? "");
        if (rejected || offline) throw e;
        // The auth service answered, but saving the session in this browser failed
        // (for example the browser was busy in another tab). The email is still confirmed.
        console.error("Auth link: confirmed, but saving the session failed", e);
        accepted = true;
      }
      // The first half of a two-step email change confirms without signing in.
      if (type === "email_change") return type;
    } else if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      if (error) throw error;
    } else if (code) {
      // The client may already have swapped the code itself on load; only swap if there's no session yet.
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      }
    }

    const session = await sessionAfterLink(supabase);
    if (!session) {
      if (accepted) throw new LinkConfirmedError();
      throw new Error("This link is missing or has already been used.");
    }
    return type;
  } catch (e) {
    // Keep the real reason in the console so it can be found later
    console.error("Auth link error:", e);
    if (accepted || e instanceof LinkConfirmedError) throw new LinkConfirmedError();
    const message = e instanceof Error ? e.message : String(e);
    throw new Error(
      /code verifier/i.test(message)
        ? "Please open the link on the same phone or computer where you asked for it, or request a new one."
        : /expired|invalid|used/i.test(message)
          ? "This link has expired or was already used."
          : /missing/i.test(message)
            ? message
            : friendlyAuthError(e)
    );
  }
}
