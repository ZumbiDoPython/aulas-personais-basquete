export function getSupabaseUrl() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) throw new Error("NEXT_PUBLIC_SUPABASE_URL ausente");
  return value;
}

export function getSupabaseAnonKey() {
  const value = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!value) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY ausente");
  return value;
}

export function professorEmail() {
  const username = process.env.ADMIN_USERNAME ?? "professor";
  return username.includes("@") ? username : `${username}@integration2u.com`;
}
