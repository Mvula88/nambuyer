"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase-client";
import { Profile } from "@/types";
import { rememberAccount } from "@/lib/accountMemory";

/** Current signed-in user and their profile (null when logged out). */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    const load = async (u: User | null) => {
      setUser(u);
      if (u) {
        rememberAccount();
        const { data } = await supabase.from("profiles").select("*").eq("id", u.id).single();
        setProfile((data as Profile) || null);
      } else {
        setProfile(null);
      }
      setLoading(false);
    };

    // Fires immediately with the current session, then on every login/logout.
    // Supabase calls must not run inside this callback directly, hence setTimeout.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => load(session?.user ?? null), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, profile, loading };
}
