"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { friendlyAuthError } from "@/lib/authErrors";
import { safeNext } from "@/lib/utils";
import { rememberAccount } from "@/lib/accountMemory";
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";
import { useCaptcha } from "@/components/Captcha";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const asSeller = searchParams.get("as") === "seller";
  const next = safeNext(searchParams.get("next"), "/cars");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resend, setResend] = useState<"idle" | "sending" | "sent">("idle");
  const captcha = useCaptcha();

  const handleResend = async () => {
    if (captcha.pending) {
      setError("Please wait for the security check to finish, then tap resend again.");
      return;
    }
    setResend("sending");
    const { error: resendError } = await createClient().auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/login?next=${encodeURIComponent(next)}`,
        captchaToken: captcha.token,
      },
    });
    // Tokens work once
    captcha.reset();
    if (resendError) {
      setError(friendlyAuthError(resendError));
      setResend("idle");
      return;
    }
    setResend("sent");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captcha.pending) {
      setError("Please wait for the security check to finish.");
      return;
    }
    setLoading(true);
    setError("");
    setUnconfirmed(false);
    setResend("idle");

    const { error: authError } = await createClient().auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captcha.token },
    });
    if (authError) {
      setError(friendlyAuthError(authError));
      setUnconfirmed(authError.code === "email_not_confirmed" || /email not confirmed/i.test(authError.message));
      captcha.reset();
      setLoading(false);
      return;
    }

    rememberAccount();
    router.push(next);
    router.refresh();
  };

  return (
    <AuthCard title="Welcome back" subtitle="Log in to buy, sell and message on NamBuyer">
      {error && !(unconfirmed && resend === "sent") && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm">
          <p>{error}</p>
          {unconfirmed && (
            <button
              type="button"
              onClick={handleResend}
              disabled={resend === "sending"}
              className="mt-2 font-medium text-brand-600 hover:text-brand-700 disabled:opacity-60"
            >
              {resend === "sending" ? "Sending..." : "Resend confirmation email"}
            </button>
          )}
        </div>
      )}
      {unconfirmed && resend === "sent" && (
        <div className="bg-brand-50 border border-brand-200 text-brand-700 p-3 rounded-xl mb-5 text-sm">
          We&apos;ve sent a new confirmation link to {email.trim()}. Open it, then log in. Check your spam folder if it&apos;s not in your inbox.
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label htmlFor="login-email" className={authLabelClass}>Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={authInputClass}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className={authLabelClass}>Password</label>
            <Link href="/forgot-password" className="text-sm text-brand-600 font-medium hover:text-brand-700 mb-1.5">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={authInputClass}
          />
        </div>
        {captcha.element}
        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="text-center text-sm text-stone-500 mt-6">
        New to NamBuyer?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}${asSeller ? "&as=seller" : ""}`} className="text-brand-600 font-medium hover:text-brand-700">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
