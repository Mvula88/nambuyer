"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import EditListingForm from "@/components/EditListingForm";
import { createClient } from "@/lib/supabase-client";
import { listingTitle } from "@/lib/utils";
import { Listing } from "@/types";

// Admins fix a seller's listing directly (typos, swapped prices, wrong mileage). Access is checked by the admin layout
// and, for the save itself, by the database (admins may update any listing).
export default function AdminEditListingPage() {
  const id = useParams().id as string;
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    createClient()
      .from("listings")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (loadError || !data) setError("Listing not found.");
        else if ((data as Listing).vehicle_status === "end_of_life") setError("Scrap cars can't be edited here.");
        else setListing(data as Listing);
      });
  }, [id]);

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/listings/${id}`} className="text-sm text-brand-600 hover:text-brand-700 mb-1 inline-block py-1 lg:py-0">
        &larr; Back to the listing
      </Link>
      <h1 className="text-[22px] md:text-[28px] font-bold text-stone-900 break-words mb-1">Edit listing</h1>
      {listing && <p className="text-stone-500 text-sm mb-5">{listingTitle(listing)}</p>}

      {error ? (
        <p className="bg-white border border-stone-200 rounded-2xl p-5 text-sm text-stone-700">{error}</p>
      ) : !listing ? (
        <p className="text-stone-400 py-10">Loading...</p>
      ) : (
        <EditListingForm admin listing={listing} onDone={() => router.push(`/admin/listings/${id}?edited=1`)} />
      )}
    </div>
  );
}
