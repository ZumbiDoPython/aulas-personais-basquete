/**
 * Catálogo e regras da divulgação.
 * Quando o banco responde, a landing usa `listPublicPackages`.
 * Estes valores ficam como fallback e como mapa de slug.
 */
export const trainingRules = {
  sessionDurationMinutes: 60,
  minBookingLeadHours: 24,
  cancelRefundLeadHours: 12,
  validityMonths: 6,
  expiryWarningDays: 30,
} as const;

const peopleByModality = {
  INDIVIDUAL: 1,
  DUO: 2,
  TRIO: 3,
} as const;

const labelByModality = {
  INDIVIDUAL: "Individual",
  DUO: "Dupla",
  TRIO: "Trio",
} as const;

const slugByModality = {
  INDIVIDUAL: "individual",
  DUO: "dupla",
  TRIO: "trio",
} as const;

const summaryByModality = {
  INDIVIDUAL: "individuais",
  DUO: "em dupla",
  TRIO: "em trio",
} as const;

export const packages = [
  {
    slug: "individual",
    name: "Pacote Individual",
    modality: "Individual",
    people: 1,
    priceCents: 27000,
    credits: 5,
    summary: "5 créditos de aulas individuais.",
  },
  {
    slug: "dupla",
    name: "Pacote Dupla",
    modality: "Dupla",
    people: 2,
    priceCents: 45000,
    credits: 5,
    summary: "5 créditos de aulas em dupla.",
  },
  {
    slug: "trio",
    name: "Pacote Trio",
    modality: "Trio",
    people: 3,
    priceCents: 63000,
    credits: 5,
    summary: "5 créditos de aulas em trio.",
  },
] as const;

export type PackageSlug = (typeof packages)[number]["slug"];

export type CatalogPackage = {
  slug: string;
  name: string;
  modality: string;
  people: number;
  priceCents: number;
  credits: number;
  summary: string;
};

export function getPackage(slug: string) {
  return packages.find((item) => item.slug === slug);
}

export function mapPublicPackages(
  rows: Array<{
    name: string;
    modality: "INDIVIDUAL" | "DUO" | "TRIO";
    price_cents: number;
    credit_quantity: number;
    validity_months: number;
  }>,
): CatalogPackage[] {
  if (rows.length === 0) return [...packages];
  return rows.map((row) => {
    const people = peopleByModality[row.modality];
    const modality = labelByModality[row.modality];
    return {
      slug: slugByModality[row.modality],
      name: row.name.startsWith("Pacote") ? row.name : `Pacote ${row.name}`,
      modality,
      people,
      priceCents: row.price_cents,
      credits: row.credit_quantity,
      summary: `${row.credit_quantity} créditos de aulas ${summaryByModality[row.modality]}.`,
    };
  });
}
