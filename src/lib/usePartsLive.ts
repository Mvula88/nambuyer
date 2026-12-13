"use client";

import { useEffect, useState } from "react";
import { createClient } from "./supabase-client";
import { PARTS_PUBLIC_MIN } from "./parts";

// One count per page load, shared by the menu and the footer
let cached: Promise<boolean> | null = null;

/** True once enough parts listings are live for the Parts page to be linked from the menu. */
export function usePartsLive(): boolean {
  const [live, setLive] = useState(false);
  useEffect(() => {
    cached ??= Promise.resolve(
      createClient()
        .from("parts_listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
    ).then(({ count }) => (count || 0) >= PARTS_PUBLIC_MIN, () => false);
    cached.then(setLive);
  }, []);
  return live;
}
