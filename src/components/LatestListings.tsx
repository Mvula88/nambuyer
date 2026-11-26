"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { ListingWithPhotos } from "@/types";
import ListingCard from "./ListingCard";

export default function LatestListings({ limit = 6 }: { limit?: number }) {
  const [listings, setListings] = useState<ListingWithPhotos[] | null>(null);

  useEffect(() => {
    createClient()
      .from("listings")
      .select("*, listing_photos(*)")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(limit)
      .then(({ data }) => setListings((data as ListingWithPhotos[]) || []));
  }, [limit]);

  if (listings === null) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] rounded-xl bg-stone-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-200 rounded-xl">
        <p className="text-stone-500">No cars listed yet — be the first!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
