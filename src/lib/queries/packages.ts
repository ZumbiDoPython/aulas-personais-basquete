import { createClient } from "@/lib/supabase/server";

export type PublicPackage = {
  id: string;
  name: string;
  modality: "INDIVIDUAL" | "DUO" | "TRIO";
  price_cents: number;
  credit_quantity: number;
  validity_months: number;
  sort_order: number;
};

export async function listPublicPackages() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pfb_packages_public")
    .select("id, name, modality, price_cents, credit_quantity, validity_months, sort_order")
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return (data ?? []) as PublicPackage[];
}
