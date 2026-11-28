"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ListingForm from "@/components/ListingForm";
import RequireLogin from "@/components/RequireLogin";
import { authButtonClass, authInputClass, authLabelClass } from "@/components/AuthCard";
import { createClient } from "@/lib/supabase-client";
import { errorMessage, namibianTowns } from "@/lib/utils";
import { Profile } from "@/types";

/** Buyers add their phone and town once; that turns their account into a seller account. */
function BecomeSeller({ user, profile, onDone }: { user: User; profile: Profile | null; onDone: (location: string) => void }) {
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState(profile?.location || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const supabase = createClient();
    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase.from("profiles").update({ account_type: "seller", location }).eq("id", user.id),
      supabase.from("profile_contacts").update({ phone }).eq("user_id", user.id),
    ]);
    if (e1 || e2) {
      setError(errorMessage(e1 || e2));
      setSaving(false);
      return;
    }
    onDone(location);
  };

  return (
    <form onSubmit={save} className="bg-white border border-stone-200 rounded-lg p-5 md:p-7 space-y-4">
      <div>
        <p className="font-semibold text-ink">Add your seller details</p>
        <p className="text-sm text-stone-500 mt-1">
          We need these once before you list. Your phone number stays private — buyers contact you through NamBuyer
          messages.
        </p>
      </div>
      {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-sm">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={authLabelClass}>Phone</label>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="081 234 5678"
            required
            className={authInputClass}
          />
        </div>
        <div>
          <label className={authLabelClass}>Town</label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
            autoComplete="off"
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
      <button type="submit" disabled={saving} className={authButtonClass}>
        {saving ? "Saving..." : "Continue to list my car"}
      </button>
    </form>
  );
}

function SellFlow({ user, profile }: { user: User; profile: Profile | null }) {
  const [sellerLocation, setSellerLocation] = useState<string | null>(
    profile?.account_type === "seller" ? profile.location : null
  );

  if (sellerLocation === null) {
    return <BecomeSeller user={user} profile={profile} onDone={setSellerLocation} />;
  }
  return <ListingForm userId={user.id} defaultLocation={sellerLocation} />;
}

export default function SellPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">List your car</h1>
            <p className="mt-2 text-stone-500 text-sm">
              Damaged, urgent sale or just priced to go — list it free and let buyers send you offers.
            </p>
          </div>

          <RequireLogin asSeller>{(user, profile) => <SellFlow user={user} profile={profile} />}</RequireLogin>
        </div>
      </main>

      <Footer />
    </div>
  );
}
