"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import { consumeAuthLink } from "@/lib/authLink";
import { MIN_PASSWORD } from "@/lib/utils";
import AuthCard, { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";

type Stage = "checking" | "ready" | "invalid" | "done";

/** Landing page for the "Reset password" email, and where invited users choose their first password. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("checking");
  const [linkError, setLinkError] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    const invited = new URLSearchParams(window.location.search).get("welcome") === "1";
    const isInvite = invited || /type=invite/.test(window.location.search + window.location.hash);
    consumeAuthLink(createClient())
      .then(() => {
        setWelcome(isInvite);
        // Keep tokens out of the address bar and browser history.
        window.history.replaceState(null, "", "/reset-password");
        setStage("ready");
      })
      .catch((e: Error) => {
        setLinkError(e.message);
        setStage("invalid");
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setSaving(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError(
        /different from the old/i.test(updateError.message)
          ? "Please choose a password different from your old one."
          : updateError.message
      );
      return;
    }
    setStage("done");
    setTimeout(() => {
      router.push("/cars");
      router.refresh();
    }, 1500);
  };

  if (stage === "checking") {
    return (
      <AuthCard title="Reset your password" subtitle="Checking your reset link...">
        <div className="flex justify-center py-4">
          <div className="h-8 w-8 rounded-full border-2 border-stone-200 border-t-brand-600 animate-spin" />
        </div>
      </AuthCard>
    );
  }

  if (stage === "invalid") {
    return (
      <AuthCard title="Link not valid" subtitle={linkError}>
        <Link href="/forgot-password" className={`${authButtonClass} block text-center`}>
          Send a new reset link
        </Link>
        <p className="text-center text-sm mt-6">
          <Link href="/login" className="text-brand-600 font-medium hover:text-brand-700">Back to log in</Link>
        </p>
      </AuthCard>
    );
  }

  if (stage === "done") {
    return (
      <AuthCard title={welcome ? "Password saved" : "Password updated"} subtitle="You're logged in. Taking you to NamBuyer...">
        <div />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={welcome ? "Welcome to NamBuyer" : "Choose a new password"}
      subtitle={welcome ? "Choose a password for your account" : "Enter a new password for your NamBuyer account"}
    >
      {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-5 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="new-password" className={authLabelClass}>New password</label>
          <input
            id="new-password"
            name="new-password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={authInputClass}
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className={authLabelClass}>Confirm new password</label>
          <input
            id="confirm-password"
            name="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className={authInputClass}
          />
        </div>
        <button type="submit" disabled={saving} className={authButtonClass}>
          {saving ? "Saving..." : "Save new password"}
        </button>
      </form>
    </AuthCard>
  );
}
