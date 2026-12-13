"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { friendlyAuthError } from "@/lib/authErrors";
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";
import { useCaptcha } from "@/components/Captcha";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const captcha = useCaptcha();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captcha.pending) {
      setError("Please wait for the security check to finish.");
      return;
    }
    setLoading(true);
    setError("");

    const { error: authError } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
      captchaToken: captcha.token,
    });
    setLoading(false);
    // Tokens work once: get a fresh one for "try again"
    captcha.reset();
    if (authError) {
      setError(friendlyAuthError(authError));
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" subtitle={`If ${email} has a NamBuyer account, we've sent a link to reset your password.`}>
        <p className="text-sm text-stone-500 text-center">
          No email after a few minutes? Check your spam folder or{" "}
          <button type="button" onClick={() => setSent(false)} className="text-brand-600 font-medium hover:text-brand-700">
            try again
          </button>
          .
        </p>
        <p className="text-center text-sm mt-6">
          <Link href="/login" className="text-brand-600 font-medium hover:text-brand-700">Back to log in</Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one">
      {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="forgot-email" className={authLabelClass}>Email</label>
          <input
            id="forgot-email"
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
        {captcha.element}
        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="text-center text-sm text-stone-500 mt-6">
        Remembered it?{" "}
        <Link href="/login" className="text-brand-600 font-medium hover:text-brand-700">Log in</Link>
      </p>
    </AuthCard>
  );
}
