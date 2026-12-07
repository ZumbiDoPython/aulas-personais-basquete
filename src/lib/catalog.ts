/**
 * Catálogo e regras exibidos na divulgação.
 * Fonte única desta prévia local. Na plataforma, estes números passam a vir
 * de `packages` e `business_settings`, sem ficar repetidos no JSX.
 */
export const trainingRules = {
  sessionDurationMinutes: 60,
  minBookingLeadHours: 24,
  cancelRefundLeadHours: 12,
  validityMonths: 6,
  expiryWarningDays: 30,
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

export function getPackage(slug: string) {
  return packages.find((item) => item.slug === slug);
}
