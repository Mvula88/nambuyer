// Supabase connection settings, read from .env.local.
// Uses the new publishable key (sb_publishable_...), which replaces the legacy anon key.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
