"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { friendlyAuthError } from "@/lib/authErrors";
import { toast } from "sonner";
import { safeNext } from "@/lib/utils";
import { rememberAccount, useFillPassedEmail } from "@/lib/accountMemory";
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";
import { useCaptcha } from "@/components/Captcha";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const asSeller = searchParams.get("as") === "seller";
  const next = safeNext(searchParams.get("next"), "/cars");
  const [email, setEmail] = useState("");
  useFillPassedEmail(setEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const captcha = useCaptcha();

  const handleResend = async (address: string) => {
    if (captcha.pending) {
      toast.error("Please wait for the security check to finish, then log in again.");
      return;
    }
    const sending = toast.loading("Sending a new confirmation link...");
    const { error: resendError } = await createClient().auth.resend({
      type: "signup",
      email: address,
      options: {
        emailRedirectTo: `${window.location.origin}/login?next=${encodeURIComponent(next)}`,
        captchaToken: captcha.token,
      },
    });
    // Tokens work once
    captcha.reset();
    if (resendError) {
      toast.error(friendlyAuthError(resendError), { id: sending });
      return;
    }
    toast.success(`We've sent a new confirmation link to ${address}. Open it, then log in.`, {
      id: sending,
      description: "Check your spam folder if it's not in your inbox.",
      duration: 10000,
    });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captcha.pending) {
      toast.error("Please wait for the security check to finish.");
      return;
    }
    setLoading(true);
    toast.dismiss();

    const { error: authError } = await createClient().auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captcha.token },
    });
    if (authError) {
      const unconfirmed = authError.code === "email_not_confirmed" || /email not confirmed/i.test(authError.message);
      const address = email.trim();
      toast.error(friendlyAuthError(authError), {
        duration: unconfirmed ? 15000 : 5000,
        action: unconfirmed ? { label: "Resend email", onClick: () => handleResend(address) } : undefined,
      });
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
