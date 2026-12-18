export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** True jika variabel lingkungan Supabase sudah diisi di .env.local */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
