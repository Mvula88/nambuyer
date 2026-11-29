"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Cloudflare Turnstile spam check for sign-up, login and password reset.
 * Supabase verifies the token (Supabase → Authentication → Attack Protection → CAPTCHA).
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY nothing is shown and forms work as before.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const captchaEnabled = !!SITE_KEY;

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error("Turnstile failed to load"));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

type CaptchaHandle = { reset: () => void };

function CaptchaWidget({
  ref,
  onToken,
  onError,
}: {
  ref: React.Ref<CaptchaHandle>;
  onToken: (token: string | null) => void;
  onError: (message: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          size: "flexible",
          theme: "light",
          callback: (token: string) => onToken(token),
          "expired-callback": () => onToken(null),
          "error-callback": () => {
            onToken(null);
            onError("The security check could not load. Please refresh the page and try again.");
          },
        });
      })
      .catch(() => onError("The security check could not load. Check your connection and refresh the page."));

    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [onToken, onError]);

  return <div ref={box} className="min-h-[65px]" />;
}

/**
 * const captcha = useCaptcha();
 * ...{captcha.element} inside the form
 * supabase.auth.signUp({ ..., options: { captchaToken: captcha.token } })
 * after a failed attempt: captcha.reset()  (tokens work once)
 */
export function useCaptcha() {
  const [token, setToken] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const handle = useRef<CaptchaHandle>(null);

  const onToken = useCallback((t: string | null) => {
    setToken(t);
    if (t) setLoadError("");
  }, []);
  const onError = useCallback((m: string) => setLoadError(m), []);

  const reset = useCallback(() => {
    setToken(null);
    handle.current?.reset();
  }, []);

  const element = captchaEnabled ? (
    <div>
      <CaptchaWidget ref={handle} onToken={onToken} onError={onError} />
      {loadError && <p className="mt-1 text-xs text-red-600">{loadError}</p>}
    </div>
  ) : null;

  return {
    /** undefined when CAPTCHA is off, so Supabase ignores it */
    token: captchaEnabled ? token || undefined : undefined,
    /** true while the check is still running / not done */
    pending: captchaEnabled && !token,
    element,
    reset,
  };
}
