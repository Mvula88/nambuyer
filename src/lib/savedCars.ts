"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

/**
 * The signed-in member's saved cars, shared by every heart on the page so the list is
 * fetched once, not once per card. `userId` is null when logged out.
 */
type State = { userId: string | null; ids: Set<string>; ready: boolean };

let state: State = { userId: null, ids: new Set(), ready: false };
let loading: Promise<void> | null = null;
let watchingAuth = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  if (!loading) {
    loading = (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getSession();
      const userId = auth.session?.user.id ?? null;
      let ids = new Set<string>();
      if (userId) {
        const { data } = await supabase.from("saved_listings").select("listing_id").eq("user_id", userId);
        ids = new Set((data || []).map((r) => r.listing_id as string));
      }
      state = { userId, ids, ready: true };
      emit();
    })();
  }
  // Log in or out: fetch the list again. Subscribe once per page, not on every reload.
  if (!watchingAuth) {
    watchingAuth = true;
    createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        loading = null;
        setTimeout(load, 0);
      }
    });
  }
  return loading;
}

/** Waits until we know who is logged in and which cars they saved. */
export async function savedCarsReady() {
  await load();
  return state;
}

/** Save or unsave a car. Updates every heart straight away and undoes it if the save fails. */
export async function toggleSaved(listingId: string): Promise<boolean> {
  if (!state.userId) return false;
  const supabase = createClient();
  const wasSaved = state.ids.has(listingId);
  const next = new Set(state.ids);
  if (wasSaved) next.delete(listingId);
  else next.add(listingId);
  state = { ...state, ids: next };
  emit();
  const { error } = wasSaved
    ? await supabase.from("saved_listings").delete().eq("user_id", state.userId).eq("listing_id", listingId)
    : await supabase.from("saved_listings").insert({ user_id: state.userId, listing_id: listingId });
  if (error) {
    const undo = new Set(state.ids);
    if (wasSaved) undo.add(listingId);
    else undo.delete(listingId);
    state = { ...state, ids: undo };
    emit();
    return false;
  }
  return true;
}

export function useSavedCars() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    load();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return state;
}
