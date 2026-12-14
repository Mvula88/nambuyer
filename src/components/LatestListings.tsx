"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { discountPercent } from "@/lib/utils";
import { ListingWithPhotos } from "@/types";
import ListingCard, { cardGridClass } from "./ListingCard";

/**
 * A row of cars for the home page.
 * newest: paid "Featured" cars first, then the newest. deals: the biggest discounts below market value.
 */
export default function LatestListings({ limit = 10, mode = "newest" }: { limit?: number; mode?: "newest" | "deals" }) {
  const [listings, setListings] = useState<ListingWithPhotos[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (mode === "deals") {
      supabase
        .from("listings")
        .select("*, listing_photos(*)")
        .eq("status", "active")
        .not("market_value", "is", null)
        .order("ranked_at", { ascending: false })
        .limit(200)
        .then(({ data }) => {
          const rows = ((data as ListingWithPhotos[]) || []).filter((l) => discountPercent(l) !== null);
          rows.sort((a, b) => (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0));
          setListings(rows.slice(0, limit));
        });
      return;
    }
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
  }, [limit, mode]);

  if (listings === null) {
    return (
      <div className={cardGridClass}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-square rounded-2xl bg-stone-100 animate-pulse" />
            <div className="mt-3 h-4 w-3/4 rounded bg-stone-100 animate-pulse" />
            <div className="mt-2 h-4 w-1/2 rounded bg-stone-100 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="text-center py-16 border border-dashed border-stone-300 rounded-2xl">
        <p className="text-stone-500">{mode === "deals" ? "No discounted cars right now." : "No cars listed yet. Be the first!"}</p>
      </div>
    );
  }

  return (
    <div className={cardGridClass}>
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}
