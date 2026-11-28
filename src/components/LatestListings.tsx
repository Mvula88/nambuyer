"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { ListingWithPhotos } from "@/types";
import ListingCard from "./ListingCard";

export default function LatestListings({ limit = 6 }: { limit?: number }) {
  const [listings, setListings] = useState<ListingWithPhotos[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const now = new Date().toISOString();
    Promise.all([
      supabase
        .from("listings")
        .select("*, listing_photos(*)")
        .eq("status", "active")
        .gt("featured_until", now)
        .order("ranked_at", { ascending: false })
        .limit(limit),
      supabase
        .from("listings")
        .select("*, listing_photos(*)")
        .eq("status", "active")
        .order("ranked_at", { ascending: false })
        .limit(limit),
    ]).then(([featured, latest]) => {
      // Featured cars first, then the newest, without duplicates
      const seen = new Set<string>();
      const merged = [...(featured.data || []), ...(latest.data || [])].filter((l) => !seen.has(l.id) && seen.add(l.id));
      setListings((merged as ListingWithPhotos[]).slice(0, limit));
    });
  }, [limit]);

  if (listings === null) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
