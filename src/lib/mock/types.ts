export type Role = "student" | "admin";

export type PaymentStatus =
  | "AWAITING_PAYMENT"
  | "PAYMENT_REPORTED"
  | "CONFIRMED"
  | "REJECTED"
  | "CANCELLED";

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "RESCHEDULE_REQUESTED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type WalletStatus = "ACTIVE" | "DEPLETED" | "EXPIRED";

export type Modality = "INDIVIDUAL" | "DUO" | "TRIO";

export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export type CatalogPackage = {
  slug: string;
  name: string;
  modality: Modality;
  people: number;
  priceCents: number;
  credits: number;
  validityMonths: number;
  active: boolean;
};

export type Purchase = {
  id: string;
  buyerId: string;
  packageName: string;
  modality: Modality;
  people: number;
  priceCents: number;
  credits: number;
  validityMonths: number;
  status: PaymentStatus;
  createdAt: string;
  reportedAt?: string;
  confirmedAt?: string;
  rejectionReason?: string;
  receiptName?: string;
  walletId?: string;
};

export type CreditEntry = {
  id: string;
  walletId: string;
  type: "ISSUED" | "RESERVE" | "RELEASE" | "CONSUME" | "FORFEIT";
  quantity: number;
  description: string;
  createdAt: string;
  bookingId?: string;
};

export type Wallet = {
  id: string;
  purchaseId: string;
  buyerId: string;
  packageName: string;
  modality: Modality;
  people: number;
  total: number;
  available: number;
  reserved: number;
  consumed: number;
  expired: number;
  activatedAt: string;
  validUntil: string;
  status: WalletStatus;
};

export type Participant = {
  id: string;
  ownerId: string;
  name: string;
  phone?: string;
  notes?: string;
};

export type Booking = {
  id: string;
  walletId: string;
  buyerId: string;
  status: BookingStatus;
  requestedStart: string;
  proposedStart?: string;
  scheduledStart?: string;
  durationMinutes: number;
  participants: { name: string; phone?: string }[];
  studentNotes?: string;
  rejectionReason?: string;
};

export type Notice = {
  id: string;
  audience: "student" | "admin";
  buyerId?: string;
  title: string;
  body: string;
  createdAt: string;
  href: string;
};

export type Settings = {
  coachName: string;
  pixHolder: string;
  pixKeyType: string;
  pixKey: string;
  bankName: string;
  sessionDurationMinutes: number;
  minBookingLeadHours: number;
  cancelRefundLeadHours: number;
  expiryWarningDays: number;
};

export type MockData = {
  students: Student[];
  packages: CatalogPackage[];
  purchases: Purchase[];
  wallets: Wallet[];
  entries: CreditEntry[];
  participants: Participant[];
  bookings: Booking[];
  notices: Notice[];
  settings: Settings;
};

export type MockSnapshot = {
  role: Role | null;
  data: MockData;
};
