import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const globalForSupabase = globalThis as typeof globalThis & {
  __siakadSupabaseClient?: SupabaseClient;
};

export const supabase: SupabaseClient =
  globalForSupabase.__siakadSupabaseClient ??
  createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

if (!globalForSupabase.__siakadSupabaseClient) {
  globalForSupabase.__siakadSupabaseClient = supabase;
}
