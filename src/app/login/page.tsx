"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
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
  const captcha = useCaptcha();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (captcha.pending) {
      setError("Please wait for the security check to finish.");
      return;
    }
    setLoading(true);
    setError("");

    const { error: authError } = await createClient().auth.signInWithPassword({
      email,
      password,
      options: { captchaToken: captcha.token },
    });
    if (authError) {
      setError(authError.message === "Invalid login credentials" ? "Wrong email or password." : authError.message);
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
      {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm">{error}</div>}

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
