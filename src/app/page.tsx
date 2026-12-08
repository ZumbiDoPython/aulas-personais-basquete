import { Suspense } from "react";
import { HomePage } from "@/components/landing/home";
import { SiteFrame } from "@/components/landing/site-chrome";
import { mapPublicPackages, packages as fallbackPackages, type CatalogPackage } from "@/lib/catalog";
import { listPublicPackages } from "@/lib/queries/packages";

export default function Page() {
  return (
    <SiteFrame>
      <Suspense fallback={<HomePage packages={fallbackPackages} />}>
        <HomeFromDatabase />
      </Suspense>
    </SiteFrame>
  );
}

async function HomeFromDatabase() {
  let packages: CatalogPackage[] = [...fallbackPackages];
  try {
    packages = mapPublicPackages(await listPublicPackages());
  } catch {
    // Mantém o catálogo local se o banco não responder.
  }
  return <HomePage packages={packages} />;
}
