// Remembers where a visitor first came from (e.g. a Facebook ad) so it can be saved when they sign up.
// First visit wins: a later direct visit does not overwrite an ad click.

const KEY = "nambuyer_first_touch";

export interface FirstTouch {
  signup_source: string;
  signup_medium: string;
  signup_campaign: string;
  signup_referrer: string;
  signup_landing: string;
}

function guessSource(referrer: string): string {
  if (!referrer) return "";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host.includes("facebook") || host === "fb.com" || host.startsWith("m.facebook") || host === "l.facebook.com") return "facebook";
    if (host.includes("instagram")) return "instagram";
    if (host.includes("whatsapp") || host === "wa.me") return "whatsapp";
    if (host.includes("google")) return "google";
    if (host.includes("tiktok")) return "tiktok";
    if (host === window.location.hostname) return "";
    return host;
  } catch {
    return "";
  }
}

export function captureFirstTouch() {
  try {
    if (localStorage.getItem(KEY)) return;
    const params = new URLSearchParams(window.location.search);
    const referrer = document.referrer || "";
    const touch: FirstTouch = {
      signup_source: params.get("utm_source") || (params.get("fbclid") ? "facebook" : "") || guessSource(referrer) || "direct",
      signup_medium: params.get("utm_medium") || (params.get("fbclid") ? "paid_or_social" : ""),
      signup_campaign: params.get("utm_campaign") || "",
      signup_referrer: referrer.slice(0, 300),
      signup_landing: (window.location.pathname + window.location.search).slice(0, 300),
    };
    localStorage.setItem(KEY, JSON.stringify(touch));
  } catch {
    // Storage blocked: tracking is optional
  }
}

export function getFirstTouch(): Partial<FirstTouch> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
