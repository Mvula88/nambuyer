/**
 * Turns an error from the auth service into our own wording, so visitors never see the
 * provider's raw messages. Anything not listed gets a plain generic message.
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Please confirm your email first. Open the link we emailed you when you signed up (check your spam folder too).",
  user_already_exists: "An account with this email already exists. Try logging in instead.",
  email_exists: "An account with this email already exists. Try logging in instead.",
  email_address_invalid: "Please enter a valid email address.",
  weak_password: "Please choose a stronger password.",
  same_password: "Please choose a password different from your old one.",
  captcha_failed: "The security check failed. Please try again.",
  over_email_send_rate_limit: "Too many emails sent. Please wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  over_sms_send_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  user_banned: "This account has been suspended. Contact info@nambuyer.com for help.",
  signup_disabled: "New sign-ups are paused right now. Please try again later.",
  email_provider_disabled: "New sign-ups are paused right now. Please try again later.",
  otp_expired: "This link has expired or was already used.",
  flow_state_expired: "This link has expired. Please request a new one.",
  bad_code_verifier: "Please open the link on the same phone or computer where you asked for it, or request a new one.",
  session_expired: "Your session has expired. Please log in again.",
  session_not_found: "Your session has expired. Please log in again.",
};

const GENERIC = "Something went wrong. Please try again.";
const OFFLINE = "We couldn't connect. Check your internet connection and try again.";

export function friendlyAuthError(error: unknown): string {
  if (!error) return GENERIC;
  const e = error as { code?: string; name?: string; message?: string; status?: number };
  if (e.code && MESSAGES[e.code]) return MESSAGES[e.code];

  const message = e.message ?? "";
  // Older error shapes without a code
  if (/invalid login credentials/i.test(message)) return MESSAGES.invalid_credentials;
  if (/email not confirmed/i.test(message)) return MESSAGES.email_not_confirmed;
  if (/already registered|already exists/i.test(message)) return MESSAGES.user_already_exists;
  if (/different from the old/i.test(message)) return MESSAGES.same_password;
  if (/rate limit|too many/i.test(message)) return MESSAGES.over_request_rate_limit;
  if (/captcha/i.test(message)) return MESSAGES.captcha_failed;
  if (e.name === "AuthRetryableFetchError" || /failed to fetch|network/i.test(message)) return OFFLINE;
  return GENERIC;
}
