import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./supabase-config";

/** Logged-out client for server pages that only read public data (SEO pages, link previews, sitemap). */
export function createPublicClient() {
  return createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
