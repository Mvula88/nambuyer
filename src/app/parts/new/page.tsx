"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PartsForm from "@/components/PartsForm";
import RequireLogin from "@/components/RequireLogin";

export default function NewPartsPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8">
            <Link href="/parts" className="text-sm text-stone-500 hover:text-stone-900">
              ← Car parts
            </Link>
            <h1 className="mt-2 text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">List parts free</h1>
            <p className="mt-2 text-stone-500 text-sm">
              Stripping a car or have a spare part? Buyers search by car and part, then WhatsApp or call you.
            </p>
          </div>
          <RequireLogin>{(user, profile) => <PartsForm userId={user.id} defaultLocation={profile?.location} />}</RequireLogin>
        </div>
      </main>
      <Footer />
    </div>
  );
}
