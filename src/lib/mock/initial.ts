import type { MockData } from "./types";

export const demoStudentId = "marina";

export const initialData: MockData = {
  students: [],
  packages: [
    {
      slug: "individual",
      name: "Pacote Individual",
      modality: "INDIVIDUAL",
      people: 1,
      priceCents: 27000,
      credits: 5,
      validityMonths: 6,
      active: true,
    },
    {
      slug: "dupla",
      name: "Pacote Dupla",
      modality: "DUO",
      people: 2,
      priceCents: 45000,
      credits: 5,
      validityMonths: 6,
      active: true,
    },
    {
      slug: "trio",
      name: "Pacote Trio",
      modality: "TRIO",
      people: 3,
      priceCents: 63000,
      credits: 5,
      validityMonths: 6,
      active: true,
    },
  ],
  purchases: [],
  wallets: [],
  entries: [],
  participants: [],
  bookings: [],
  notices: [],
  settings: {
    coachName: "Professor",
    pixHolder: "Raul Silveira Junior",
    pixKeyType: "Telefone",
    pixKey: "61991788947",
    bankName: "Nubank",
    sessionDurationMinutes: 60,
    minBookingLeadHours: 24,
    cancelRefundLeadHours: 12,
    expiryWarningDays: 30,
  },
};

export function cloneInitial(): MockData {
  return structuredClone(initialData);
}
