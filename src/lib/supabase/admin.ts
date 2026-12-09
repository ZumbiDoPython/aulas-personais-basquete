import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl } from "./env";

export function getSupabaseSecretKey() {
  const value = process.env.SUPABASE_SECRET_KEY ?? process.env.secretKey;
  if (!value) throw new Error("SUPABASE_SECRET_KEY ausente");
  return value;
}

export function createAdminClient() {
  return createClient(getSupabaseUrl(), getSupabaseSecretKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
