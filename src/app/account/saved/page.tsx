"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RequireLogin from "@/components/RequireLogin";
import ListingCard, { cardGridClass } from "@/components/ListingCard";
import { createClient } from "@/lib/supabase-client";
import { ListingWithPhotos } from "@/types";

function SavedCars({ user }: { user: User }) {
  const [cars, setCars] = useState<ListingWithPhotos[] | null>(null);

  useEffect(() => {
    createClient()
      .from("saved_listings")
      .select("created_at, listing:listings(*, listing_photos(*))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        // A car the seller removed is no longer visible, so it drops out of the list
        const rows = (data || []) as unknown as { listing: ListingWithPhotos | null }[];
        setCars(rows.map((r) => r.listing).filter((l): l is ListingWithPhotos => !!l));
      });
  }, [user.id]);

  if (cars === null) return <p className="text-stone-400">Loading...</p>;

  if (cars.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-300 rounded-2xl">
        <p className="text-stone-600">You haven&apos;t saved any cars yet.</p>
        <p className="mt-1 text-sm text-stone-500">Tap the heart on a car to keep it here.</p>
        <Link href="/cars" className="mt-5 inline-block rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-3 font-semibold text-white">
          Browse cars
        </Link>
      </div>
    );
  }

  return (
    <div className={cardGridClass}>
      {cars.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}

export default function SavedCarsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-24 sm:pt-28 pb-14 sm:pb-20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <h1 className="text-[22px] md:text-[28px] font-bold text-ink">Saved cars</h1>
          <p className="mt-1 mb-6 text-[15px] text-stone-500">Cars you tapped the heart on. Only you can see this list.</p>
          <RequireLogin>{(user) => <SavedCars user={user} />}</RequireLogin>
        </div>
      </main>
      <Footer />
    </div>
  );
}
