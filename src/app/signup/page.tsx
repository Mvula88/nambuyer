"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { friendlyAuthError } from "@/lib/authErrors";
import { toast } from "sonner";
import { namibianTowns, safeNext } from "@/lib/utils";
import { passEmail, rememberAccount } from "@/lib/accountMemory";
import { getFirstTouch } from "@/lib/tracking";
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";
import { useCaptcha } from "@/components/Captcha";
import { MIN_PASSWORD } from "@/lib/utils";
import { trackPixel } from "@/lib/metaPixel";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only the "Sell your car" route signs people up as sellers
  const asSeller = searchParams.get("as") === "seller";
  const next = safeNext(searchParams.get("next"), asSeller ? "/sell" : "/cars");
  const [form, setForm] = useState({ full_name: "", phone: "", location: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [existingAccount, setExistingAccount] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const captcha = useCaptcha();

  const update = (field: keyof typeof form, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < MIN_PASSWORD) {
      toast.error(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (!agreed) {
      toast.error("Please accept the Terms of Use and Privacy Policy.");
      return;
    }
    if (captcha.pending) {
      toast.error("Please wait for the security check to finish.");
      return;
    }
    setLoading(true);

    const { data, error: authError } = await createClient().auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          ...(asSeller
            ? { full_name: form.full_name, phone: form.phone, location: form.location, account_type: "seller" }
            : { full_name: form.full_name, account_type: "buyer" }),
          ...getFirstTouch(),
          terms_accepted: "true",
        },
        emailRedirectTo: `${window.location.origin}/login?next=${encodeURIComponent(next)}`,
        captchaToken: captcha.token,
      },
    });

    if (authError) {
      toast.error(friendlyAuthError(authError));
      captcha.reset();
      setLoading(false);
      return;
    }

    rememberAccount();

    // The email already has a confirmed account: Supabase sends no email and returns a user with no
    // identities (it doesn't say so outright, to keep emails private). Send them to log in instead.
    if (data.user && data.user.identities?.length === 0) {
      passEmail(form.email);
      captcha.reset();
      setExistingAccount(true);
      setLoading(false);
      return;
    }

    trackPixel("CompleteRegistration", { content_name: asSeller ? "seller" : "buyer" });

    // If email confirmation is switched on in Supabase there is no session yet
    if (!data.session) {
      setCheckEmail(true);
      setLoading(false);
      return;
    }

    router.push(next);
    router.refresh();
  };

  if (existingAccount) {
    return (
      <AuthCard title="You already have an account" subtitle={`${form.email.trim()} is already registered on NamBuyer.`}>
        <div className="space-y-4">
          <p className="text-sm text-stone-600 text-center">
            No need to sign up again. Log in with this email and your password.
          </p>
          <Link href={`/login?${new URLSearchParams({ next, ...(asSeller ? { as: "seller" } : {}) })}`} className={`${authButtonClass} block text-center`}>
            Log in
          </Link>
          <p className="text-sm text-stone-600 text-center">
            Forgot your password?{" "}
            <Link href="/forgot-password" className="text-brand-600 font-medium">
              Set a new one
            </Link>
          </p>
          <p className="text-sm text-stone-500 text-center">
            Not your email?{" "}
            <button type="button" onClick={() => setExistingAccount(false)} className="text-brand-600 font-medium">
              Go back
            </button>
          </p>
        </div>
      </AuthCard>
    );
  }

  if (checkEmail) {
    return (
      <AuthCard title="Check your email" subtitle={`We sent a confirmation link to ${form.email}`}>
        <p className="text-sm text-stone-600 text-center">
          Click the link in the email to activate your account, then{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-brand-600 font-medium">
            log in
          </Link>
          .
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={asSeller ? "Create your seller account" : "Create your account"}
      subtitle={
        asSeller
          ? "Sign up to list your car for free and get offers from buyers"
          : "Browse bargains, make offers and chat with sellers"
      }
    >

      <form onSubmit={handleSignup} className="space-y-4">
        <div>
          <label htmlFor="signup-name" className={authLabelClass}>Full name</label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            autoCapitalize="words"
            value={form.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            required
            className={authInputClass}
          />
        </div>

        {asSeller && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="signup-phone" className={authLabelClass}>Phone</label>
              <input
                id="signup-phone"
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="081 234 5678"
                required
                className={authInputClass}
              />
            </div>
            <div>
              <label htmlFor="signup-town" className={authLabelClass}>Town</label>
              <select
                id="signup-town"
                autoComplete="off"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
                required
                className={authInputClass}
              >
                <option value="">Select</option>
                {namibianTowns.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="signup-email" className={authLabelClass}>Email</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
            className={authInputClass}
          />
        </div>
        <div>
          <label htmlFor="signup-password" className={authLabelClass}>Password</label>
          <input
            id="signup-password"
            name="new-password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
            minLength={MIN_PASSWORD}
            className={authInputClass}
          />
          <p className="mt-1 text-xs text-stone-400">At least {MIN_PASSWORD} characters.</p>
        </div>

        <label className="flex items-start gap-2.5 text-sm text-stone-600 cursor-pointer">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-4 h-4 shrink-0 accent-brand-600"
            required
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="text-brand-600 font-medium underline">
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="text-brand-600 font-medium underline">
              Privacy Policy
            </Link>
            , and I am 18 or older.
          </span>
        </label>

        {asSeller ? (
          <p className="text-xs text-stone-400">Your phone number is private and only visible to NamBuyer admins.</p>
        ) : (
          <p className="text-xs text-stone-400">Want to sell a car? You can list one any time after signing up.</p>
        )}

        {captcha.element}
        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? "Creating account..." : asSeller ? "Create account & list my car" : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-stone-500 mt-6">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}${asSeller ? "&as=seller" : ""}`}
          className="text-brand-600 font-medium hover:text-brand-700"
        >
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
