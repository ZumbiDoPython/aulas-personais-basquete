import { createClient } from "@/lib/supabase/server";

export async function getStudentSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: isAdmin } = await supabase.rpc("pfb_is_admin");
  return {
    supabase,
    user,
    isAdmin: Boolean(isAdmin),
  };
}
