// ---------------------------------------------------------------------------
// Referral programme (back office)
// ---------------------------------------------------------------------------

// GET /api/v1/admin/referrals/summary → data
export interface ReferralSummary {
  referrals: number;
  active: number;
  // grossFeeUsd = commissionUsd (referrers' share) + vixaNetUsd
  grossFeeUsd: number;
  commissionUsd: number;
  vixaNetUsd: number;
  earnedUsd: number;
  // Cash-outs in PENDING_REVIEW, APPROVED or PROCESSING
  pendingUsd: number;
  paidUsd: number;
  // earned − pending − paid
  availableUsd: number;
  // earned − paid
  owedUsd: number;
}

export type CashoutStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "PROCESSING"
  | "PAID"
  | "REJECTED"
  | "FAILED";

// GET /api/v1/admin/referrals/cashouts → data.items[], and GET …/cashouts/{id} → data
export interface ReferralCashout {
  id: number;
  reference: string;
  referrerUserId: string;
  referrerName: string | null;
  referrerPhone: string | null;
  amountUsd: number;
  availableAtSubmitUsd: number | null;
  status: CashoutStatus | string;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  rejectionReason: string | null;
  reviewedByAdminId: string | null;
  reviewedAtUtc: string | null;
  // Set once the payout is sent / paid
  ycPayoutId: string | null;
  paymentReference: string | null;
  fiatAmount: number | null;
  fiatCurrency: string | null;
  rate: number | null;
  payoutError: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export type ReferralStatus = "REGISTERED" | "ACTIVE" | "EXPIRED" | "BLOCKED";

// GET /api/v1/admin/referrals → data.items[]
export interface Referral {
  id: number;
  referrerUserId: string;
  referrerName: string | null;
  refereeUserId: string;
  refereeName: string | null;
  code: string;
  status: ReferralStatus | string;
  registeredAtUtc: string;
  activatedAtUtc: string | null;
  earningEndsAtUtc: string | null;
  earnedUsd: number;
  // Explains EXPIRED or BLOCKED
  note: string | null;
}

// GET /api/v1/admin/referrals/config → data
export interface ReferralConfig {
  id?: number;
  enabled: boolean;
  // Fractions: 0.5 = 50%
  tier1Rate: number;
  tier1Days: number;
  tier2Rate: number;
  earningDays: number;
  // null = no limit
  activationWindowDays: number | null;
  minCashoutUsd: number;
  adminAlertEmailsCsv: string;
  // Must contain {code}
  shareMessageTemplate: string;
  updatedAtUtc: string | null;
  updatedByAdminId: string | null;
}

// Body for PUT /api/v1/admin/referrals/config (every field is sent)
export type UpdateReferralConfigPayload = Omit<ReferralConfig, "id" | "updatedAtUtc" | "updatedByAdminId">;

// Paged list, normalised from the response's { items, pageNo, pageSize, total, totalPages }
export interface ReferralPage<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface CashoutFilter {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ReferralFilter {
  status?: string;
  referrerUserId?: string;
  page?: number;
  pageSize?: number;
}
